#!/usr/bin/env python3
"""
CircularAI India — Public Dataset Validation Pipeline
Evaluates SoH & RUL estimation and decision engine agreement on the NASA PCoE
Li-ion Battery Aging Dataset using strict Leave-One-Battery-Out (LOBO) splitting.
"""

import json
import math
import os
import urllib.request
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.io import loadmat
from scipy.stats import norm
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, root_mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

NASA_URL = "https://phm-datasets.s3.amazonaws.com/NASA/5.+Battery+Data+Set.zip"
TARGET_BATTERIES = ["B0005", "B0006", "B0007", "B0018"]

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
RESULTS_PATH = BASE_DIR / "results.json"

# Decision thresholds matching src/lib/decisionEngine.ts
THRESHOLDS = {
    "continue_ev_min_soh": 80.0,
    "repair_min_soh": 70.0,
    "second_life_min_soh": 60.0,
    "critical_temp_c": 48.0,
    "min_certainty_pct": 80.0,
}


def download_and_extract_nasa() -> list[Path]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    outer_zip = DATA_DIR / "NASA_Battery_Data_Set.zip"

    if not outer_zip.exists():
        print(f"Downloading NASA PCoE dataset from {NASA_URL} ...")
        urllib.request.urlretrieve(NASA_URL, outer_zip)
        print(f"Downloaded {outer_zip.stat().st_size / (1024 * 1024):.1f} MB")

    mat_files = {f.stem: f for f in DATA_DIR.rglob("*.mat")}
    if all(b in mat_files for b in TARGET_BATTERIES):
        return [mat_files[b] for b in TARGET_BATTERIES]

    print("Extracting outer zip...")
    with zipfile.ZipFile(outer_zip, "r") as zf:
        for member in zf.namelist():
            if member.endswith(".zip") or any(b in member for b in TARGET_BATTERIES):
                zf.extract(member, DATA_DIR)

    # Extract nested FY08Q4 zip if present
    for inner_zip in DATA_DIR.rglob("*.zip"):
        if inner_zip == outer_zip:
            continue
        with zipfile.ZipFile(inner_zip, "r") as zf:
            zf.extractall(DATA_DIR / "extracted")

    mat_files = {f.stem: f for f in DATA_DIR.rglob("*.mat")}
    found = [mat_files[b] for b in TARGET_BATTERIES if b in mat_files]
    if not found:
        raise FileNotFoundError(
            f"Could not find {TARGET_BATTERIES} .mat files in {DATA_DIR}"
        )
    return found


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


def route_battery(
    soh: float, max_temp_c: float, uncertainty_pts: float | None = None
) -> str:
    if max_temp_c >= THRESHOLDS["critical_temp_c"]:
        return "RECYCLE"

    if soh >= THRESHOLDS["continue_ev_min_soh"]:
        provisional = "CONTINUE_EV"
    elif soh >= THRESHOLDS["second_life_min_soh"]:
        provisional = "SECOND_LIFE"
    else:
        provisional = "RECYCLE"

    if uncertainty_pts is None or uncertainty_pts <= 0:
        return provisional

    margin = min(
        abs(soh - THRESHOLDS["second_life_min_soh"]),
        abs(soh - THRESHOLDS["repair_min_soh"]),
        abs(soh - THRESHOLDS["continue_ev_min_soh"]),
    )
    certainty = round(float(norm.cdf(margin / uncertainty_pts)) * 100.0)
    if certainty < THRESHOLDS["min_certainty_pct"]:
        return "TEST_REQUIRED"
    return provisional


