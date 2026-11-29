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
    "ambient_temp_c",
    "mean_current_a",
    "discharge_duration_s",
    "mean_voltage",
    "min_voltage",
    "voltage_drop",
    "mean_temp_c",
    "max_temp_c",
    "temp_rise_c",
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
                "mean_temp_c": float(np.mean(t)),
                "max_temp_c": float(np.max(t)),
                "temp_rise_c": float(t[-1] - t[0]),
            }
        )

    df = pd.DataFrame(rows)
    initial_cap = df["capacity"].iloc[0]
    df["soh"] = 100.0 * df["capacity"] / initial_cap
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
