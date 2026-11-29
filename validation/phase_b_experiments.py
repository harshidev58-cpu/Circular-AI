#!/usr/bin/env python3
"""
Phase B Nested-LOBO Experiments on NASA PCoE:
1. Estimator comparison (Ridge vs GradientBoosting vs GaussianProcess)
2. Heteroscedastic sigma from inner-LOBO OOF |residuals| (empirical 80%/90% coverage)
3. Causal history smoothing (rolling median window chosen by inner-LOBO CV)
"""
import numpy as np
import pandas as pd
from scipy.stats import norm
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF, WhiteKernel, ConstantKernel
from sklearn.linear_model import Ridge, LinearRegression
from sklearn.metrics import mean_absolute_error, root_mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from run import download_and_extract_nasa, parse_nasa_battery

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

def make_estimator(name: str):
    if name == "Ridge(alpha=10)":
        return make_pipeline(StandardScaler(), Ridge(alpha=10.0))
    if name == "GradientBoosting":
        return GradientBoostingRegressor(
            n_estimators=80, max_depth=3, learning_rate=0.05, random_state=42
        )
    if name == "GaussianProcess":
        kernel = ConstantKernel(100.0) * RBF(length_scale=1.0) + WhiteKernel(noise_level=5.0)
        return make_pipeline(
            StandardScaler(),
            GaussianProcessRegressor(kernel=kernel, normalize_y=True, random_state=42),
        )
    raise ValueError(name)

def causal_rolling_median(series: np.ndarray, window: int) -> np.ndarray:
    if window <= 1:
        return series.copy()
    out = np.empty_like(series)
    for i in range(len(series)):
        start = max(0, i - window + 1)
        out[i] = np.median(series[start : i + 1])
    return out

