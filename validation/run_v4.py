#!/usr/bin/env python3
"""
CircularAI India — Operating-Condition Features, Feature Ablation,
Temp-Normalized SoH, OOD Gating & Leave-One-Condition-Out Validation (v4)
Saves results to validation/results_v4.json without modifying results_v1/v2/v3.
"""

import hashlib
import json
import math
import subprocess
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_absolute_error, root_mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from loaders import load_all_datasets
from run import (
    CANDIDATE_RATIOS,
    CANDIDATE_WINDOWS,
    LEVEL_MAP,
    SEED,
    causal_rolling_median,
    evaluate_routing,
    route_asymmetric,
)

BASE_DIR = Path(__file__).resolve().parent
EXTRACTED_DIR = BASE_DIR / "data" / "extracted"
RESULTS_V4_PATH = BASE_DIR / "results_v4.json"

BASE_FEATURES = [
    "cycle",
    "discharge_duration_s",
    "mean_voltage",
    "min_voltage",
    "voltage_drop",
    "mean_temp_c",
    "max_temp_c",
    "temp_rise_c",
]

FEATURE_COLS_V4 = [
    "ambient_temp_c",
    "mean_current_a",
    *BASE_FEATURES,
]

ABLATION_SETS = {
    "base_8": BASE_FEATURES,
    "base_8 + op_cond (amb_temp, current)": FEATURE_COLS_V4,
    "op_cond + v_std": [*FEATURE_COLS_V4, "v_std"],
    "op_cond + charge_duration_s": [*FEATURE_COLS_V4, "charge_duration_s"],
    "op_cond + impedance (Re, Rct)": [*FEATURE_COLS_V4, "re_ohm", "rct_ohm"],
    "all_14_features": [*FEATURE_COLS_V4, "v_std", "charge_duration_s", "re_ohm", "rct_ohm"],
}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def get_git_commit() -> str:
    try:
        return (
            subprocess.check_output(
                ["git", "rev-parse", "--short", "HEAD"], cwd=BASE_DIR.parent
            )
            .decode("utf-8")
            .strip()
        )
    except Exception:
        return "unknown"


def make_model(name: str):
    if name == "Ridge(alpha=10)":
        return make_pipeline(StandardScaler(), Ridge(alpha=10.0))
    if name == "GradientBoosting":
        return GradientBoostingRegressor(
            n_estimators=80, max_depth=3, learning_rate=0.05, random_state=SEED
        )
    raise ValueError(name)


