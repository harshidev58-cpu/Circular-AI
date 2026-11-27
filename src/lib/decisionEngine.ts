/**
 * CircularAI India - Uncertainty-Aware Battery Lifecycle Decision Engine
 *
 * Pure, deterministic, safety-first rules engine for battery lifecycle triage.
 * Routes a battery pack to one of:
 * - CONTINUE_EV: Remain in automotive service
 * - REPAIR: Service module/BMS faults to restore health
 * - SECOND_LIFE: Repurpose for stationary energy storage
 * - RECYCLE: Decommission for material recovery
 * - TEST_REQUIRED: Physical capacity test needed because SoH uncertainty straddles a threshold
 */

export type LifecycleDecision =
  | 'CONTINUE_EV'
  | 'REPAIR'
  | 'SECOND_LIFE'
  | 'RECYCLE'
  | 'TEST_REQUIRED'

export type DataTier = 'FULL_BMS' | 'SERVICE_CHECK' | 'BASIC'

export type BatteryChemistryKey = 'LFP' | 'NMC' | 'DEFAULT'

export interface ThresholdConfig {
  /** Minimum SoH (%) for CONTINUE_EV */
  continueEvMinSoh: number
  /** Minimum SoH (%) for REPAIR (with serviceable fault) */
  repairMinSoh: number
  /** Minimum SoH (%) for SECOND_LIFE */
  secondLifeMinSoh: number
  /** Critical maximum temperature (°C) triggering mandatory RECYCLE */
  criticalTempC: number
  /** Maximum temperature rise rate (°C/min) — assumption, needs expert review */
  maxTempRiseRateCPerMin: number
  /** Maximum cell voltage imbalance (mV) — assumption, needs expert review */
  maxCellVoltageDeltaMv: number
  /** Maximum internal resistance growth (%) — assumption, needs expert review */
  maxInternalResistanceGrowthPct: number
  /** Minimum certainty (%) required to avoid TEST_REQUIRED */
  minCertaintyPct: number
}

/**
 * Assumed values from published second-life guidance; pending expert review.
 * Optional per-chemistry overrides (LFP vs NMC) default to the same values
 * until validated against chemistry-specific field aging data.
 */
export const THRESHOLDS: Record<BatteryChemistryKey, ThresholdConfig> & {
  defaultUncertaintyByTier: Record<DataTier, number>
  minCertaintyPct: number
} = {
  DEFAULT: {
    continueEvMinSoh: 80,
    repairMinSoh: 70,
    secondLifeMinSoh: 60,
    criticalTempC: 48,
    maxTempRiseRateCPerMin: 2.0, // assumption, needs expert review
    maxCellVoltageDeltaMv: 150, // assumption, needs expert review
    maxInternalResistanceGrowthPct: 50, // assumption, needs expert review
    minCertaintyPct: 80,
  },
  LFP: {
    continueEvMinSoh: 80,
    repairMinSoh: 70,
    secondLifeMinSoh: 60,
    criticalTempC: 48,
    maxTempRiseRateCPerMin: 2.0, // assumption, needs expert review
    maxCellVoltageDeltaMv: 150, // assumption, needs expert review
    maxInternalResistanceGrowthPct: 50, // assumption, needs expert review
    minCertaintyPct: 80,
  },
  NMC: {
    continueEvMinSoh: 80,
    repairMinSoh: 70,
    secondLifeMinSoh: 60,
    criticalTempC: 48,
    maxTempRiseRateCPerMin: 2.0, // assumption, needs expert review
    maxCellVoltageDeltaMv: 150, // assumption, needs expert review
    maxInternalResistanceGrowthPct: 50, // assumption, needs expert review
    minCertaintyPct: 80,
  },
  // Modelling assumptions for SoH estimation uncertainty (± percentage points) by data tier
  defaultUncertaintyByTier: {
    FULL_BMS: 2,
    SERVICE_CHECK: 4,
    BASIC: 8,
  },
  minCertaintyPct: 80,
}

export interface BatteryDecisionInput {
  soh: number // State of Health (0-100)
  cycles: number
  ageMonths: number
  maxTempC: number
  voltageAnomaly: boolean
  chemistry: string
  repairableFault?: boolean | string
  safetyFlag?: boolean
  /** Telemetry quality tier; defaults to 'FULL_BMS' */
  dataTier?: DataTier
  /** Optional explicit SoH uncertainty (± percentage points); overrides tier default */
  sohUncertaintyPts?: number
  /** Optional thermal rise rate (°C/min) */
  tempRiseRateCPerMin?: number
  /** Optional cell voltage delta (mV) */
  cellVoltageDeltaMv?: number
  /** Optional internal resistance growth (%) */
  internalResistanceGrowthPct?: number
}

