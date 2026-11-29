# Threshold & Cost Parameter Review

All thresholds and asymmetric cost parameters below are **modelling assumptions** and must be reviewed by qualified battery engineering, safety, and recycling domain experts before any field or pilot deployment.

## 1. Decision Engine Parameters (`src/lib/decisionEngine.ts`)

| Parameter | Value | Basis / Source | Status |
|---|---|---|---|
| `continueEvMinSoh` | `80%` | Published second-life EV retirement guidance (e.g. RMI India / IEC 63330 context) | pending expert review |
| `repairMinSoh` | `70%` | Assumed serviceable band lower bound | pending expert review |
| `secondLifeMinSoh` | `60%` | Assumed minimum SoH for stationary second-life reuse | pending expert review |
| `criticalTempC` | `48 °C` | Assumed thermal safety cutoff for Li-ion pack triage | pending expert review |
| `maxTempRiseRateCPerMin` | `2.0 °C/min` | Placeholder thermal runaway precursor limit | pending expert review |
| `maxCellVoltageDeltaMv` | `150 mV` | Placeholder cell imbalance safety limit | pending expert review |
| `maxInternalResistanceGrowthPct` | `50%` | Placeholder impedance growth safety limit | pending expert review |
| `defaultUncertaintyByTier.FULL_BMS` | `±2` pts | Modelling assumption for full BMS telemetry | pending expert review |
| `defaultUncertaintyByTier.SERVICE_CHECK` | `±4` pts | Modelling assumption for workshop diagnostic check | pending expert review |
| `defaultUncertaintyByTier.BASIC` | `±8` pts | Modelling assumption for basic/unverified telemetry | pending expert review |
| `COST_CONFIG.C_UNSAFE` | `10` | Asymmetric penalty per level for unsafe over-routing (linked to `failureRiskCostInr`) | pending expert review |
| `COST_CONFIG.C_WASTE` | `1` | Baseline penalty per level for wasteful under-routing | pending expert review |
| `COST_CONFIG.C_TEST` | `0.5` | Normalized cost of physical capacity test (`TEST_REQUIRED`) | pending expert review |

## 2. Review Checklist

- [ ] Verify chemistry-specific SoH band boundaries for LFP vs. NMC packs in Indian ambient temperatures.
- [ ] Validate `criticalTempC`, `maxTempRiseRateCPerMin`, `maxCellVoltageDeltaMv`, and `maxInternalResistanceGrowthPct` against OEM BMS fault limits.
- [ ] Calibrate `C_UNSAFE / C_WASTE` and `C_TEST` against actual Indian testing, logistics, and liability costs.
- [ ] Confirm `TEST_REQUIRED` physical test protocol (C-rate, ambient temperature, rest period).

## 3. Expert Sign-Off Log

| Reviewer | Affiliation | Date | Comments |
|---|---|---|---|
| | | | |
| | | | |