def fit_inner_and_predict(
    outer_tr: pd.DataFrame,
    outer_te: pd.DataFrame,
    model_name: str,
    feature_cols: list[str],
    target_col: str = "soh",
):
    inner_cells = sorted(outer_tr["cell_id"].unique().tolist())
    inner_oof = []
    for val_c in inner_cells:
        in_tr = outer_tr[outer_tr["cell_id"] != val_c]
        in_va = outer_tr[outer_tr["cell_id"] == val_c].copy()
        m_in = make_model(model_name)
        m_in.fit(in_tr[feature_cols].values, in_tr[target_col].values)
        in_va["raw_pred"] = np.clip(m_in.predict(in_va[feature_cols].values), 0.0, 105.0)
        inner_oof.append(in_va)
    inner_oof_df = pd.concat(inner_oof, ignore_index=True)

    best_w = 1
    best_w_mae = 1e9
    for w in CANDIDATE_WINDOWS:
        sm_all = np.concatenate(
            [
                causal_rolling_median(
                    inner_oof_df[inner_oof_df["cell_id"] == vc]["raw_pred"].values, w
                )
                for vc in inner_cells
            ]
        )
        mae_w = mean_absolute_error(inner_oof_df[target_col].values, sm_all)
        if mae_w < best_w_mae:
            best_w_mae = mae_w
            best_w = w

    sm_inner = []
    for vc in inner_cells:
        sub = inner_oof_df[inner_oof_df["cell_id"] == vc].copy()
        sub["sm_pred"] = causal_rolling_median(sub["raw_pred"].values, best_w)
        sm_inner.append(sub)
    sm_inner_df = pd.concat(sm_inner, ignore_index=True)

    abs_res = np.abs(sm_inner_df["sm_pred"].values - sm_inner_df[target_col].values)
    inner_rmse = float(
        root_mean_squared_error(sm_inner_df[target_col].values, sm_inner_df["sm_pred"].values)
    )
    deficit_in = np.maximum(0.0, 80.0 - sm_inner_df["sm_pred"].values)
    sigma_reg = LinearRegression()
    sigma_reg.fit(deficit_in.reshape(-1, 1), abs_res * math.sqrt(math.pi / 2.0))
    slope = max(0.0, float(sigma_reg.coef_[0]))
    intercept = max(inner_rmse, float(sigma_reg.intercept_))
    sm_inner_df["sigma_het"] = np.clip(intercept + slope * deficit_in, inner_rmse, 15.0)

    best_ratio = 10
    best_key = (1e9, 1e9)
    for ratio in CANDIDATE_RATIOS:
        ev = evaluate_routing(sm_inner_df, "sm_pred", "sigma_het", c_unsafe=float(ratio))
        key = (ev["unsafe_pct"], ev["test_required_pct"])
        if key < best_key:
            best_key = key
            best_ratio = ratio

    m_out = make_model(model_name)
    m_out.fit(outer_tr[feature_cols].values, outer_tr[target_col].values)
    raw_test = np.clip(m_out.predict(outer_te[feature_cols].values), 0.0, 105.0)

    sm_test = np.empty_like(raw_test)
    for cid in outer_te["cell_id"].unique():
        mask = (outer_te["cell_id"] == cid).values
        sm_test[mask] = causal_rolling_median(raw_test[mask], best_w)

    deficit_te = np.maximum(0.0, 80.0 - sm_test)
    sigma_test = np.clip(intercept + slope * deficit_te, inner_rmse, 15.0)
    return raw_test, sm_test, sigma_test, best_w, best_ratio


def summarize_oof(oof_df: pd.DataFrame, target_col: str = "soh", apply_ood: bool = False) -> dict:
    nested_preds = []
    for s, t, sig, cu, ood in zip(
        oof_df["pred_soh"],
        oof_df["max_temp_c"],
        oof_df["sigma_het"],
        oof_df["tuned_c_unsafe"],
        oof_df["is_ood"] if "is_ood" in oof_df.columns else [False] * len(oof_df),
    ):
        if t >= 48.0:
            nested_preds.append("RECYCLE")
        elif apply_ood and ood:
            nested_preds.append("TEST_REQUIRED")
        else:
            nested_preds.append(route_asymmetric(s, t, sig, c_unsafe=float(cu)))

    nested_gt = [
        route_asymmetric(s, t, None)
        for s, t in zip(oof_df[target_col], oof_df["max_temp_c"])
    ]
    gt_lvl = np.array([LEVEL_MAP[r] for r in nested_gt])
    pred_lvl = np.array([LEVEL_MAP.get(r, -1) for r in nested_preds])
    unsafe_mask = (pred_lvl >= 0) & (pred_lvl > gt_lvl)
    wasteful_mask = (pred_lvl >= 0) & (pred_lvl < gt_lvl)
    test_mask = np.array([r == "TEST_REQUIRED" for r in nested_preds])
    decided_mask = ~test_mask

    abs_err = np.abs(oof_df["pred_soh"].values - oof_df[target_col].values)
    out = {
        "n": int(len(oof_df)),
        "soh_mae_pts": round(float(mean_absolute_error(oof_df[target_col], oof_df["pred_soh"])), 2),
        "soh_rmse_pts": round(float(root_mean_squared_error(oof_df[target_col], oof_df["pred_soh"])), 2),
        "cov80_pct": round(float(np.mean(abs_err <= 1.2816 * oof_df["sigma_het"].values) * 100.0), 1),
        "cov90_pct": round(float(np.mean(abs_err <= 1.6449 * oof_df["sigma_het"].values) * 100.0), 1),
        "unsafe_count": int(unsafe_mask.sum()),
        "unsafe_pct": round(float(unsafe_mask.mean() * 100.0), 2),
        "wasteful_count": int(wasteful_mask.sum()),
        "wasteful_pct": round(float(wasteful_mask.mean() * 100.0), 2),
        "test_required_count": int(test_mask.sum()),
        "test_required_pct": round(float(test_mask.mean() * 100.0), 2),
        "decided_agreement_pct": round(
            float(np.mean(np.array(nested_gt)[decided_mask] == np.array(nested_preds)[decided_mask]) * 100.0), 2
        ) if decided_mask.any() else 0.0,
    }
    if "is_ood" in oof_df.columns:
        out["ood_fired_count"] = int(oof_df["is_ood"].sum())
        out["ood_fired_pct"] = round(float(oof_df["is_ood"].mean() * 100.0), 2)
    return out


