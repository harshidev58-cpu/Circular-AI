#!/usr/bin/env python3
"""
CircularAI India — Multi-Regime Validation Pipeline (v3)
Runs Nested Leave-One-Battery-Out (LOBO) per dataset/regime and pooled,
saving results to validation/results_v3.json without modifying results_v1.json or results.json.
"""

import hashlib
import json
import math
import subprocess
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_absolute_error, root_mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from loaders import load_all_datasets
from run import (
    CANDIDATE_RATIOS,
    CANDIDATE_WINDOWS,
    FEATURE_COLS,
    LEVEL_MAP,
    SEED,
    causal_rolling_median,
    evaluate_routing,
    route_asymmetric,
)

BASE_DIR = Path(__file__).resolve().parent
EXTRACTED_DIR = BASE_DIR / "data" / "extracted"
RESULTS_V3_PATH = BASE_DIR / "results_v3.json"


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


def run_nested_lobo(df_in: pd.DataFrame) -> dict:
    df = df_in.copy()
    cells = sorted(df["cell_id"].unique().tolist())
    oof_rows = []
    per_cell = []

    for test_cell in cells:
        outer_tr = df[df["cell_id"] != test_cell].copy()
        outer_te = df[df["cell_id"] == test_cell].copy()
        inner_cells = sorted(outer_tr["cell_id"].unique().tolist())

        # Inner LOBO inside training cells only
        inner_oof = []
        for val_c in inner_cells:
            in_tr = outer_tr[outer_tr["cell_id"] != val_c]
            in_va = outer_tr[outer_tr["cell_id"] == val_c].copy()
            m_in = make_pipeline(StandardScaler(), Ridge(alpha=10.0))
            m_in.fit(in_tr[FEATURE_COLS].values, in_tr["soh"].values)
            in_va["raw_pred"] = np.clip(m_in.predict(in_va[FEATURE_COLS].values), 0.0, 105.0)
            inner_oof.append(in_va)
        inner_oof_df = pd.concat(inner_oof, ignore_index=True)

        # Tune smoothing window W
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

        # Outer fit on all training cells
        m_out = make_pipeline(StandardScaler(), Ridge(alpha=10.0))
        m_out.fit(outer_tr[FEATURE_COLS].values, outer_tr["soh"].values)
        raw_test = np.clip(m_out.predict(outer_te[FEATURE_COLS].values), 0.0, 105.0)
        sm_test = causal_rolling_median(raw_test, best_w)
        deficit_te = np.maximum(0.0, 80.0 - sm_test)
        sigma_test = np.clip(intercept + slope * deficit_te, inner_rmse, 15.0)

        outer_te["raw_pred"] = raw_test
        outer_te["pred_soh"] = sm_test
        outer_te["sigma_het"] = sigma_test
        outer_te["tuned_w"] = best_w
        outer_te["tuned_c_unsafe"] = best_ratio

        abs_err_sm = np.abs(sm_test - outer_te["soh"].values)
        cov80 = float(np.mean(abs_err_sm <= 1.2816 * sigma_test) * 100.0)
        cov90 = float(np.mean(abs_err_sm <= 1.6449 * sigma_test) * 100.0)
        bat_ev = evaluate_routing(outer_te, "pred_soh", "sigma_het", c_unsafe=float(best_ratio))

        per_cell.append(
            {
                "cell_id": test_cell,
                "dataset_id": str(outer_te["dataset_id"].iloc[0]),
                "cycles": int(len(outer_te)),
                "soh_min": round(float(outer_te["soh"].min()), 2),
                "soh_max": round(float(outer_te["soh"].max()), 2),
                "max_temp_c": round(float(outer_te["max_temp_c"].max()), 1),
                "tuned_window": int(best_w),
                "tuned_c_unsafe": int(best_ratio),
                "soh_mae_pts": round(float(mean_absolute_error(outer_te["soh"], sm_test)), 2),
                "soh_rmse_pts": round(float(root_mean_squared_error(outer_te["soh"], sm_test)), 2),
                "cov80_pct": round(cov80, 1),
                "cov90_pct": round(cov90, 1),
                "unsafe_pct": bat_ev["unsafe_pct"],
                "unsafe_count": bat_ev["unsafe_count"],
                "wasteful_pct": bat_ev["wasteful_pct"],
                "test_required_pct": bat_ev["test_required_pct"],
                "decided_agreement_pct": bat_ev["decided_agreement_pct"],
            }
        )
        oof_rows.append(outer_te)

    oof_df = pd.concat(oof_rows, ignore_index=True)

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

    abs_err_all = np.abs(oof_df["pred_soh"].values - oof_df["soh"].values)
    cov80_all = round(float(np.mean(abs_err_all <= 1.2816 * oof_df["sigma_het"].values) * 100.0), 1)
    cov90_all = round(float(np.mean(abs_err_all <= 1.6449 * oof_df["sigma_het"].values) * 100.0), 1)

    tradeoff_curve = []
    for ratio in CANDIDATE_RATIOS:
        ev = evaluate_routing(oof_df, "pred_soh", "sigma_het", c_unsafe=float(ratio))
        tradeoff_curve.append(
            {
                "c_unsafe": ratio,
                "unsafe_pct": ev["unsafe_pct"],
                "unsafe_count": ev["unsafe_count"],
                "test_required_pct": ev["test_required_pct"],
                "wasteful_pct": ev["wasteful_pct"],
                "decided_agreement_pct": ev["decided_agreement_pct"],
            }
        )

    # Bootstrap 95% CI across cells (1000 resamples, fixed seed)
    rng = np.random.default_rng(SEED)
    cell_df = pd.DataFrame(per_cell)
    boot_mae, boot_unsafe, boot_defer = [], [], []
    n_cells = len(cell_df)
    for _ in range(1000):
        idx = rng.integers(0, n_cells, size=n_cells)
        sample = cell_df.iloc[idx]
        w = sample["cycles"].values
        boot_mae.append(float(np.average(sample["soh_mae_pts"].values, weights=w)))
        boot_unsafe.append(float(np.average(sample["unsafe_pct"].values, weights=w)))
        boot_defer.append(float(np.average(sample["test_required_pct"].values, weights=w)))

    return {
        "cells": cells,
        "n_cells": int(len(cells)),
        "total_cycles": int(len(oof_df)),
        "metrics": {
            "soh_mae_pts": round(float(mean_absolute_error(oof_df["soh"], oof_df["pred_soh"])), 2),
            "soh_rmse_pts": round(float(root_mean_squared_error(oof_df["soh"], oof_df["pred_soh"])), 2),
        },
        "calibration": {
            "cov80_pct": cov80_all,
            "cov90_pct": cov90_all,
        },
        "decision_agreement": {
            "n": int(len(oof_df)),
            "unsafe_count": int(unsafe_mask.sum()),
            "unsafe_pct": round(float(unsafe_mask.mean() * 100.0), 2),
            "wasteful_count": int(wasteful_mask.sum()),
            "wasteful_pct": round(float(wasteful_mask.mean() * 100.0), 2),
            "test_required_count": int(test_mask.sum()),
            "test_required_pct": round(float(test_mask.mean() * 100.0), 2),
            "decided_agreement_pct": round(
                float(np.mean(np.array(nested_gt)[decided_mask] == np.array(nested_preds)[decided_mask]) * 100.0), 2
            ) if decided_mask.any() else 0.0,
        },
        "bootstrap_95ci": {
            "soh_mae_pts": [round(float(np.percentile(boot_mae, 2.5)), 2), round(float(np.percentile(boot_mae, 97.5)), 2)],
            "unsafe_pct": [round(float(np.percentile(boot_unsafe, 2.5)), 2), round(float(np.percentile(boot_unsafe, 97.5)), 2)],
            "test_required_pct": [round(float(np.percentile(boot_defer, 2.5)), 2), round(float(np.percentile(boot_defer, 97.5)), 2)],
        },
        "tradeoff_curve": tradeoff_curve,
        "per_cell": per_cell,
    }


