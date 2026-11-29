#!/usr/bin/env python3
"""
Phase A Diagnostic Script for v1 NASA PCoE LOBO Validation.
Outputs exact dangerous cases, confusion matrices, residual spread by SoH band,
and empirical coverage of the constant +/- 4.6 interval.
"""
import json
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.metrics import root_mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from run import download_and_extract_nasa, parse_nasa_battery, route_battery

LEVEL_MAP = {
    "RECYCLE": 0,
    "SECOND_LIFE": 1,
    "REPAIR": 1,
    "CONTINUE_EV": 2,
}

def main():
    mat_paths = download_and_extract_nasa()
    df = pd.concat([parse_nasa_battery(p) for p in mat_paths], ignore_index=True)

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
    for test_bat in batteries:
        train_df = df[df["battery_id"] != test_bat]
        test_df = df[df["battery_id"] == test_bat].copy()
        model = make_pipeline(StandardScaler(), Ridge(alpha=10.0))
        model.fit(train_df[feature_cols].values, train_df["soh"].values)
        test_df["pred_soh"] = np.clip(model.predict(test_df[feature_cols].values), 0.0, 105.0)
        oof_rows.append(test_df)

    oof_df = pd.concat(oof_rows, ignore_index=True)
    overall_rmse = float(root_mean_squared_error(oof_df["soh"], oof_df["pred_soh"]))
    oof_df["residual"] = oof_df["pred_soh"] - oof_df["soh"]
    oof_df["abs_err"] = oof_df["residual"].abs()

    oof_df["gt_route"] = [route_battery(s, t, None) for s, t in zip(oof_df["soh"], oof_df["max_temp_c"])]
    oof_df["pred_route"] = [route_battery(s, t, overall_rmse) for s, t in zip(oof_df["pred_soh"], oof_df["max_temp_c"])]
    oof_df["gt_level"] = oof_df["gt_route"].map(LEVEL_MAP)
    oof_df["pred_level"] = oof_df["pred_route"].map(lambda r: LEVEL_MAP.get(r, -1))

    # Unsafe = pred_level >= 0 and pred_level > gt_level
    unsafe = oof_df[(oof_df["pred_level"] >= 0) & (oof_df["pred_level"] > oof_df["gt_level"])].copy()
    wasteful = oof_df[(oof_df["pred_level"] >= 0) & (oof_df["pred_level"] < oof_df["gt_level"])].copy()

    # Band floor for unsafe: if gt_level==0 -> 60, if gt_level==1 -> 80
    def below_floor(row):
        floor = 60.0 if row["gt_level"] == 0 else 80.0
        return max(0.0, floor - row["soh"])

    unsafe["below_floor_pts"] = unsafe.apply(below_floor, axis=1)
    unsafe["level_diff"] = unsafe["pred_level"] - unsafe["gt_level"]

    print(f"=== OVERALL (n={len(oof_df)}, v1 RMSE={overall_rmse:.4f}) ===")
    print(f"Unsafe count: {len(unsafe)} ({len(unsafe)/len(oof_df)*100:.2f}%)")
    print(f"Severity-weighted unsafe score (sum level diff): {int(unsafe['level_diff'].sum())}")
    print(f"Mean SoH pts below band floor (unsafe): {unsafe['below_floor_pts'].mean():.2f}")
    print(f"Wasteful count: {len(wasteful)} ({len(wasteful)/len(oof_df)*100:.2f}%)")
    print(f"TEST_REQUIRED count: {(oof_df['pred_route']=='TEST_REQUIRED').sum()} ({(oof_df['pred_route']=='TEST_REQUIRED').mean()*100:.2f}%)")

    print("\n=== ALL UNSAFE CASES ===")
    for _, r in unsafe.iterrows():
        print(
            f"{r['battery_id']} | cyc {int(r['cycle']):3d} | true_soh={r['soh']:6.2f} | "
            f"est_soh={r['pred_soh']:6.2f} | err={r['residual']:+6.2f} | "
            f"{r['gt_route']} -> {r['pred_route']} (below_floor={r['below_floor_pts']:.2f})"
        )

    print("\n=== CONFUSION MATRIX (OVERALL) ===")
    cm = pd.crosstab(oof_df["gt_route"], oof_df["pred_route"], margins=True)
    print(cm.to_string())

    for b in batteries:
        sub = oof_df[oof_df["battery_id"] == b]
        print(f"\n=== CONFUSION MATRIX ({b}, n={len(sub)}) ===")
        print(pd.crosstab(sub["gt_route"], sub["pred_route"], margins=True).to_string())

    print("\n=== RESIDUAL SPREAD BY TRUE SOH BAND ===")
    oof_df["band"] = pd.cut(oof_df["soh"], bins=[0, 60, 70, 80, 105], labels=["<60", "60-70", "70-80", ">=80"])
    print(oof_df.groupby("band", observed=False)["residual"].agg(["count", "mean", "std", lambda s: s.abs().mean()]).rename(columns={"<lambda_0>": "mae"}).to_string())

    print("\n=== EMPIRICAL COVERAGE OF +/- 4.6 PTS (1*RMSE ~68.3%) & 1.28*RMSE (80%) & 1.645*RMSE (90%) ===")
    for name, mult in [("+-1.0*RMSE (4.60, nom 68.3%)", 1.0), ("+-1.282*RMSE (5.90, nom 80%)", 1.2816), ("+-1.645*RMSE (7.57, nom 90%)", 1.6449)]:
        half = mult * overall_rmse
        cov_all = (oof_df["abs_err"] <= half).mean() * 100
        per_b = {b: round((oof_df[oof_df["battery_id"]==b]["abs_err"] <= half).mean()*100, 1) for b in batteries}
        print(f"{name}: overall={cov_all:.1f}% | per_battery={per_b}")

if __name__ == "__main__":
    main()