def run_pooled_lobo(
    df: pd.DataFrame,
    model_name: str,
    feature_cols: list[str],
    target_col: str = "soh",
) -> dict:
    cells = sorted(df["cell_id"].unique().tolist())
    oof_rows = []
    for test_c in cells:
        outer_tr = df[df["cell_id"] != test_c].copy()
        outer_te = df[df["cell_id"] == test_c].copy()
        raw_t, sm_t, sig_t, bw, br = fit_inner_and_predict(
            outer_tr, outer_te, model_name, feature_cols, target_col
        )
        outer_te["raw_pred"] = raw_t
        outer_te["pred_soh"] = sm_t
        outer_te["sigma_het"] = sig_t
        outer_te["tuned_w"] = bw
        outer_te["tuned_c_unsafe"] = br
        oof_rows.append(outer_te)
    oof_df = pd.concat(oof_rows, ignore_index=True)
    return summarize_oof(oof_df, target_col=target_col)


def run_leave_one_condition_out(df: pd.DataFrame, model_name: str, feature_cols: list[str]) -> dict:
    conditions = sorted(df["dataset_id"].unique().tolist())
    per_condition = {}
    oof_rows = []
    for cond in conditions:
        outer_tr = df[df["dataset_id"] != cond].copy()
        outer_te = df[df["dataset_id"] == cond].copy()
        raw_t, sm_t, sig_t, bw, br = fit_inner_and_predict(
            outer_tr, outer_te, model_name, feature_cols, "soh"
        )
        outer_te["raw_pred"] = raw_t
        outer_te["pred_soh"] = sm_t
        outer_te["sigma_het"] = sig_t
        outer_te["tuned_w"] = bw
        outer_te["tuned_c_unsafe"] = br

        # OOD check against training-fold operating condition bounds (ambient_temp_c, mean_current_a)
        amb_min, amb_max = outer_tr["ambient_temp_c"].min(), outer_tr["ambient_temp_c"].max()
        cur_min, cur_max = outer_tr["mean_current_a"].min(), outer_tr["mean_current_a"].max()
        ood_flags = (
            (outer_te["ambient_temp_c"] < amb_min - 0.5)
            | (outer_te["ambient_temp_c"] > amb_max + 0.5)
            | (outer_te["mean_current_a"] < cur_min - 0.2)
            | (outer_te["mean_current_a"] > cur_max + 0.2)
        )
        outer_te["is_ood"] = ood_flags.values

        no_ood = summarize_oof(outer_te, "soh", apply_ood=False)
        with_ood = summarize_oof(outer_te, "soh", apply_ood=True)
        per_condition[cond] = {
            "cells": int(outer_te["cell_id"].nunique()),
            "tuned_w": int(bw),
            "tuned_c_unsafe": int(br),
            "no_ood": no_ood,
            "with_ood": with_ood,
        }
        oof_rows.append(outer_te)

    pooled_df = pd.concat(oof_rows, ignore_index=True)
    return {
        "per_condition": per_condition,
        "overall_no_ood": summarize_oof(pooled_df, "soh", apply_ood=False),
        "overall_with_ood": summarize_oof(pooled_df, "soh", apply_ood=True),
    }