def run_validation() -> dict:
    mat_paths = download_and_extract_nasa()
    frames = [parse_nasa_battery(p) for p in mat_paths]
    df = pd.concat(frames, ignore_index=True)

    feature_cols = [
        "cycle",
        "discharge_duration_s",
        "mean_voltage",
        "min_voltage",
        "voltage_drop",
        "mean_temp_c",
        "max_temp_c",
        "temp_rise_c",
    ]

    batteries = sorted(df["battery_id"].unique().tolist())
    oof_rows = []
    per_battery = []

    for test_bat in batteries:
        train_df = df[df["battery_id"] != test_bat]
        test_df = df[df["battery_id"] == test_bat].copy()

        X_train = train_df[feature_cols].values
        X_test = test_df[feature_cols].values

        soh_model = make_pipeline(StandardScaler(), Ridge(alpha=10.0))
        soh_model.fit(X_train, train_df["soh"].values)
        test_df["pred_soh"] = np.clip(soh_model.predict(X_test), 0.0, 105.0)

        rul_metrics = {}
        for thresh in (80, 70, 60):
            rul_model = make_pipeline(StandardScaler(), Ridge(alpha=10.0))
            rul_model.fit(X_train, train_df[f"rul_{thresh}"].values)
            pred_rul = np.maximum(0.0, rul_model.predict(X_test))
            test_df[f"pred_rul_{thresh}"] = pred_rul
            rul_metrics[f"rul_{thresh}_mae_cycles"] = round(
                float(mean_absolute_error(test_df[f"rul_{thresh}"], pred_rul)), 2
            )

        bat_mae = float(mean_absolute_error(test_df["soh"], test_df["pred_soh"]))
        bat_rmse = float(root_mean_squared_error(test_df["soh"], test_df["pred_soh"]))

        per_battery.append(
            {
                "battery_id": test_bat,
                "cycles": int(len(test_df)),
                "soh_min": round(float(test_df["soh"].min()), 2),
                "soh_max": round(float(test_df["soh"].max()), 2),
                "soh_mae_pts": round(bat_mae, 2),
                "soh_rmse_pts": round(bat_rmse, 2),
                **rul_metrics,
            }
        )
        oof_rows.append(test_df)

    oof_df = pd.concat(oof_rows, ignore_index=True)

    overall_soh_mae = float(mean_absolute_error(oof_df["soh"], oof_df["pred_soh"]))
    overall_soh_rmse = float(root_mean_squared_error(oof_df["soh"], oof_df["pred_soh"]))

    overall_rul = {}
    for thresh in (80, 70, 60):
        overall_rul[f"rul_{thresh}_mae_cycles"] = round(
            float(mean_absolute_error(oof_df[f"rul_{thresh}"], oof_df[f"pred_rul_{thresh}"])),
            2,
        )
        overall_rul[f"rul_{thresh}_rmse_cycles"] = round(
            float(root_mean_squared_error(oof_df[f"rul_{thresh}"], oof_df[f"pred_rul_{thresh}"])),
            2,
        )

    # Decision agreement using held-out SoH RMSE as uncertainty
    oof_df["gt_route"] = [
        route_battery(s, t, uncertainty_pts=None)
        for s, t in zip(oof_df["soh"], oof_df["max_temp_c"])
    ]
    oof_df["pred_route"] = [
        route_battery(s, t, uncertainty_pts=overall_soh_rmse)
        for s, t in zip(oof_df["pred_soh"], oof_df["max_temp_c"])
    ]

    total_cycles = len(oof_df)
    exact_agreement = float((oof_df["gt_route"] == oof_df["pred_route"]).mean())
    test_req_mask = oof_df["pred_route"] == "TEST_REQUIRED"
    test_req_rate = float(test_req_mask.mean())

    non_test = oof_df[~test_req_mask]
    non_test_agreement = (
        float((non_test["gt_route"] == non_test["pred_route"]).mean())
        if len(non_test) > 0
        else 0.0
    )

    reuse_outcomes = {"CONTINUE_EV", "REPAIR", "SECOND_LIFE"}
    dangerous_mask = (oof_df["gt_route"] == "RECYCLE") & (
        oof_df["pred_route"].isin(reuse_outcomes)
    )
    dangerous_error_rate = float(dangerous_mask.mean())

    # Sample ~80 points evenly across batteries for lightweight frontend plotting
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
                    "error_pts": round(float(r["pred_soh"] - r["soh"]), 2),
                }
            )

    results = {
        "status": "completed",
        "dataset": {
            "name": "NASA PCoE Li-ion Battery Aging Dataset",
            "citation": "B. Saha and K. Goebel (2007), NASA Ames Prognostics Data Repository",
            "batteries": batteries,
            "total_discharge_cycles": int(total_cycles),
        },
        "split_method": "Leave-One-Battery-Out (LOBO) by Battery ID — zero cycle leakage",
        "estimator": "Ridge Regression (alpha=10.0) with StandardScaler on non-capacity discharge features",
        "metrics": {
            "soh_mae_pts": round(overall_soh_mae, 2),
            "soh_rmse_pts": round(overall_soh_rmse, 2),
            **overall_rul,
        },
        "decision_agreement": {
            "uncertainty_used_pts": round(overall_soh_rmse, 2),
            "overall_agreement_pct": round(exact_agreement * 100.0, 2),
            "decided_agreement_pct": round(non_test_agreement * 100.0, 2),
            "test_required_pct": round(test_req_rate * 100.0, 2),
            "dangerous_error_pct": round(dangerous_error_rate * 100.0, 2),
            "dangerous_error_count": int(dangerous_mask.sum()),
        },
        "per_battery": per_battery,
        "plot_points": plot_points,
    }

    with open(RESULTS_PATH, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    print(f"Wrote validation results to {RESULTS_PATH}")
    print(json.dumps({k: v for k, v in results.items() if k != "plot_points"}, indent=2))
    return results


if __name__ == "__main__":
    run_validation()
