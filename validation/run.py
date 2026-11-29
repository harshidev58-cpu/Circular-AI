#!/usr/bin/env python3
"""
CircularAI India — Nested-LOBO Public Dataset Validation Pipeline (v2)

Implements:
- Leakage-free Leave-One-Battery-Out (LOBO) cross-validation on NASA PCoE
- Estimator comparison (Ridge vs GradientBoosting vs GaussianProcess)
- Inner-LOBO tuning of causal rolling-median window W, heteroscedastic sigma(pred_soh),
  and asymmetric cost ratio C_UNSAFE/C_WASTE
- Trade-off curve across fixed C_UNSAFE ratios {3, 10, 30, 100}
- Threshold sensitivity (-5 / +5 SoH pts)
- Dataset SHA-256 hashes, UTC date, and git commit hash in validation/results.json
"""

import hashlib
import json
import math
import subprocess
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.io import loadmat
from scipy.stats import norm
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import ConstantKernel, RBF, WhiteKernel
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_absolute_error, root_mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

NASA_URL = "https://phm-datasets.s3.amazonaws.com/NASA/5.+Battery+Data+Set.zip"
TARGET_BATTERIES = ["B0005", "B0006", "B0007", "B0018"]
SEED = 42
CANDIDATE_RATIOS = [3, 10, 30, 100]
CANDIDATE_WINDOWS = [1, 3, 5, 7, 9]

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
RESULTS_PATH = BASE_DIR / "results.json"

FEATURE_COLS = [
    "cycle",
    "discharge_duration_s",
    "mean_voltage",
    "min_voltage",
    "voltage_drop",
    "mean_temp_c",
    "max_temp_c",
    "temp_rise_c",
]

