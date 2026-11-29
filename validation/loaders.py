"""
Separate dataset/regime loaders outputting a common schema:
  dataset_id, chemistry, cell_id, cycle, capacity, soh,
  discharge_duration_s, mean_voltage, min_voltage, voltage_drop,
  mean_temp_c, max_temp_c, temp_rise_c
"""

import math
from pathlib import Path
import numpy as np
import pandas as pd
from scipy.io import loadmat

COMMON_COLUMNS = [
    "dataset_id",
    "chemistry",
    "cell_id",
    "cycle",
    "capacity",
    "soh",
    "soh_temp_norm",
    "ambient_temp_c",
    "mean_current_a",
    "discharge_duration_s",
    "mean_voltage",
    "min_voltage",
    "voltage_drop",
    "v_std",
    "mean_temp_c",
    "max_temp_c",
    "temp_rise_c",
    "charge_duration_s",
    "re_ohm",
    "rct_ohm",
]

NASA_GROUPS = {
    "NASA_FY08Q4_24C": {
        "cells": ["B0005", "B0006", "B0007", "B0018"],
        "chemistry": "LiCoO2/NCA-class (18650, 24C)",
    },
    "NASA_25_28_24C_SquareWave": {
        "cells": ["B0025", "B0026", "B0027", "B0028"],
        "chemistry": "LiCoO2/NCA-class (18650, 24C 4A sq)",
    },
    "NASA_29_32_43C": {
        "cells": ["B0029", "B0030", "B0031", "B0032"],
        "chemistry": "LiCoO2/NCA-class (18650, 43C)",
    },
    "NASA_42_48_4C": {
        "cells": ["B0042", "B0043", "B0044", "B0046", "B0047", "B0048"],
        "chemistry": "LiCoO2/NCA-class (18650, 4C)",
    },
}


def _parse_nasa_mat(mat_path: Path, dataset_id: str, chemistry: str) -> pd.DataFrame:
    cell_id = mat_path.stem
    mat = loadmat(str(mat_path), simplify_cells=True)
    cycles = mat[cell_id]["cycle"]

    rows = []
    discharge_idx = 0
    last_charge_dur = np.nan
    last_re = np.nan
    last_rct = np.nan

    for c in cycles:
        ctype = str(c.get("type", "")).lower()
        data = c.get("data", {})

        if ctype == "charge":
            t_chg = data.get("Time")
            if t_chg is not None:
                t_arr = np.asarray(t_chg, dtype=float).ravel()
                if t_arr.size >= 2:
                    last_charge_dur = float(t_arr[-1] - t_arr[0])
            continue

        if ctype == "impedance":
            re_val = data.get("Re")
            rct_val = data.get("Rct")
            try:
                re_f = float(np.real(np.asarray(re_val).item()))
                rct_f = float(np.real(np.asarray(rct_val).item()))
                if not math.isnan(re_f) and re_f > 0 and re_f < 5.0:
                    last_re = re_f
                if not math.isnan(rct_f) and rct_f > 0 and rct_f < 5.0:
                    last_rct = rct_f
            except Exception:
                pass
            continue

        if ctype != "discharge":
            continue

        cap = data.get("Capacity")
        if cap is None or (isinstance(cap, np.ndarray) and cap.size == 0):
            continue
        cap_val = float(np.asarray(cap).item())
        if math.isnan(cap_val) or cap_val <= 0:
            continue

        v = np.asarray(data["Voltage_measured"], dtype=float).ravel()
        t = np.asarray(data["Temperature_measured"], dtype=float).ravel()
        curr = np.asarray(data["Current_measured"], dtype=float).ravel()
        time_arr = np.asarray(data["Time"], dtype=float).ravel()
        amb_t = float(c.get("ambient_temperature", np.mean(t)))

        discharge_idx += 1
        rows.append(
            {
                "dataset_id": dataset_id,
                "chemistry": chemistry,
                "cell_id": cell_id,
                "cycle": discharge_idx,
                "capacity": cap_val,
                "ambient_temp_c": amb_t,
                "mean_current_a": float(np.mean(np.abs(curr))),
                "discharge_duration_s": float(time_arr[-1] - time_arr[0]),
                "mean_voltage": float(np.mean(v)),
                "min_voltage": float(np.min(v)),
                "voltage_drop": float(v[0] - v[-1]),
                "v_std": float(np.std(v)),
                "mean_temp_c": float(np.mean(t)),
                "max_temp_c": float(np.max(t)),
                "temp_rise_c": float(t[-1] - t[0]),
                "charge_duration_s": last_charge_dur,
                "re_ohm": last_re,
                "rct_ohm": last_rct,
            }
        )

    df = pd.DataFrame(rows)
    for col in ("charge_duration_s", "re_ohm", "rct_ohm"):
        df[col] = df[col].bfill().ffill().fillna(0.0)

    initial_cap = df["capacity"].iloc[0]
    df["soh"] = 100.0 * df["capacity"] / initial_cap

    # Per-cell SoH normalized against early-life capacity at each cell's own temperature
    df["amb_bin"] = df["ambient_temp_c"].round(0)
    valid_for_norm = df[df["capacity"] >= 0.2]
    temp_baselines = (
        valid_for_norm.groupby("amb_bin")["capacity"]
        .apply(lambda s: float(np.median(s.iloc[: min(3, len(s))])))
        .to_dict()
    )
    df["soh_temp_norm"] = [
        100.0 * cap / temp_baselines.get(ab, initial_cap)
        for cap, ab in zip(df["capacity"], df["amb_bin"])
    ]
    return df[COMMON_COLUMNS]


def load_nasa_group(extracted_dir: Path, dataset_id: str) -> tuple[pd.DataFrame, list[Path]]:
    spec = NASA_GROUPS[dataset_id]
    frames = []
    paths = []
    for cell_id in spec["cells"]:
        p = extracted_dir / f"{cell_id}.mat"
        if not p.exists():
            raise FileNotFoundError(f"Missing NASA cell file: {p}")
        paths.append(p)
        frames.append(_parse_nasa_mat(p, dataset_id, spec["chemistry"]))
    return pd.concat(frames, ignore_index=True), paths


def load_all_datasets(extracted_dir: Path) -> tuple[dict[str, pd.DataFrame], list[Path]]:
    by_dataset: dict[str, pd.DataFrame] = {}
    all_paths: list[Path] = []
    for ds_id in NASA_GROUPS:
        df_ds, paths = load_nasa_group(extracted_dir, ds_id)
        by_dataset[ds_id] = df_ds
        all_paths.extend(paths)
    return by_dataset, all_paths
