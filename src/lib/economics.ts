/**
 * CircularAI India - Battery Lifecycle Economics Model (Illustrative Assumptions)
 *
 * Computes expected rupee (INR) value per lifecycle route using explicit
 * placeholder constants. None of these constants are claimed to be verified
 * market prices; all are documented in docs/ASSUMPTIONS.md.
 */

import { type BatteryDecisionInput, COST_CONFIG, decisionEngine } from './decisionEngine'

export interface EconomicsAssumptions {
  /** Placeholder new EV pack price (INR / kWh) */
  newPackPricePerKwhInr: number
  /** Assumed pack nominal energy capacity (kWh) */
  packCapacityKwh: number
  /** Second-life resale factor relative to new pack price per kWh (placeholder) */
  secondLifePriceRatio: number
  /** Refurbishment / BMS re-pack cost for second-life deployment (INR, placeholder) */
  secondLifeRefurbCostInr: number
  /** Module / BMS repair cost (INR, placeholder) */
  repairCostInr: number
  /** Material recovery value from recycling (INR / kWh, placeholder) */
  recyclingRecoveryPerKwhInr: number
  /** Expected failure / thermal incident liability cost if unsafe pack is reused (INR, placeholder) */
  failureRiskCostInr: number
}

/**
 * Placeholder assumption constants — NOT verified market prices.
 * Documented in docs/ASSUMPTIONS.md.
 * Note: failureRiskCostInr is linked to COST_CONFIG.C_UNSAFE (10x the ₹25,000 baseline unit)
 * so the economics failure penalty and decision-engine risk ratio stay consistent.
 */
export const ECONOMICS_ASSUMPTIONS: EconomicsAssumptions = {
  newPackPricePerKwhInr: 12000, // placeholder assumption — needs OEM quote
  packCapacityKwh: 40, // placeholder assumption — needs fleet spec
  secondLifePriceRatio: 0.42, // placeholder assumption — needs buyer quote
  secondLifeRefurbCostInr: 25000, // placeholder assumption — needs refurbisher quote
  repairCostInr: 35000, // placeholder assumption — needs service-centre quote
  recyclingRecoveryPerKwhInr: 2200, // placeholder assumption — needs recycler quote
  failureRiskCostInr: COST_CONFIG.C_UNSAFE * 25000, // linked to C_UNSAFE=10 (₹250,000)
}

export type EconomicRoute = 'CONTINUE_EV' | 'REPAIR' | 'SECOND_LIFE' | 'RECYCLE'

export interface RouteValuation {
  route: EconomicRoute
  expectedValueInr: number
  breakdown: string
}

export interface EconomicsOutput {
  valuations: RouteValuation[]
  economicBestRoute: EconomicRoute
  /** Break-even newPackPricePerKwhInr below which SECOND_LIFE stops beating RECYCLE */
  breakEvenNewPackPricePerKwhInr: number | null
  safetyOverrideActive: boolean
  /** Final recommended route (safety always wins when safety gate triggers) */
  finalRecommendedRoute: string
  differsFromTechnical: boolean
  explanation: string
}

