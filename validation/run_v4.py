#!/usr/bin/env python3
"""
CircularAI India — Operating-Condition Features & Leave-One-Condition-Out Validation (v4)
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

FEATURE_COLS_V4 = [
    "ambient_temp_c",
    "mean_current_a",
    "cycle",
    "discharge_duration_s",
    "mean_voltage",
    "min_voltage",
    "voltage_drop",
    "mean_temp_c",
    "max_temp_c",
    "temp_rise_c",
]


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


def fit_inner_and_predict(outer_tr: pd.DataFrame, outer_te: pd.DataFrame, model_name: str):
    inner_cells = sorted(outer_tr["cell_id"].unique().tolist())
    inner_oof = []
    for val_c in inner_cells:
        in_tr = outer_tr[outer_tr["cell_id"] != val_c]
        in_va = outer_tr[outer_tr["cell_id"] == val_c].copy()
        m_in = make_model(model_name)
        m_in.fit(in_tr[FEATURE_COLS_V4].values, in_tr["soh"].values)
        in_va["raw_pred"] = np.clip(m_in.predict(in_va[FEATURE_COLS_V4].values), 0.0, 105.0)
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
        mae_w = mean_absolute_error(inner_oof_df["soh"].values, sm_all)
        if mae_w < best_w_mae:
            best_w_mae = mae_w
            best_w = w

    sm_inner = []
    for vc in inner_cells:
        sub = inner_oof_df[inner_oof_df["cell_id"] == vc].copy()
        sub["sm_pred"] = causal_rolling_median(sub["raw_pred"].values, best_w)
        sm_inner.append(sub)
    sm_inner_df = pd.concat(sm_inner, ignore_index=True)

    abs_res = np.abs(sm_inner_df["sm_pred"].values - sm_inner_df["soh"].values)
    inner_rmse = float(
        root_mean_squared_error(sm_inner_df["soh"].values, sm_inner_df["sm_pred"].values)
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
    m_out.fit(outer_tr[FEATURE_COLS_V4].values, outer_tr["soh"].values)
    raw_test = np.clip(m_out.predict(outer_te[FEATURE_COLS_V4].values), 0.0, 105.0)

    # Apply causal smoothing per cell in outer_te
    sm_parts = []
    for cid in outer_te["cell_id"].unique():
        mask = outer_te["cell_id"] == cid
        sm_parts.append((mask, causal_rolling_median(raw_test[mask.values], best_w)))
    sm_test = np.empty_like(raw_test)
    for mask, vals in sm_parts:
        sm_test[mask.values] = vals

    deficit_te = np.maximum(0.0, 80.0 - sm_test)
    sigma_test = np.clip(intercept + slope * deficit_te, inner_rmse, 15.0)
    return raw_test, sm_test, sigma_test, best_w, best_ratio


def summarize_oof(oof_df: pd.DataFrame) -> dict:
    nested_preds = [
        route_asymmetric(s, t, sig, c_unsafe=float(cu))
        for s, t, sig, cu in zip(
            oof_df["pred_soh"], oof_df["max_temp_c"], oof_df["sigma_het"], oof_df["tuned_c_unsafe"]
        )
    ]
    nested_gt = [
        route_asymmetric(s, t, None)
        for s, t in zip(oof_df["soh"], oof_df["max_temp_c"])
    ]
    gt_lvl = np.array([LEVEL_MAP[r] for r in nested_gt])
    pred_lvl = np.array([LEVEL_MAP.get(r, -1) for r in nested_preds])
    unsafe_mask = (pred_lvl >= 0) & (pred_lvl > gt_lvl)
    wasteful_mask = (pred_lvl >= 0) & (pred_lvl < gt_lvl)
    test_mask = np.array([r == "TEST_REQUIRED" for r in nested_preds])
    decided_mask = ~test_mask

    abs_err = np.abs(oof_df["pred_soh"].values - oof_df["soh"].values)
    return {
        "n": int(len(oof_df)),
        "soh_mae_pts": round(float(mean_absolute_error(oof_df["soh"], oof_df["pred_soh"])), 2),
        "soh_rmse_pts": round(float(root_mean_squared_error(oof_df["soh"], oof_df["pred_soh"])), 2),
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


def run_pooled_lobo(df: pd.DataFrame, model_name: str) -> dict:
    cells = sorted(df["cell_id"].unique().tolist())
    oof_rows = []
    for test_c in cells:
        outer_tr = df[df["cell_id"] != test_c].copy()
        outer_te = df[df["cell_id"] == test_c].copy()
        raw_t, sm_t, sig_t, bw, br = fit_inner_and_predict(outer_tr, outer_te, model_name)
        outer_te["raw_pred"] = raw_t
        outer_te["pred_soh"] = sm_t
        outer_te["sigma_het"] = sig_t
        outer_te["tuned_w"] = bw
        outer_te["tuned_c_unsafe"] = br
        oof_rows.append(outer_te)
    oof_df = pd.concat(oof_rows, ignore_index=True)
    return summarize_oof(oof_df)


def run_leave_one_condition_out(df: pd.DataFrame, model_name: str) -> dict:
    conditions = sorted(df["dataset_id"].unique().tolist())
    per_condition = {}
    oof_rows = []
    for cond in conditions:
        outer_tr = df[df["dataset_id"] != cond].copy()
        outer_te = df[df["dataset_id"] == cond].copy()
        raw_t, sm_t, sig_t, bw, br = fit_inner_and_predict(outer_tr, outer_te, model_name)
        outer_te["raw_pred"] = raw_t
        outer_te["pred_soh"] = sm_t
        outer_te["sigma_het"] = sig_t
        outer_te["tuned_w"] = bw
        outer_te["tuned_c_unsafe"] = br
        per_condition[cond] = {
            "cells": int(outer_te["cell_id"].nunique()),
            "tuned_w": int(bw),
            "tuned_c_unsafe": int(br),
            **summarize_oof(outer_te),
        }
        oof_rows.append(outer_te)
    pooled_loco = summarize_oof(pd.concat(oof_rows, ignore_index=True))
    return {"per_condition": per_condition, "overall": pooled_loco}


def main():
    by_dataset, all_paths = load_all_datasets(EXTRACTED_DIR)
    file_hashes = {p.name: sha256_file(p) for p in sorted(all_paths)}

    pooled_raw = pd.concat(by_dataset.values(), ignore_index=True)
    # Filter documented immediate-cutoff glitch cycles (< 0.2 Ah) in B0042-B0044 (see DIAGNOSIS_V4.md)
    glitch_mask = (pooled_raw["cell_id"].isin(["B0042", "B0043", "B0044"])) & (
        pooled_raw["capacity"] < 0.2
    )
    excluded_glitch_cycles = int(glitch_mask.sum())
    df_clean = pooled_raw[~glitch_mask].copy().reset_index(drop=True)

    print(
        f"Clean dataset: {df_clean['cell_id'].nunique()} cells, {len(df_clean)} cycles "
        f"(excluded {excluded_glitch_cycles} immediate-cutoff glitch cycles from B0042-B0044)"
    )

    ridge_pooled = run_pooled_lobo(df_clean, "Ridge(alpha=10)")
    gbr_pooled = run_pooled_lobo(df_clean, "GradientBoosting")

    # Keep simpler Ridge unless GBR is clearly better on held-out cells
    chosen_model = "Ridge(alpha=10)"
    if gbr_pooled["soh_mae_pts"] + 0.5 < ridge_pooled["soh_mae_pts"] and gbr_pooled["unsafe_pct"] <= ridge_pooled["unsafe_pct"]:
        chosen_model = "GradientBoosting"

    print("Pooled Ridge:", ridge_pooled)
    print("Pooled GBR:  ", gbr_pooled)
    print("Chosen model:", chosen_model)

    loco_res = run_leave_one_condition_out(df_clean, chosen_model)
    print("Leave-One-Condition-Out:", json.dumps(loco_res, indent=2))

    results_v4 = {
        "status": "completed",
        "version": "v4-operating-conditions",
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
        "leave_one_condition_out": loco_res,
    }

    with open(RESULTS_V4_PATH, "w", encoding="utf-8") as f:
        json.dump(results_v4, f, indent=2)

    print(f"Wrote v4 results to {RESULTS_V4_PATH}")


if __name__ == "__main__":
    main()