def main():
    by_dataset, all_paths = load_all_datasets(EXTRACTED_DIR)
    file_hashes = {p.name: sha256_file(p) for p in sorted(all_paths)}

    pooled_raw = pd.concat(by_dataset.values(), ignore_index=True)
    glitch_mask = (pooled_raw["cell_id"].isin(["B0042", "B0043", "B0044"])) & (
        pooled_raw["capacity"] < 0.2
    )
    excluded_glitch_cycles = int(glitch_mask.sum())
    df_clean = pooled_raw[~glitch_mask].copy().reset_index(drop=True)

    print(
        f"Clean dataset: {df_clean['cell_id'].nunique()} cells, {len(df_clean)} cycles "
        f"(excluded {excluded_glitch_cycles} immediate-cutoff glitch cycles from B0042-B0044)"
    )

    ridge_pooled = run_pooled_lobo(df_clean, "Ridge(alpha=10)", FEATURE_COLS_V4, "soh")
    gbr_pooled = run_pooled_lobo(df_clean, "GradientBoosting", FEATURE_COLS_V4, "soh")
    chosen_model = "Ridge(alpha=10)"
    if (
        gbr_pooled["soh_mae_pts"] + 0.5 < ridge_pooled["soh_mae_pts"]
        and gbr_pooled["unsafe_pct"] <= ridge_pooled["unsafe_pct"]
    ):
        chosen_model = "GradientBoosting"

    # Feature ablation on held-out cells (Ridge)
    ablation = {}
    for label, fcols in ABLATION_SETS.items():
        print(f"Running ablation: {label} ({len(fcols)} features)...")
        ablation[label] = run_pooled_lobo(df_clean, chosen_model, fcols, "soh")

    # With vs without temperature-normalized SoH
    print("Running temperature-normalized SoH comparison...")
    temp_norm_res = run_pooled_lobo(df_clean, chosen_model, FEATURE_COLS_V4, "soh_temp_norm")

    # Leave-One-Condition-Out with OOD gating
    print("Running Leave-One-Condition-Out with OOD gating...")
    loco_res = run_leave_one_condition_out(df_clean, chosen_model, FEATURE_COLS_V4)

    results_v4 = {
        "status": "completed",
        "version": "v4-operating-conditions-ablation-ood",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "git_commit": get_git_commit(),
        "seed": SEED,
        "dataset": {
            "name": "NASA PCoE Li-ion Battery Aging Dataset (18 cells, 4 regimes, LiCoO2/NCA-class)",
            "cells": int(df_clean["cell_id"].nunique()),
            "total_cycles": int(len(df_clean)),
            "excluded_glitch_cycles": excluded_glitch_cycles,
            "excluded_reason": "Immediate-cutoff <0.2 Ah glitch cycles 41-86 in B0042-B0044 (see DIAGNOSIS_V4.md)",
            "file_sha256": file_hashes,
        },
        "features": FEATURE_COLS_V4,
        "pooled_nested_lobo": {
            "chosen_model": chosen_model,
            "ridge": ridge_pooled,
            "gradient_boosting": gbr_pooled,
        },
        "feature_ablation": ablation,
        "soh_normalization_comparison": {
            "without_temp_norm": ridge_pooled,
            "with_temp_norm": temp_norm_res,
        },
        "leave_one_condition_out": loco_res,
    }

    with open(RESULTS_V4_PATH, "w", encoding="utf-8") as f:
        json.dump(results_v4, f, indent=2)

    print("Ablation summary:")
    for k, v in ablation.items():
        print(f"  {k:40s} | MAE={v['soh_mae_pts']:5.2f} | RMSE={v['soh_rmse_pts']:5.2f} | unsafe={v['unsafe_pct']:4.2f}% | defer={v['test_required_pct']:5.2f}%")
    print("Temp-norm comparison: without=", ridge_pooled["soh_mae_pts"], "with=", temp_norm_res["soh_mae_pts"])
    print("LOCO overall no_ood=", loco_res["overall_no_ood"])
    print("LOCO overall with_ood=", loco_res["overall_with_ood"])


if __name__ == "__main__":
    main()
