# CircularAI India — Public Dataset Validation Pipeline

This directory contains the reproducible Python validation pipeline for the CircularAI India battery health estimator and safety-gated decision engine.

## Datasets Cited

1. **NASA PCoE Li-ion Battery Aging Dataset** (Primary evaluated dataset)
   - B. Saha and K. Goebel (2007). *"Battery Data Set"*, NASA Prognostics Data Repository, NASA Ames Research Center, Moffett Field, CA.
   - Cells evaluated: `B0005`, `B0006`, `B0007`, `B0018` (18650 Li-ion cells cycled at room temperature, 2A CC-CV charge, 2A discharge to 2.7V/2.5V/2.2V).
2. **CALCE Battery Data** (Reference for future multi-chemistry extension)
   - Center for Advanced Life Cycle Engineering (CALCE), University of Maryland. *"Battery Data"*, https://calce.umd.edu/battery-data.
3. **Oxford Battery Degradation Dataset** (Reference for future extension)
   - C. Birkl (2017). *"Oxford Battery Degradation Dataset 1"*, University of Oxford ORA, https://ora.ox.ac.uk/objects/uuid:03ba4b01-cfed-46d3-9b1a-7d4a7bdf6fac.

## Methodology

1. **Per-Cycle SoH**: Computed from measured discharge capacity as `SoH = 100 * C_discharge / C_initial`.
2. **Leakage-Free Split**: Train/test split is performed strictly **by Battery ID** using Leave-One-Battery-Out cross-validation across the 4 NASA PCoE cells (`B0005`, `B0006`, `B0007`, `B0018`). No cycles from a test battery appear in the training set.
3. **Interpretable Estimators**: `Ridge` regression (with `StandardScaler`) predicts SoH and remaining cycles to the `80%`, `70%`, and `60%` thresholds using non-capacity discharge features (cycle index, discharge duration, voltage stats, temperature stats).
4. **Decision Engine Agreement**:
   - Ground-truth route is assigned from measured `SoH` and measured `maxTempC` using the same `THRESHOLDS` as `src/lib/decisionEngine.ts`.
   - Predicted route runs the same uncertainty-aware rules on the model's **estimated SoH** with uncertainty set to the held-out SoH RMSE.
   - Reports overall agreement rate, `TEST_REQUIRED` rate, and **dangerous error rate** (ground-truth `RECYCLE` routed to any reuse outcome).

## Running the Pipeline

```bash
python3 -m venv validation/.venv
source validation/.venv/bin/activate
pip install -r validation/requirements.txt
python validation/run.py
```

Outputs are written to `validation/results.json` and rendered at `/validation` in the web app.

## Limitations

- **Lab cells vs. Indian field packs**: NASA PCoE cells are 18650 lab cells (~2 Ah) cycled under controlled conditions, not multi-cell EV battery packs operating under Indian ambient temperatures and drive cycles.
- **Thresholds pending expert review**: The `80% / 70% / 60%` SoH bands and `48 °C` thermal cutoff are assumed values from published second-life guidance, pending domain expert review.
