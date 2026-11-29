# Phase v4 Diagnosis — Audit of 4 °C Cells (`B0042–B0048`)

## 1. Is the Low SoH in `B0042–B0048` Real Degradation or a Temperature / Cutoff Effect?

Inspection of the raw `.mat` structs (`ambient_temperature`, `Current_measured`, `Voltage_measured`, and `Capacity`) reveals **two distinct phenomena** across `B0042–B0048`:

### A. `B0042`, `B0043`, `B0044` — Mixed-Temperature Regime + Immediate-Cutoff Artifact (Cycles 41–86)
- **Cycles 1–40 (`ambient = 22.0 °C`)**: Normal room-temperature aging from `1.729 / 1.714 / 1.687 Ah` down to `1.566 / 1.469 / 1.415 Ah`.
- **Cycles 41–86 (`ambient = 4.0 °C`, 4A load)**: Instantaneous collapse in 1 cycle from `1.42–1.57 Ah` to **`0.057–0.071 Ah`** (`3.3%–3.6%` of cycle-1 capacity), with end-of-discharge voltage `4.14–4.15 V` on `B0043`/`B0044` (the cell hit the voltage cutoff almost immediately due to high internal resistance at 4 °C under 4A).
- **Cycles 87–111 (`ambient = 4.0 °C`, 1A load)**: Capacity **recovers immediately to `1.438 / 1.525 / 1.478 Ah`** and degrades smoothly to `1.337 / 1.277 / 1.249 Ah` (`73%–77%` of early-life capacity).
- **Conclusion**: The `3.3%–3.6%` SoH values in cycles 41–86 of `B0042–B0044` are **NOT** real irreversible electrochemical degradation; they are reversible immediate-cutoff artifacts under 4A @ 4 °C. In `v4`, we retain all 3 cells (`B0042–B0044`) and filter out only the 46 immediate-cutoff glitch cycles (`capacity < 0.2 Ah`) per cell.

### B. `B0046`, `B0047`, `B0048` (and `B0045`) — Genuine 4 °C Aging with Reversible Cold-Temp Offset
- **`B0046`, `B0047`, `B0048` (`ambient = 4.0 °C`, ~1A load)**:
  - Cycle 1 measures `1.728 / 1.674 / 1.658 Ah`, then Cycle 2 drops ~10% to `1.516 / 1.524 / 1.508 Ah` (reversible cold-temperature capacity depression), followed by smooth degradation to `1.154 / 1.157 / 1.223 Ah` (`76%–81%` of their own Cycle-2 4 °C capacity, or `65%–74%` of Cycle-1 capacity).
- **`B0045` (`ambient = 4.0 °C`, `mean |I| = 0.62 A`)**: Starts already depressed at `1.082 Ah` in Cycle 1 and degrades smoothly to `0.607 Ah` (`56.1%` of Cycle-1 4 °C capacity); remains excluded due to anomalous low initial capacity (`1.082 Ah` vs `~1.7 Ah` nominal).

## 2. Impact on v3 Pooled Results

In `v3`, pooling `B0042–B0044`'s `0.057 Ah` artifact cycles (`3.3%` SoH) with `24 °C` and `43 °C` cells forced the linear Ridge model to predict extreme negative/inflated errors (`MAE = 10.74` pts, `RMSE = 19.14` pts, `79.28%` `TEST_REQUIRED` deferral).