export interface DecisionOutput {
  decision: LifecycleDecision
  /** Provisional route before certainty gating (only differs when decision === 'TEST_REQUIRED') */
  provisionalDecision?: Exclude<LifecycleDecision, 'TEST_REQUIRED'>
  /** Computed certainty (0-100) using standard normal CDF(margin / uncertainty) */
  certainty: number
  /** SoH uncertainty used (± percentage points) */
  sohUncertaintyPts: number
  /** [lower, upper] SoH confidence interval */
  sohInterval: [number, number]
  /** Nearest SoH threshold (60, 70, or 80) used in margin calculation */
  nearestThreshold: number
  dataTier: DataTier
  /** Name of the safety signal that triggered RECYCLE, if any */
  triggeredSafetySignal?: string
  reasons: string[]
  /** Point estimate of Remaining Useful Life in months (demo estimate) */
  estimatedRulMonths: number
  /** [min, max] RUL range in months based on SoH uncertainty (demo estimate) */
  rulRangeMonths: [number, number]
}

function getThresholdsForChemistry(chemistry: string): ThresholdConfig {
  const upper = chemistry.toUpperCase()
  if (upper.includes('LFP')) return THRESHOLDS.LFP
  if (upper.includes('NMC')) return THRESHOLDS.NMC
  return THRESHOLDS.DEFAULT
}

/**
 * Standard normal cumulative distribution function Φ(z).
 * Uses Abramowitz & Stegun (7.1.26) approximation for erf(z / sqrt(2)).
 */
export function standardNormalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1
  const x = Math.abs(z) / Math.SQRT2
  const a1 = 0.254829592
  const a2 = -0.284496736
  const a3 = 1.421413741
  const a4 = -1.453152027
  const a5 = 1.061405429
  const p = 0.3275911
  const t = 1 / (1 + p * x)
  const y = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x))
  return 0.5 * (1 + sign * y)
}

function computeRulMonths(
  soh: number,
  floorSoh: number,
  ageMonths: number,
  uncertaintyPts: number
): { point: number; range: [number, number] } {
  const safeAge = ageMonths > 0 ? ageMonths : 12
  const rawRate = (100 - soh) / safeAge
  // Guard against 0 or negative degradation rate when soh >= 100
  const monthlyDegradationRate = rawRate > 0.05 ? rawRate : 0.25

  const clampRul = (s: number) => {
    const raw = (s - floorSoh) / monthlyDegradationRate
    return Math.min(120, Math.max(0, Math.round(raw)))
  }

  const point = clampRul(soh)
  const low = clampRul(Math.max(0, soh - uncertaintyPts))
  const high = clampRul(Math.min(100, soh + uncertaintyPts))
  return { point, range: [Math.min(low, high), Math.max(low, high)] }
}

/**
 * Pure, safety-first, uncertainty-aware battery lifecycle decision engine.
 *
 * Certainty formula:
 *   margin = min(|soh - 60|, |soh - 70|, |soh - 80|)
 *   certainty = round(standardNormalCdf(margin / uncertainty) * 100)
 *
 * Evaluation order:
 * 1. Safety gate (NEVER overridable): maxTempC >= criticalTempC, safetyFlag,
 *    or any optional safety signal exceeding its configured limit -> RECYCLE.
 * 2. Provisional SoH & fault routing:
 *    - SoH >= 80 -> CONTINUE_EV
 *    - 70 <= SoH <= 80 with repairableFault or voltageAnomaly -> REPAIR
 *    - 60 <= SoH <= 80 -> SECOND_LIFE
 *    - SoH < 60 -> RECYCLE
 * 3. Certainty gate: if certainty < minCertaintyPct (default 80) -> TEST_REQUIRED.
 */