export function evaluateEconomics(
  input: BatteryDecisionInput,
  overrides: Partial<EconomicsAssumptions> = {}
): EconomicsOutput {
  const cfg: EconomicsAssumptions = { ...ECONOMICS_ASSUMPTIONS, ...overrides }
  const tech = decisionEngine(input)
  const safetyOverrideActive = Boolean(tech.triggeredSafetySignal)

  const sohFrac = Math.max(0, Math.min(1, input.soh / 100))
  const usableKwh = cfg.packCapacityKwh * sohFrac

  // Failure penalty applies to reuse routes when safety flag or below-60% SoH exists
  const reuseRiskPenalty =
    safetyOverrideActive || input.soh < 60 ? cfg.failureRiskCostInr : 0

  const continueEvVal = Math.round(
    usableKwh * cfg.newPackPricePerKwhInr * 0.65 - reuseRiskPenalty
  )
  const repairVal = Math.round(
    usableKwh * cfg.newPackPricePerKwhInr * 0.6 - cfg.repairCostInr - reuseRiskPenalty
  )
  const secondLifeVal = Math.round(
    usableKwh * cfg.newPackPricePerKwhInr * cfg.secondLifePriceRatio -
      cfg.secondLifeRefurbCostInr -
      reuseRiskPenalty
  )
  const recycleVal = Math.round(cfg.packCapacityKwh * cfg.recyclingRecoveryPerKwhInr)

  const valuations: RouteValuation[] = [
    {
      route: 'CONTINUE_EV',
      expectedValueInr: continueEvVal,
      breakdown: `${usableKwh.toFixed(1)} usable kWh × 65% of ₹${cfg.newPackPricePerKwhInr.toLocaleString()}/kWh${reuseRiskPenalty ? ' − failure risk penalty' : ''}`,
    },
    {
      route: 'REPAIR',
      expectedValueInr: repairVal,
      breakdown: `${usableKwh.toFixed(1)} usable kWh × 60% of ₹${cfg.newPackPricePerKwhInr.toLocaleString()}/kWh − ₹${cfg.repairCostInr.toLocaleString()} repair${reuseRiskPenalty ? ' − failure risk penalty' : ''}`,
    },
    {
      route: 'SECOND_LIFE',
      expectedValueInr: secondLifeVal,
      breakdown: `${usableKwh.toFixed(1)} usable kWh × ${(cfg.secondLifePriceRatio * 100).toFixed(0)}% of ₹${cfg.newPackPricePerKwhInr.toLocaleString()}/kWh − ₹${cfg.secondLifeRefurbCostInr.toLocaleString()} refurb${reuseRiskPenalty ? ' − failure risk penalty' : ''}`,
    },
    {
      route: 'RECYCLE',
      expectedValueInr: recycleVal,
      breakdown: `${cfg.packCapacityKwh} kWh × ₹${cfg.recyclingRecoveryPerKwhInr.toLocaleString()}/kWh material recovery`,
    },
  ]

  const sorted = [...valuations].sort((a, b) => b.expectedValueInr - a.expectedValueInr)
  const economicBestRoute = sorted[0].route

  // Break-even newPackPricePerKwhInr where SECOND_LIFE == RECYCLE (assuming no safety penalty):
  // usableKwh * P * secondLifePriceRatio - secondLifeRefurbCostInr = recycleVal
  const denom = usableKwh * cfg.secondLifePriceRatio
  const breakEvenNewPackPricePerKwhInr =
    denom > 0
      ? Math.round((recycleVal + cfg.secondLifeRefurbCostInr) / denom)
      : null

  const finalRecommendedRoute = safetyOverrideActive
    ? 'RECYCLE'
    : tech.decision

  const differsFromTechnical = economicBestRoute !== tech.decision

  let explanation = 'Economic and technical/safety routes align.'
  if (safetyOverrideActive) {
    explanation = `Safety override (${tech.triggeredSafetySignal}) mandates RECYCLE regardless of economic upside.`
  } else if (tech.decision === 'TEST_REQUIRED') {
    explanation = `Technical engine gated to TEST_REQUIRED (certainty ${tech.certainty}% < 80%); physical test required before acting on economic route (${economicBestRoute}).`
  } else if (differsFromTechnical) {
    explanation = `Pure economics favors ${economicBestRoute} (₹${sorted[0].expectedValueInr.toLocaleString()}), but technical rules route to ${tech.decision} based on SoH (${input.soh}%) and fault/threshold constraints.`
  }

  return {
    valuations,
    economicBestRoute,
    breakEvenNewPackPricePerKwhInr,
    safetyOverrideActive,
    finalRecommendedRoute,
    differsFromTechnical,
    explanation,
  }
}