def compute_band_coverage(df_all: pd.DataFrame) -> dict:
    cells = sorted(df_all["cell_id"].unique().tolist())
    bands = {
        "ge_80": 0,
        "70_to_80": 0,
        "60_to_70": 0,
        "lt_60": 0,
        "safety_temp_ge_48": 0,
    }
    for c in cells:
        sub = df_all[df_all["cell_id"] == c]
        s = sub["soh"].values
        t = sub["max_temp_c"].values
        if np.any(s >= 80):
            bands["ge_80"] += 1
        if np.any((s >= 70) & (s < 80)):
            bands["70_to_80"] += 1
        if np.any((s >= 60) & (s < 70)):
            bands["60_to_70"] += 1
        if np.any(s < 60):
            bands["lt_60"] += 1
        if np.any(t >= 48):
            bands["safety_temp_ge_48"] += 1
    return bands


def main():
    by_dataset, all_paths = load_all_datasets(EXTRACTED_DIR)
    file_hashes = {p.name: sha256_file(p) for p in sorted(all_paths)}

    per_dataset = {}
    for ds_id, df_ds in by_dataset.items():
        print(f"Running Nested LOBO on {ds_id} ({df_ds['cell_id'].nunique()} cells, {len(df_ds)} cycles)...")
        per_dataset[ds_id] = run_nested_lobo(df_ds)

    pooled_df = pd.concat(by_dataset.values(), ignore_index=True)
    print(f"Running Nested LOBO POOLED ({pooled_df['cell_id'].nunique()} cells, {len(pooled_df)} cycles)...")
    pooled = run_nested_lobo(pooled_df)

    band_coverage = compute_band_coverage(pooled_df)

    results_v3 = {
        "status": "completed",
        "version": "v3-multi-regime",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "git_commit": get_git_commit(),
        "seed": SEED,
        "split_method": "Nested Leave-One-Battery-Out (LOBO) per dataset and pooled — zero cycle leakage",
        "chemistry_summary": {
            "LiCoO2_NCA_18650": {
                "cells": pooled["n_cells"],
                "cycles": pooled["total_cycles"],
                "soh_mae_pts": pooled["metrics"]["soh_mae_pts"],
                "unsafe_pct": pooled["decision_agreement"]["unsafe_pct"],
            },
            "LFP": {
                "status": "pending — 0 LFP cells in validation/data/",
            },
        },
        "band_coverage_cells": band_coverage,
        "per_dataset": per_dataset,
        "pooled": pooled,
        "file_sha256": file_hashes,
    }

    with open(RESULTS_V3_PATH, "w", encoding="utf-8") as f:
        json.dump(results_v3, f, indent=2)

    print(f"\nWrote v3 results to {RESULTS_V3_PATH}")
    print("Band coverage (cells out of 18):", band_coverage)
    print("Pooled summary:", json.dumps({k: v for k, v in pooled.items() if k not in ("per_cell", "cells")}, indent=2))
    for ds_id, ds_res in per_dataset.items():
        print(f"  {ds_id}: cells={ds_res['n_cells']}, cycles={ds_res['total_cycles']}, MAE={ds_res['metrics']['soh_mae_pts']}, unsafe={ds_res['decision_agreement']['unsafe_pct']}%, defer={ds_res['decision_agreement']['test_required_pct']}%")


if __name__ == "__main__":
    main()