def main():
    mat_paths = download_and_extract_nasa()
    df = pd.concat([parse_nasa_battery(p) for p in mat_paths], ignore_index=True)
    batteries = sorted(df["battery_id"].unique().tolist())

    print("=== 1. ESTIMATOR COMPARISON (OUTER LOBO, RAW PREDICTIONS) ===")
    for name in ["Ridge(alpha=10)", "GradientBoosting", "GaussianProcess"]:
        oof_true, oof_pred = [], []
        per_bat = {}
        for test_b in batteries:
            tr = df[df["battery_id"] != test_b]
            te = df[df["battery_id"] == test_b]
            m = make_estimator(name)
            m.fit(tr[FEATURE_COLS].values, tr["soh"].values)
            p = np.clip(m.predict(te[FEATURE_COLS].values), 0.0, 105.0)
            oof_true.append(te["soh"].values)
            oof_pred.append(p)
            per_bat[test_b] = round(float(mean_absolute_error(te["soh"].values, p)), 2)
        y_t = np.concatenate(oof_true)
        y_p = np.concatenate(oof_pred)
        print(
            f"{name:20s} | MAE={mean_absolute_error(y_t, y_p):.2f} | "
            f"RMSE={root_mean_squared_error(y_t, y_p):.2f} | per_bat_MAE={per_bat}"
        )

    print("\n=== 2. NESTED LOBO: HETEROSCEDASTIC SIGMA + CAUSAL SMOOTHING (RIDGE) ===")
    all_rows = []
    for test_b in batteries:
        outer_tr = df[df["battery_id"] != test_b].copy()
        outer_te = df[df["battery_id"] == test_b].copy()
        inner_bats = sorted(outer_tr["battery_id"].unique().tolist())

        # Inner LOBO on the 3 training batteries to get OOF predictions & residuals
        inner_oof = []
        for val_b in inner_bats:
            in_tr = outer_tr[outer_tr["battery_id"] != val_b]
            in_va = outer_tr[outer_tr["battery_id"] == val_b].copy()
            m_in = make_estimator("Ridge(alpha=10)")
            m_in.fit(in_tr[FEATURE_COLS].values, in_tr["soh"].values)
            in_va["raw_pred"] = np.clip(m_in.predict(in_va[FEATURE_COLS].values), 0.0, 105.0)
            inner_oof.append(in_va)
        inner_oof_df = pd.concat(inner_oof, ignore_index=True)

        # Tune smoothing window W in {1, 3, 5, 7, 9} on inner OOF MAE
        best_w = 1
        best_w_mae = 1e9
        for w in [1, 3, 5, 7, 9]:
            smoothed_preds = []
            for vb in inner_bats:
                sub = inner_oof_df[inner_oof_df["battery_id"] == vb]
                smoothed_preds.append(causal_rolling_median(sub["raw_pred"].values, w))
            sm_all = np.concatenate(smoothed_preds)
            mae_w = mean_absolute_error(inner_oof_df["soh"].values, sm_all)
            if mae_w < best_w_mae:
                best_w_mae = mae_w
                best_w = w

        # Apply best_w to inner_oof to compute smoothed residuals for heteroscedastic sigma
        sm_inner = []
        for vb in inner_bats:
            sub = inner_oof_df[inner_oof_df["battery_id"] == vb].copy()
            sub["sm_pred"] = causal_rolling_median(sub["raw_pred"].values, best_w)
            sm_inner.append(sub)
        sm_inner_df = pd.concat(sm_inner, ignore_index=True)
        abs_res = np.abs(sm_inner_df["sm_pred"].values - sm_inner_df["soh"].values)

        # Fit monotone non-increasing-SoH heteroscedastic model on inner OOF |residuals|:
        # sigma(pred_soh) = max(inner_rmse, a + b * max(0, 80 - pred_soh)), with b >= 0
        # This guarantees uncertainty never collapses below baseline inner RMSE when extrapolating.
        inner_rmse = float(root_mean_squared_error(sm_inner_df["soh"].values, sm_inner_df["sm_pred"].values))
        deficit = np.maximum(0.0, 80.0 - sm_inner_df["sm_pred"].values)
        sigma_reg = LinearRegression()
        sigma_reg.fit(deficit.reshape(-1, 1), abs_res * 1.253314)
        slope = max(0.0, float(sigma_reg.coef_[0]))
        intercept = max(inner_rmse, float(sigma_reg.intercept_))

        # Fit outer model on all 3 training batteries
        m_out = make_estimator("Ridge(alpha=10)")
        m_out.fit(outer_tr[FEATURE_COLS].values, outer_tr["soh"].values)
        raw_test = np.clip(m_out.predict(outer_te[FEATURE_COLS].values), 0.0, 105.0)
        sm_test = causal_rolling_median(raw_test, best_w)
        deficit_te = np.maximum(0.0, 80.0 - sm_test)
        sigma_test = np.clip(intercept + slope * deficit_te, inner_rmse, 15.0)

        outer_te["raw_pred"] = raw_test
        outer_te["sm_pred"] = sm_test
        outer_te["sigma_het"] = sigma_test
        outer_te["tuned_w"] = best_w
        all_rows.append(outer_te)

    res_df = pd.concat(all_rows, ignore_index=True)
    res_df["abs_err_raw"] = np.abs(res_df["raw_pred"] - res_df["soh"])
    res_df["abs_err_sm"] = np.abs(res_df["sm_pred"] - res_df["soh"])

    print(f"Raw Ridge MAE:      {res_df['abs_err_raw'].mean():.2f} | RMSE: {root_mean_squared_error(res_df['soh'], res_df['raw_pred']):.2f}")
    print(f"Smoothed Ridge MAE: {res_df['abs_err_sm'].mean():.2f} | RMSE: {root_mean_squared_error(res_df['soh'], res_df['sm_pred']):.2f}")
    for b in batteries:
        sub = res_df[res_df["battery_id"] == b]
        cov80 = (sub["abs_err_sm"] <= 1.2816 * sub["sigma_het"]).mean() * 100
        cov90 = (sub["abs_err_sm"] <= 1.6449 * sub["sigma_het"]).mean() * 100
        print(
            f"  {b} (tuned W={int(sub['tuned_w'].iloc[0])}): "
            f"MAE raw={sub['abs_err_raw'].mean():.2f} -> sm={sub['abs_err_sm'].mean():.2f} | "
            f"mean_sigma={sub['sigma_het'].mean():.2f} | cov80={cov80:.1f}% | cov90={cov90:.1f}%"
        )
    cov80_all = (res_df["abs_err_sm"] <= 1.2816 * res_df["sigma_het"]).mean() * 100
    cov90_all = (res_df["abs_err_sm"] <= 1.6449 * res_df["sigma_het"]).mean() * 100
    print(f"Overall heteroscedastic coverage: 80%={cov80_all:.1f}%, 90%={cov90_all:.1f}%")

if __name__ == "__main__":
    main()
