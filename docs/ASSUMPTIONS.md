# Assumptions & Illustrative Placeholders

This document records every threshold, modelling assumption, and illustrative placeholder number used in CircularAI India. None of the illustrative placeholders below should be interpreted as measured pilot results or verified market prices.

## 1. Decision Engine Thresholds & Modelling Assumptions (`src/lib/decisionEngine.ts`)

| Parameter | Value | Status / Basis |
|---|---|---|
| `CONTINUE_EV` SoH minimum | `80%` | Assumed value from published second-life guidance; pending expert review |
| `REPAIR` SoH band | `70% - 80%` (with repairable fault) | Assumed value from published second-life guidance; pending expert review |
| `SECOND_LIFE` SoH minimum | `60%` (no safety flags) | Assumed value from published second-life guidance; pending expert review |
| Critical temperature (`maxTempC`) | `48 °C` | Assumed safety cutoff; pending expert review |
| Optional `tempRiseRateCPerMin` limit | `2.0 °C/min` | Placeholder safety limit; assumption, needs expert review |
| Optional `cellVoltageDeltaMv` limit | `150 mV` | Placeholder safety limit; assumption, needs expert review |
| Optional `internalResistanceGrowthPct` limit | `50%` | Placeholder safety limit; assumption, needs expert review |
| Default SoH uncertainty (`FULL_BMS`) | `±2` percentage points | Modelling assumption |
| Default SoH uncertainty (`SERVICE_CHECK`) | `±4` percentage points | Modelling assumption |
| Default SoH uncertainty (`BASIC`) | `±8` percentage points | Modelling assumption |
| Minimum certainty gate (`TEST_REQUIRED`) | `80%` (Normal CDF of margin / uncertainty) | Modelling assumption |

## 2. Illustrative UI Placeholders (Vision / Concept Pages)

All numbers below are **no source: placeholder** values retained strictly for illustrative UI previews on the Vision pages (`/energy`, `/marketplace`, `/logistics`, `/government`, `/command`, `/mission`, `/passport` smart-charging card):

| Page | Metric / Claim | Value Shown | Label / Status |
|---|---|---|---|
| `/energy` | Production timing energy/carbon savings | `11%`, `18%` | Illustrative estimate (no source: placeholder) |
| `/energy` | Fleet charging energy/carbon savings | `8%`, `14%` | Illustrative estimate (no source: placeholder) |
| `/energy` | Battery formation energy/carbon savings | `6%`, `12%` | Illustrative estimate (no source: placeholder) |
| `/energy` | Daily energy cost saved / carbon avoided / renewable usage / peak load shifted | `₹2.4L`, `847 kg`, `76%`, `1,240 kWh` | Illustrative estimate (no source: placeholder) |
| `/marketplace` | Buyer prices & compatibility scores | `₹27,200 - ₹31,250`, `90% - 98%`, `96.4%` | Illustrative estimate (no source: placeholder) |
| `/marketplace` | Distance & remaining life | `12 - 35 km`, `2.8 - 3.2 years` | Illustrative estimate (no source: placeholder) |
| `/logistics` | Active routes, pickups, distance, fuel saved | `23`, `147`, `2,340 km`, `487 L` | Illustrative estimate (no source: placeholder) |
| `/government` | National KPIs (managed, lithium, coverage, score) | `2.84M`, `847 tons`, `94.7%`, `87.2` | Illustrative estimate (no source: placeholder) |
| `/government` | 2034 Delhi retirement forecast | `142,000` batteries, `295 tonnes` Li, `₹182 Cr`, `2,700` jobs | Illustrative estimate (no source: placeholder) |
| `/command` | Simulated CO₂ saved & estimated value | `₹31,250`, `847 kg` | Illustrative estimate (no source: placeholder) |
| `/mission` | Hazmat facility distance & ETA | `8.3 km`, `22 minutes` | Illustrative estimate (no source: placeholder) |
| `/passport` | Smart charging life extension & lifetime savings | `+18%`, `₹28,000` | Illustrative estimate (no source: placeholder) |

## 3. Economics Model Placeholder Constants (`src/lib/economics.ts`)

All constants in `ECONOMICS_ASSUMPTIONS` are **placeholder assumptions** (not verified market prices):

| Constant | Value | Source / Needs Quote |
|---|---|---|
| `newPackPricePerKwhInr` | `₹12,000 / kWh` | Placeholder assumption — needs OEM pack quote |
| `packCapacityKwh` | `40 kWh` | Placeholder assumption — needs fleet pack spec |
| `secondLifePriceRatio` | `0.42` (42% of new/kWh × SoH) | Placeholder assumption — needs second-life buyer quote |
| `secondLifeRefurbCostInr` | `₹25,000` | Placeholder assumption — needs refurbisher quote |
| `repairCostInr` | `₹35,000` | Placeholder assumption — needs service-centre quote |
| `recyclingRecoveryPerKwhInr` | `₹2,200 / kWh` | Placeholder assumption — needs recycler recovery quote |
| `failureRiskCostInr` | `₹250,000` (`COST_CONFIG.C_UNSAFE × ₹25,000`) | Linked to `C_UNSAFE = 10` in `decisionEngine.ts`; needs insurance/safety quote |