LEVEL_MAP = {
    "RECYCLE": 0,
    "SECOND_LIFE": 1,
    "REPAIR": 1,
    "CONTINUE_EV": 2,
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


def download_and_extract_nasa() -> list[Path]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    outer_zip = DATA_DIR / "NASA_Battery_Data_Set.zip"

    if not outer_zip.exists():
        print(f"Downloading NASA PCoE dataset from {NASA_URL} ...")
        urllib.request.urlretrieve(NASA_URL, outer_zip)

    mat_files = {f.stem: f for f in DATA_DIR.rglob("*.mat")}
    if all(b in mat_files for b in TARGET_BATTERIES):
        return [mat_files[b] for b in TARGET_BATTERIES]

    with zipfile.ZipFile(outer_zip, "r") as zf:
        for member in zf.namelist():
            if member.endswith(".zip") or any(b in member for b in TARGET_BATTERIES):
                zf.extract(member, DATA_DIR)

    for inner_zip in DATA_DIR.rglob("*.zip"):
        if inner_zip == outer_zip:
            continue
        with zipfile.ZipFile(inner_zip, "r") as zf:
            zf.extractall(DATA_DIR / "extracted")

    mat_files = {f.stem: f for f in DATA_DIR.rglob("*.mat")}
    return [mat_files[b] for b in TARGET_BATTERIES if b in mat_files]


def parse_nasa_battery(mat_path: Path) -> pd.DataFrame:
    battery_id = mat_path.stem
    mat = loadmat(str(mat_path), simplify_cells=True)
    cycles = mat[battery_id]["cycle"]

    rows = []
    discharge_idx = 0
    for c in cycles:
        if str(c.get("type", "")).lower() != "discharge":
            continue
        data = c.get("data", {})
        cap = data.get("Capacity")
        if cap is None or (isinstance(cap, np.ndarray) and cap.size == 0):
            continue
        cap_val = float(np.asarray(cap).item())
        if math.isnan(cap_val) or cap_val <= 0:
            continue

        v = np.asarray(data["Voltage_measured"], dtype=float).ravel()
        t = np.asarray(data["Temperature_measured"], dtype=float).ravel()
        time_arr = np.asarray(data["Time"], dtype=float).ravel()

        discharge_idx += 1
        rows.append(
            {
                "battery_id": battery_id,
                "cycle": discharge_idx,
                "capacity_ah": cap_val,
                "discharge_duration_s": float(time_arr[-1] - time_arr[0]),
                "mean_voltage": float(np.mean(v)),
                "min_voltage": float(np.min(v)),
                "voltage_drop": float(v[0] - v[-1]),
                "mean_temp_c": float(np.mean(t)),
                "max_temp_c": float(np.max(t)),
                "temp_rise_c": float(t[-1] - t[0]),
            }
        )

    df = pd.DataFrame(rows)
    initial_cap = df["capacity_ah"].iloc[0]
    df["soh"] = 100.0 * df["capacity_ah"] / initial_cap

    for thresh in (80, 70, 60):
        below = df.index[df["soh"] <= thresh]
        if len(below) > 0:
            cross_cycle = df.loc[below[0], "cycle"]
            df[f"rul_{thresh}"] = np.maximum(0, cross_cycle - df["cycle"])
        else:
            df[f"rul_{thresh}"] = np.maximum(0, df["cycle"].max() - df["cycle"])

    return df


def causal_rolling_median(series: np.ndarray, window: int) -> np.ndarray:
    if window <= 1:
        return series.copy()
    out = np.empty_like(series)
    for i in range(len(series)):
        start = max(0, i - window + 1)
        out[i] = np.median(series[start : i + 1])
    return out


def route_asymmetric(
    soh: float,
    max_temp_c: float,
    sigma: float | None,
    c_unsafe: float = 10.0,
    c_waste: float = 1.0,
    c_test: float = 0.5,
    low_thresh: float = 60.0,
    high_thresh: float = 80.0,
    critical_temp_c: float = 48.0,
) -> str:
    if max_temp_c >= critical_temp_c:
        return "RECYCLE"

    if sigma is None or sigma <= 0:
        if soh >= high_thresh:
            return "CONTINUE_EV"
        if soh >= low_thresh:
            return "SECOND_LIFE"
        return "RECYCLE"

    p0 = float(norm.cdf((low_thresh - soh) / sigma))
    p2 = float(1.0 - norm.cdf((high_thresh - soh) / sigma))
    p1 = max(0.0, 1.0 - p0 - p2)
    probs = [p0, p1, p2]

    costs = []
    for k in (0, 1, 2):
        c = 0.0
        for j in (0, 1, 2):
            if k > j:
                c += probs[j] * c_unsafe * (k - j)
            elif k < j:
                c += probs[j] * c_waste * (j - k)
        costs.append(c)

    best_k = int(np.argmin(costs))
    if c_test < costs[best_k]:
        return "TEST_REQUIRED"
    return {0: "RECYCLE", 1: "SECOND_LIFE", 2: "CONTINUE_EV"}[best_k]


def evaluate_routing(
    df_eval: pd.DataFrame,
    soh_col: str,
    sigma_col: str,
    c_unsafe: float,
    low_thresh: float = 60.0,
    high_thresh: float = 80.0,
) -> dict:
    gt = [
        route_asymmetric(s, t, None, low_thresh=low_thresh, high_thresh=high_thresh)
        for s, t in zip(df_eval["soh"], df_eval["max_temp_c"])
    ]
    pred = [
        route_asymmetric(
            s, t, sig, c_unsafe=c_unsafe, low_thresh=low_thresh, high_thresh=high_thresh
        )
        for s, t, sig in zip(df_eval[soh_col], df_eval["max_temp_c"], df_eval[sigma_col])
    ]
    n = len(gt)
    gt_lvl = np.array([LEVEL_MAP[r] for r in gt])
    pred_lvl = np.array([LEVEL_MAP.get(r, -1) for r in pred])

    unsafe_mask = (pred_lvl >= 0) & (pred_lvl > gt_lvl)
    wasteful_mask = (pred_lvl >= 0) & (pred_lvl < gt_lvl)
    test_mask = np.array([r == "TEST_REQUIRED" for r in pred])
    decided_mask = ~test_mask

    sev_score = int(np.sum(pred_lvl[unsafe_mask] - gt_lvl[unsafe_mask])) if unsafe_mask.any() else 0
    exact_agree = float(np.mean(np.array(gt) == np.array(pred)))
    decided_agree = (
        float(np.mean(np.array(gt)[decided_mask] == np.array(pred)[decided_mask]))
        if decided_mask.any()
        else 0.0
    )

    cm_df = pd.crosstab(
        pd.Series(gt, name="true"), pd.Series(pred, name="pred")
    )
    cm_dict = {
        str(idx): {str(col): int(cm_df.loc[idx, col]) for col in cm_df.columns}
        for idx in cm_df.index
    }

    return {
        "n": int(n),
        "unsafe_count": int(unsafe_mask.sum()),
        "unsafe_pct": round(float(unsafe_mask.mean() * 100.0), 2),
        "severity_weighted_unsafe_score": sev_score,
        "wasteful_count": int(wasteful_mask.sum()),
        "wasteful_pct": round(float(wasteful_mask.mean() * 100.0), 2),
        "test_required_count": int(test_mask.sum()),
        "test_required_pct": round(float(test_mask.mean() * 100.0), 2),
        "overall_agreement_pct": round(exact_agree * 100.0, 2),
        "decided_agreement_pct": round(decided_agree * 100.0, 2),
        "confusion_matrix": cm_dict,
    }


def run_estimator_comparison(df: pd.DataFrame, batteries: list[str]) -> list[dict]:
    specs = {
        "Ridge(alpha=10)": lambda: make_pipeline(StandardScaler(), Ridge(alpha=10.0)),
        "GradientBoosting": lambda: GradientBoostingRegressor(
            n_estimators=80, max_depth=3, learning_rate=0.05, random_state=SEED
        ),
        "GaussianProcess": lambda: make_pipeline(
            StandardScaler(),
            GaussianProcessRegressor(
                kernel=ConstantKernel(100.0) * RBF(length_scale=1.0)
                + WhiteKernel(noise_level=5.0),
                normalize_y=True,
                random_state=SEED,
            ),
        ),
    }
    rows = []
    for name, builder in specs.items():
        y_t_all, y_p_all = [], []
        per_bat_mae = {}
        for test_b in batteries:
            tr = df[df["battery_id"] != test_b]
            te = df[df["battery_id"] == test_b]
            m = builder()
            m.fit(tr[FEATURE_COLS].values, tr["soh"].values)
            p = np.clip(m.predict(te[FEATURE_COLS].values), 0.0, 105.0)
            y_t_all.append(te["soh"].values)
            y_p_all.append(p)
            per_bat_mae[test_b] = round(float(mean_absolute_error(te["soh"].values, p)), 2)
        y_t = np.concatenate(y_t_all)
        y_p = np.concatenate(y_p_all)
        rows.append(
            {
                "estimator": name,
                "soh_mae_pts": round(float(mean_absolute_error(y_t, y_p)), 2),
                "soh_rmse_pts": round(float(root_mean_squared_error(y_t, y_p)), 2),
                "per_battery_mae": per_bat_mae,
            }
        )
    return rows


def run_validation() -> dict:
    mat_paths = download_and_extract_nasa()
    file_hashes = {p.name: sha256_file(p) for p in sorted(mat_paths)}
    df = pd.concat([parse_nasa_battery(p) for p in mat_paths], ignore_index=True)
    batteries = sorted(df["battery_id"].unique().tolist())

    estimator_comparison = run_estimator_comparison(df, batteries)

    oof_rows = []
    per_battery = []

    for test_bat in batteries:
        outer_tr = df[df["battery_id"] != test_bat].copy()
        outer_te = df[df["battery_id"] == test_bat].copy()
        inner_bats = sorted(outer_tr["battery_id"].unique().tolist())

        # Inner LOBO on the 3 training batteries (zero test leakage)
        inner_oof = []
        for val_b in inner_bats:
            in_tr = outer_tr[outer_tr["battery_id"] != val_b]
            in_va = outer_tr[outer_tr["battery_id"] == val_b].copy()
            m_in = make_pipeline(StandardScaler(), Ridge(alpha=10.0))
            m_in.fit(in_tr[FEATURE_COLS].values, in_tr["soh"].values)
            in_va["raw_pred"] = np.clip(m_in.predict(in_va[FEATURE_COLS].values), 0.0, 105.0)
            inner_oof.append(in_va)
        inner_oof_df = pd.concat(inner_oof, ignore_index=True)

        # Tune causal smoothing window W on inner OOF MAE
        best_w = 1
        best_w_mae = 1e9
        for w in CANDIDATE_WINDOWS:
            sm_all = np.concatenate(
                [
                    causal_rolling_median(
                        inner_oof_df[inner_oof_df["battery_id"] == vb]["raw_pred"].values, w
                    )
                    for vb in inner_bats
                ]
            )
            mae_w = mean_absolute_error(inner_oof_df["soh"].values, sm_all)
            if mae_w < best_w_mae:
                best_w_mae = mae_w
                best_w = w

        # Apply tuned W to inner OOF
        sm_inner = []
        for vb in inner_bats:
            sub = inner_oof_df[inner_oof_df["battery_id"] == vb].copy()
            sub["sm_pred"] = causal_rolling_median(sub["raw_pred"].values, best_w)
            sm_inner.append(sub)
        sm_inner_df = pd.concat(sm_inner, ignore_index=True)

        # Fit heteroscedastic sigma(pred_soh) = clip(max(inner_rmse, a + b*max(0, 80 - pred_soh)), inner_rmse, 15)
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

        # Tune C_UNSAFE ratio on inner OOF (minimize unsafe_pct, tie-break by lowest test_required_pct)
        best_ratio = 10
        best_key = (1e9, 1e9)
        for ratio in CANDIDATE_RATIOS:
            ev = evaluate_routing(sm_inner_df, "sm_pred", "sigma_het", c_unsafe=float(ratio))
            key = (ev["unsafe_pct"], ev["test_required_pct"])
            if key < best_key:
                best_key = key
                best_ratio = ratio

        # Fit outer Ridge on all 3 training batteries
        soh_model = make_pipeline(StandardScaler(), Ridge(alpha=10.0))
        soh_model.fit(outer_tr[FEATURE_COLS].values, outer_tr["soh"].values)
        raw_test = np.clip(soh_model.predict(outer_te[FEATURE_COLS].values), 0.0, 105.0)
        sm_test = causal_rolling_median(raw_test, best_w)
        deficit_te = np.maximum(0.0, 80.0 - sm_test)
        sigma_test = np.clip(intercept + slope * deficit_te, inner_rmse, 15.0)

        outer_te["raw_pred"] = raw_test
        outer_te["pred_soh"] = sm_test
        outer_te["sigma_het"] = sigma_test
        outer_te["tuned_w"] = best_w
        outer_te["tuned_c_unsafe"] = best_ratio

        # RUL models (Ridge, LOBO)
        rul_metrics = {}
        for thresh in (80, 70, 60):
            rul_model = make_pipeline(StandardScaler(), Ridge(alpha=10.0))
            rul_model.fit(outer_tr[FEATURE_COLS].values, outer_tr[f"rul_{thresh}"].values)
            pred_rul = np.maximum(0.0, rul_model.predict(outer_te[FEATURE_COLS].values))
            outer_te[f"pred_rul_{thresh}"] = pred_rul
            rul_metrics[f"rul_{thresh}_mae_cycles"] = round(
                float(mean_absolute_error(outer_te[f"rul_{thresh}"], pred_rul)), 2
            )

        abs_err_sm = np.abs(sm_test - outer_te["soh"].values)
        cov80 = float(np.mean(abs_err_sm <= 1.2816 * sigma_test) * 100.0)
        cov90 = float(np.mean(abs_err_sm <= 1.6449 * sigma_test) * 100.0)

        bat_routing = evaluate_routing(
            outer_te, "pred_soh", "sigma_het", c_unsafe=float(best_ratio)
        )

        per_battery.append(
            {
                "battery_id": test_bat,
                "cycles": int(len(outer_te)),
                "soh_min": round(float(outer_te["soh"].min()), 2),
                "soh_max": round(float(outer_te["soh"].max()), 2),
                "tuned_window": int(best_w),
                "tuned_c_unsafe": int(best_ratio),
                "raw_soh_mae_pts": round(float(mean_absolute_error(outer_te["soh"], raw_test)), 2),
                "soh_mae_pts": round(float(mean_absolute_error(outer_te["soh"], sm_test)), 2),
                "soh_rmse_pts": round(float(root_mean_squared_error(outer_te["soh"], sm_test)), 2),
                "mean_sigma_pts": round(float(np.mean(sigma_test)), 2),
                "cov80_pct": round(cov80, 1),
                "cov90_pct": round(cov90, 1),
                "unsafe_pct": bat_routing["unsafe_pct"],
                "unsafe_count": bat_routing["unsafe_count"],
                "test_required_pct": bat_routing["test_required_pct"],
                "wasteful_pct": bat_routing["wasteful_pct"],
                **rul_metrics,
            }
        )
        oof_rows.append(outer_te)

    oof_df = pd.concat(oof_rows, ignore_index=True)

    # Nested-tuned overall routing (using each fold's tuned_c_unsafe)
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
    oof_df["gt_route"] = nested_gt
    oof_df["pred_route"] = nested_preds
    gt_lvl = np.array([LEVEL_MAP[r] for r in nested_gt])
    pred_lvl = np.array([LEVEL_MAP.get(r, -1) for r in nested_preds])
    unsafe_mask = (pred_lvl >= 0) & (pred_lvl > gt_lvl)
    wasteful_mask = (pred_lvl >= 0) & (pred_lvl < gt_lvl)
    test_mask = np.array([r == "TEST_REQUIRED" for r in nested_preds])
    decided_mask = ~test_mask
    cm_df = pd.crosstab(pd.Series(nested_gt, name="true"), pd.Series(nested_preds, name="pred"))

    nested_routing = {
        "n": int(len(oof_df)),
        "unsafe_count": int(unsafe_mask.sum()),
        "unsafe_pct": round(float(unsafe_mask.mean() * 100.0), 2),
        "severity_weighted_unsafe_score": int(np.sum(pred_lvl[unsafe_mask] - gt_lvl[unsafe_mask])) if unsafe_mask.any() else 0,
        "wasteful_count": int(wasteful_mask.sum()),
        "wasteful_pct": round(float(wasteful_mask.mean() * 100.0), 2),
        "test_required_count": int(test_mask.sum()),
        "test_required_pct": round(float(test_mask.mean() * 100.0), 2),
        "overall_agreement_pct": round(float(np.mean(np.array(nested_gt) == np.array(nested_preds)) * 100.0), 2),
        "decided_agreement_pct": round(float(np.mean(np.array(nested_gt)[decided_mask] == np.array(nested_preds)[decided_mask]) * 100.0), 2) if decided_mask.any() else 0.0,
        "confusion_matrix": {
            str(idx): {str(col): int(cm_df.loc[idx, col]) for col in cm_df.columns}
            for idx in cm_df.index
        },
    }

    # Trade-off curve across fixed C_UNSAFE ratios
    tradeoff_curve = []
    for ratio in CANDIDATE_RATIOS:
        ev = evaluate_routing(oof_df, "pred_soh", "sigma_het", c_unsafe=float(ratio))
        per_bat_curve = {}
        for b in batteries:
            sub = oof_df[oof_df["battery_id"] == b]
            ev_b = evaluate_routing(sub, "pred_soh", "sigma_het", c_unsafe=float(ratio))
            per_bat_curve[b] = {
                "unsafe_pct": ev_b["unsafe_pct"],
                "test_required_pct": ev_b["test_required_pct"],
                "wasteful_pct": ev_b["wasteful_pct"],
            }
        tradeoff_curve.append(
            {
                "c_unsafe": ratio,
                "unsafe_pct": ev["unsafe_pct"],
                "unsafe_count": ev["unsafe_count"],
                "test_required_pct": ev["test_required_pct"],
                "wasteful_pct": ev["wasteful_pct"],
                "decided_agreement_pct": ev["decided_agreement_pct"],
                "per_battery": per_bat_curve,
            }
        )

    # Threshold sensitivity (-5 / +5 SoH pts) at default C_UNSAFE=10
    threshold_sensitivity = []
    for shift in (-5, 0, 5):
        ev_s = evaluate_routing(
            oof_df,
            "pred_soh",
            "sigma_het",
            c_unsafe=10.0,
            low_thresh=60.0 + shift,
            high_thresh=80.0 + shift,
        )
        threshold_sensitivity.append(
            {
                "shift_pts": shift,
                "thresholds": f"{60 + shift}% / {80 + shift}%",
                "unsafe_pct": ev_s["unsafe_pct"],
                "unsafe_count": ev_s["unsafe_count"],
                "test_required_pct": ev_s["test_required_pct"],
                "wasteful_pct": ev_s["wasteful_pct"],
                "decided_agreement_pct": ev_s["decided_agreement_pct"],
            }
        )

    abs_err_all = np.abs(oof_df["pred_soh"].values - oof_df["soh"].values)
    overall_cov80 = round(float(np.mean(abs_err_all <= 1.2816 * oof_df["sigma_het"].values) * 100.0), 1)
    overall_cov90 = round(float(np.mean(abs_err_all <= 1.6449 * oof_df["sigma_het"].values) * 100.0), 1)

    overall_rul = {}
    for thresh in (80, 70, 60):
        overall_rul[f"rul_{thresh}_mae_cycles"] = round(
            float(mean_absolute_error(oof_df[f"rul_{thresh}"], oof_df[f"pred_rul_{thresh}"])), 2
        )
        overall_rul[f"rul_{thresh}_rmse_cycles"] = round(
            float(root_mean_squared_error(oof_df[f"rul_{thresh}"], oof_df[f"pred_rul_{thresh}"])), 2
        )

    # Calibration curve points across nominal confidence levels
    calibration_curve = []
    for nom, z in [(50, 0.6745), (68, 1.0), (80, 1.2816), (90, 1.6449), (95, 1.96)]:
        emp = round(float(np.mean(abs_err_all <= z * oof_df["sigma_het"].values) * 100.0), 1)
        calibration_curve.append({"nominal_pct": nom, "empirical_pct": emp})

    plot_points = []
    for bat in batteries:
        sub = oof_df[oof_df["battery_id"] == bat].iloc[::3]
        for _, r in sub.iterrows():
            plot_points.append(
                {
                    "battery_id": bat,
                    "cycle": int(r["cycle"]),
                    "actual_soh": round(float(r["soh"]), 2),
                    "predicted_soh": round(float(r["pred_soh"]), 2),
                    "sigma_het": round(float(r["sigma_het"]), 2),
                    "error_pts": round(float(r["pred_soh"] - r["soh"]), 2),
                }
            )

    results = {
        "status": "completed",
        "version": "v2-nested-lobo",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "git_commit": get_git_commit(),
        "seed": SEED,
        "dataset": {
            "name": "NASA PCoE Li-ion Battery Aging Dataset",
            "citation": "B. Saha and K. Goebel (2007), NASA Ames Prognostics Data Repository",
            "batteries": batteries,
            "total_discharge_cycles": int(len(oof_df)),
            "file_sha256": file_hashes,
        },
        "split_method": "Nested Leave-One-Battery-Out (LOBO) by Battery ID — zero cycle leakage",
        "estimator": "Ridge(alpha=10.0) + causal rolling median (nested-tuned W) + heteroscedastic sigma(pred_soh)",
        "estimator_comparison": estimator_comparison,
        "metrics": {
            "raw_soh_mae_pts": round(float(mean_absolute_error(oof_df["soh"], oof_df["raw_pred"])), 2),
            "soh_mae_pts": round(float(mean_absolute_error(oof_df["soh"], oof_df["pred_soh"])), 2),
            "soh_rmse_pts": round(float(root_mean_squared_error(oof_df["soh"], oof_df["pred_soh"])), 2),
            **overall_rul,
        },
        "calibration": {
            "cov80_pct": overall_cov80,
            "cov90_pct": overall_cov90,
            "curve": calibration_curve,
        },
        "decision_agreement": nested_routing,
        "tradeoff_curve": tradeoff_curve,
        "threshold_sensitivity": threshold_sensitivity,
        "per_battery": per_battery,
        "plot_points": plot_points,
    }

    with open(RESULTS_PATH, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    print(f"Wrote v2 validation results to {RESULTS_PATH}")
    print("Nested routing:", json.dumps(nested_routing, indent=2))
    print("Trade-off curve:", json.dumps([{k: v for k, v in x.items() if k != 'per_battery'} for x in tradeoff_curve], indent=2))
    return results


if __name__ == "__main__":
    run_validation()