export function decisionEngine(input: BatteryDecisionInput): DecisionOutput {
  const {
    soh,
    cycles,
    ageMonths,
    maxTempC,
    voltageAnomaly,
    chemistry,
    repairableFault,
    safetyFlag,
    dataTier = 'FULL_BMS',
    sohUncertaintyPts: explicitUncertainty,
    tempRiseRateCPerMin,
    cellVoltageDeltaMv,
    internalResistanceGrowthPct,
  } = input

  const cfg = getThresholdsForChemistry(chemistry)
  const uncertainty =
    explicitUncertainty !== undefined && explicitUncertainty > 0
      ? explicitUncertainty
      : THRESHOLDS.defaultUncertaintyByTier[dataTier]

  const sohLow = Math.max(0, Number((soh - uncertainty).toFixed(1)))
  const sohHigh = Math.min(100, Number((soh + uncertainty).toFixed(1)))
  const sohInterval: [number, number] = [sohLow, sohHigh]

  const thresholdCandidates = [
    cfg.secondLifeMinSoh,
    cfg.repairMinSoh,
    cfg.continueEvMinSoh,
  ]
  let nearestThreshold = thresholdCandidates[0]
  let margin = Math.abs(soh - nearestThreshold)
  for (const t of thresholdCandidates) {
    const d = Math.abs(soh - t)
    if (d < margin) {
      margin = d
      nearestThreshold = t
    }
  }

  // Rule 1: SAFETY GATE (always evaluated first, never overridable)
  const safetyTriggers: { signal: string; reason: string }[] = []

  if (maxTempC >= cfg.criticalTempC) {
    safetyTriggers.push({
      signal: 'maxTempC',
      reason: `Maximum recorded temperature of ${maxTempC}°C meets or exceeds the critical thermal safety threshold of ${cfg.criticalTempC}°C.`,
    })
  }
  if (safetyFlag) {
    safetyTriggers.push({
      signal: 'safetyFlag',
      reason: 'Explicit safety flag present in battery diagnostic inputs.',
    })
  }
  if (
    tempRiseRateCPerMin !== undefined &&
    tempRiseRateCPerMin >= cfg.maxTempRiseRateCPerMin
  ) {
    safetyTriggers.push({
      signal: 'tempRiseRateCPerMin',
      reason: `Temperature rise rate of ${tempRiseRateCPerMin}°C/min exceeds the ${cfg.maxTempRiseRateCPerMin}°C/min safety limit (assumption, needs expert review).`,
    })
  }
  if (
    cellVoltageDeltaMv !== undefined &&
    cellVoltageDeltaMv >= cfg.maxCellVoltageDeltaMv
  ) {
    safetyTriggers.push({
      signal: 'cellVoltageDeltaMv',
      reason: `Cell voltage imbalance of ${cellVoltageDeltaMv} mV exceeds the ${cfg.maxCellVoltageDeltaMv} mV safety limit (assumption, needs expert review).`,
    })
  }
  if (
    internalResistanceGrowthPct !== undefined &&
    internalResistanceGrowthPct >= cfg.maxInternalResistanceGrowthPct
  ) {
    safetyTriggers.push({
      signal: 'internalResistanceGrowthPct',
      reason: `Internal resistance growth of ${internalResistanceGrowthPct}% exceeds the ${cfg.maxInternalResistanceGrowthPct}% safety limit (assumption, needs expert review).`,
    })
  }

  if (safetyTriggers.length > 0) {
    const reasons = safetyTriggers.map((s) => s.reason)
    if (voltageAnomaly) {
      reasons.push('Voltage anomaly is flagged as true in telemetry data.')
    }
    reasons.push('Rule enforced: Safety gate triggered -> mandatory RECYCLE (never reuse).')
    reasons.push(`Battery pack chemistry is ${chemistry}; immediate recycling mandated.`)

    return {
      decision: 'RECYCLE',
      certainty: 100,
      sohUncertaintyPts: uncertainty,
      sohInterval,
      nearestThreshold,
      dataTier,
      triggeredSafetySignal: safetyTriggers.map((s) => s.signal).join(', '),
      reasons,
      estimatedRulMonths: 0,
      rulRangeMonths: [0, 0],
    }
  }

  // Compute certainty from SoH margin and uncertainty: Φ(margin / uncertainty) * 100
  const z = margin / uncertainty
  const certainty = Math.round(standardNormalCdf(z) * 100)

  // Determine provisional route based on SoH and repairable fault
  let provisionalDecision: Exclude<LifecycleDecision, 'TEST_REQUIRED'>
  let floorSoh = cfg.secondLifeMinSoh
  const reasons: string[] = []

  const hasRepairableFault = Boolean(
    repairableFault || (voltageAnomaly && soh >= cfg.repairMinSoh && soh <= cfg.continueEvMinSoh)
  )

  if (soh >= cfg.continueEvMinSoh) {
    provisionalDecision = 'CONTINUE_EV'
    floorSoh = cfg.repairMinSoh
    reasons.push(
      `State of Health (SoH) is ${soh}% (±${uncertainty} pts, ${dataTier}), meeting the ${cfg.continueEvMinSoh}% CONTINUE_EV threshold.`
    )
    reasons.push(
      `Maximum temperature is ${maxTempC}°C, below the ${cfg.criticalTempC}°C safety limit.`
    )
    reasons.push(
      `Battery has completed ${cycles.toLocaleString()} cycles over ${ageMonths} months (${chemistry}).`
    )
  } else if (soh >= cfg.repairMinSoh && soh <= cfg.continueEvMinSoh && hasRepairableFault) {
    provisionalDecision = 'REPAIR'
    floorSoh = cfg.secondLifeMinSoh
    const faultDescription =
      typeof repairableFault === 'string'
        ? repairableFault
        : voltageAnomaly
        ? 'Cell voltage anomaly flagged in pack telemetry'
        : 'Repairable fault detected'
    reasons.push(
      `State of Health (SoH) is ${soh}% (±${uncertainty} pts, ${dataTier}), within the ${cfg.repairMinSoh}%–${cfg.continueEvMinSoh}% serviceable range.`
    )
    reasons.push(`Repairable fault identified: ${faultDescription}.`)
    reasons.push(
      `Maximum temperature is ${maxTempC}°C, within safe thermal limits (< ${cfg.criticalTempC}°C).`
    )
  } else if (soh >= cfg.secondLifeMinSoh && soh <= cfg.continueEvMinSoh) {
    provisionalDecision = 'SECOND_LIFE'
    floorSoh = cfg.secondLifeMinSoh
    reasons.push(
      `State of Health (SoH) is ${soh}% (±${uncertainty} pts, ${dataTier}), within the ${cfg.secondLifeMinSoh}%–${cfg.continueEvMinSoh}% second-life range with no safety flags.`
    )
    reasons.push(
      `Maximum temperature is ${maxTempC}°C (< ${cfg.criticalTempC}°C); voltage anomaly: ${voltageAnomaly ? 'true' : 'false'}.`
    )
    reasons.push(
      `Battery has completed ${cycles.toLocaleString()} cycles over ${ageMonths} months (${chemistry}).`
    )
  } else {
    provisionalDecision = 'RECYCLE'
    floorSoh = 0
    reasons.push(
      `State of Health (SoH) is ${soh}% (±${uncertainty} pts, ${dataTier}), below the ${cfg.secondLifeMinSoh}% minimum reuse threshold.`
    )
    reasons.push(
      `Battery has accumulated ${cycles.toLocaleString()} cycles over ${ageMonths} months (${chemistry}).`
    )
    reasons.push('Rule enforced: SoH < 60% mandates RECYCLE.')
  }

  const rul =
    provisionalDecision === 'RECYCLE'
      ? { point: 0, range: [0, 0] as [number, number] }
      : computeRulMonths(soh, floorSoh, ageMonths, uncertainty)

  // Rule 3: CERTAINTY GATE -> TEST_REQUIRED if certainty < minCertaintyPct
  if (certainty < cfg.minCertaintyPct) {
    return {
      decision: 'TEST_REQUIRED',
      provisionalDecision,
      certainty,
      sohUncertaintyPts: uncertainty,
      sohInterval,
      nearestThreshold,
      dataTier,
      reasons: [
        `SoH interval [${sohLow}%, ${sohHigh}%] straddles the ${nearestThreshold}% threshold; a physical capacity test is recommended.`,
        `Computed certainty is ${certainty}% (below the ${cfg.minCertaintyPct}% minimum gate) based on ${margin.toFixed(1)} pt margin and ±${uncertainty} pt uncertainty (${dataTier}).`,
        `Provisional route if confirmed: ${provisionalDecision}.`,
        ...reasons,
      ],
      estimatedRulMonths: rul.point,
      rulRangeMonths: rul.range,
    }
  }

  return {
    decision: provisionalDecision,
    certainty,
    sohUncertaintyPts: uncertainty,
    sohInterval,
    nearestThreshold,
    dataTier,
    reasons: [
      ...reasons,
      `Computed certainty: ${certainty}% (margin ${margin.toFixed(1)} pts / ±${uncertainty} pts under ${dataTier} tier).`,
    ],
    estimatedRulMonths: rul.point,
    rulRangeMonths: rul.range,
  }
}

export const evaluateBattery = decisionEngine
export default decisionEngine
