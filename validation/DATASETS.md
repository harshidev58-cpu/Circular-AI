# Validated Datasets Inventory (`validation/data/`)

All datasets currently present in `validation/data/` come from the **NASA PCoE Li-ion Battery Aging Dataset** (`NASA_Battery_Data_Set.zip`, `209,708,670` bytes).

## 1. Archive & Sub-Dataset Inventory

| Archive File (`validation/data/5. Battery Data Set/`) | Size (bytes) | Cells | Ambient Temp / Profile | Status in `run_v3.py` |
|---|---:|---:|---|---|
| `1. BatteryAgingARC-FY08Q4.zip` | 56,517,371 | 4 (`B0005–B0007, B0018`) | 24 °C, 2A CC discharge | **Included** (`NASA_FY08Q4_24C`, 636 cycles) |
| `2. BatteryAgingARC_25_26_27_28_P1.zip` | 11,123,439 | 4 (`B0025–B0028`) | 24 °C, 4A 0.05 Hz square-wave | **Included** (`NASA_25_28_24C_SquareWave`, 112 cycles) |
| `3. BatteryAgingARC_25-44.zip` | 93,662,572 | 16 (`B0025–B0044`) | 24 °C / 43 °C / 4 °C | **Partial**: `B0029–B0032` (43 °C, 160 cycles) and `B0042–B0044` (4 °C, 333 cycles) included; `B0033–B0041` excluded (`cap0 < 1.2 Ah` anomalous initial runs) |
| `4. BatteryAgingARC_45_46_47_48.zip` | 14,715,108 | 4 (`B0045–B0048`) | 4 °C, 1A CC discharge | **Partial**: `B0046–B0048` (207 cycles) included; `B0045` excluded (`cap0 = 1.082 Ah`) |
| `5. BatteryAgingARC_49_50_51_52.zip` | 8,717,235 | 4 (`B0049–B0052`) | 4 °C, 2A CC discharge | **Excluded**: control software crashed (`4–24` cycles, `cap0 < 0.9 Ah`, noted in `README_49_50_51_52.txt`) |
| `6. BatteryAgingARC_53_54_55_56.zip` | 24,923,477 | 4 (`B0053–B0056`) | 4 °C, 2A CC discharge | **Excluded**: `cap0` / `cap_max <= 1.34 Ah` anomalous low-capacity cycles noted in `README_53_54_55_56.txt` |

**Total present on disk**: 34 `.mat` cell files (`B0005`–`B0056`).  
**Total clean cells evaluated in v3**: **18 cells** (`1,448` discharge cycles) across 4 operating regimes.

## 2. Citation, License & Format

- **Dataset**: NASA Prognostics Center of Excellence (PCoE) Li-ion Battery Aging Dataset
- **Citation**: B. Saha and K. Goebel (2007). *"Battery Data Set"*, NASA Ames Prognostics Data Repository, NASA Ames Research Center, Moffett Field, CA.
- **License / Terms**: Publicly released U.S. Government / NASA Open Data for research and prognostics benchmarking.
- **Format**: MATLAB `.mat` struct (`<cell_id>.cycle[]` with `type` in `{'charge', 'discharge', 'impedance'}`), parsed via `scipy.io.loadmat(..., simplify_cells=True)`.
- **Chemistry**: 18650 Li-ion cells (~2.0 Ah rated, LiCoO₂ / NCA-class). **Note**: No LFP cells are present in `validation/data/`; LFP validation remains pending.

## 3. Attempted External Datasets (Not Present)

- **Oxford Battery Degradation Dataset 1** (Birkl 2017, ORA `uuid:03ba4b01-cfed-46d3-9b1a-7d4a7bdf6fac`): Direct automated fetch returned `HTTP 404` (dynamic file UUIDs behind landing page).
- **CALCE CS2**: Direct zip fetch (`calce.umd.edu/sites/default/files/CS2_33.zip`) returned `HTTP 404`.
- **Severson et al. (2019) MIT-Stanford LFP** (`data.matr.io`): `3.02 GB` archive; not downloaded to keep repo/CI lightweight.
