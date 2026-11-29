/**
 * CircularAI India - Safety-First, Asymmetric-Risk Battery Lifecycle Decision Engine
 *
 * Pure, deterministic, explainable decision layer for battery lifecycle triage.
 * Evaluation order:
 * 1. Hard safety gate (NEVER overridable) -> RECYCLE
 * 2. Asymmetric expected-cost minimisation over true SoH ~ Normal(estimate, sigma):
 *    - Levels: 0 = RECYCLE (<60%), 1 = SECOND_LIFE/REPAIR (60–80%), 2 = CONTINUE_EV (>=80%)
 *    - Unsafe error (k > j): C_UNSAFE * (k - j)
 *    - Wasteful error (k < j): C_WASTE * (j - k)
 *    - Deferral (TEST_REQUIRED): C_TEST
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
  continueEvMinSoh: number
  repairMinSoh: number
  secondLifeMinSoh: number
  criticalTempC: number
  maxTempRiseRateCPerMin: number
  maxCellVoltageDeltaMv: number
  maxInternalResistanceGrowthPct: number
}

export interface CostConfig {
  /** Cost per level of unsafe over-routing (k > j) — assumption - tune with domain input; sensitivity shown on /validation */
  C_UNSAFE: number
  /** Cost per level of wasteful under-routing (k < j) — assumption - tune with domain input; sensitivity shown on /validation */
  C_WASTE: number
  /** Cost of physical capacity test (TEST_REQUIRED) — assumption - tune with domain input; sensitivity shown on /validation */
  C_TEST: number
}

/**
 * Assumed values from published second-life guidance; pending expert review.
 * Optional per-chemistry overrides (LFP vs NMC) default to the same values.
 */
export const THRESHOLDS: Record<BatteryChemistryKey, ThresholdConfig> & {
  defaultUncertaintyByTier: Record<DataTier, number>
} = {
  DEFAULT: {
    continueEvMinSoh: 80,
    repairMinSoh: 70,
    secondLifeMinSoh: 60,
    criticalTempC: 48,
    maxTempRiseRateCPerMin: 2.0, // assumption, needs expert review
    maxCellVoltageDeltaMv: 150, // assumption, needs expert review
    maxInternalResistanceGrowthPct: 50, // assumption, needs expert review
  },
  LFP: {
    continueEvMinSoh: 80,
    repairMinSoh: 70,
    secondLifeMinSoh: 60,
    criticalTempC: 48,
    maxTempRiseRateCPerMin: 2.0, // assumption, needs expert review
    maxCellVoltageDeltaMv: 150, // assumption, needs expert review
    maxInternalResistanceGrowthPct: 50, // assumption, needs expert review
  },
  NMC: {
    continueEvMinSoh: 80,
    repairMinSoh: 70,
    secondLifeMinSoh: 60,
    criticalTempC: 48,
    maxTempRiseRateCPerMin: 2.0, // assumption, needs expert review
    maxCellVoltageDeltaMv: 150, // assumption, needs expert review
    maxInternalResistanceGrowthPct: 50, // assumption, needs expert review
  },
  // Modelling assumptions for SoH estimation uncertainty (± percentage points) by data tier
  defaultUncertaintyByTier: {
    FULL_BMS: 2,
    SERVICE_CHECK: 4,
    BASIC: 8,
  },
}

/**
 * Asymmetric risk cost parameters.
 * "assumption - tune with domain input; sensitivity shown on /validation"
 */
export const COST_CONFIG: CostConfig = {
  C_UNSAFE: 10,
  C_WASTE: 1,
  C_TEST: 0.5,
}

export interface BatteryDecisionInput {
  soh: number // Estimated State of Health (0-100)
  cycles: number
  ageMonths: number
  maxTempC: number
  voltageAnomaly: boolean
  chemistry: string
  repairableFault?: boolean | string
  safetyFlag?: boolean
  /** Telemetry quality tier; defaults to 'FULL_BMS' */
  dataTier?: DataTier
  /** Optional explicit SoH uncertainty (sigma in percentage points); overrides tier default */
  sohUncertaintyPts?: number
  /** Optional thermal rise rate (°C/min) */
  tempRiseRateCPerMin?: number
  /** Optional cell voltage delta (mV) */
  cellVoltageDeltaMv?: number
  /** Optional internal resistance growth (%) */
  internalResistanceGrowthPct?: number
  /** Optional cost parameter overrides for sensitivity analysis */
  costConfig?: Partial<CostConfig>
  /** Optional out-of-distribution (OOD) check against training-set feature bounds */
  outOfDistribution?: {
    isOod: boolean
    reasons: string[]
  }
}

export interface LevelProbabilities {
  recycle: number
  secondLifeOrRepair: number
  continueEv: number
}

export interface ExpectedCostByAction {
  RECYCLE: number
  SECOND_LIFE_OR_REPAIR: number
  CONTINUE_EV: number
  TEST_REQUIRED: number
}

export interface DecisionOutput {
  decision: LifecycleDecision
  /** Provisional deterministic/best-commit route */
  provisionalDecision: Exclude<LifecycleDecision, 'TEST_REQUIRED'>
  /** Probability (0-100) that the chosen level is the true level (or provisional level for TEST_REQUIRED) */
  certainty: number
  /** SoH uncertainty sigma used (percentage points) */
  sohUncertaintyPts: number
  /** [lower, upper] SoH ~1-sigma interval */
  sohInterval: [number, number]
  nearestThreshold: number
  dataTier: DataTier
  triggeredSafetySignal?: string
  oodTriggered?: boolean
  oodReasons?: string[]
  levelProbabilities: LevelProbabilities
  expectedCostByAction: ExpectedCostByAction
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
 * Abramowitz & Stegun (7.1.26) approximation.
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
 * Pure, safety-first, asymmetric-risk battery lifecycle decision engine.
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
    costConfig: costOverrides,
    outOfDistribution,
  } = input

  const cfg = getThresholdsForChemistry(chemistry)
  const costs: CostConfig = { ...COST_CONFIG, ...costOverrides }

  const sigma =
    explicitUncertainty !== undefined && explicitUncertainty >= 0
      ? explicitUncertainty
      : THRESHOLDS.defaultUncertaintyByTier[dataTier]

  const sohLow = Math.max(0, Number((soh - sigma).toFixed(1)))
  const sohHigh = Math.min(100, Number((soh + sigma).toFixed(1)))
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

  // Rule 1: HARD SAFETY GATE (always first, never overridable)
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
      provisionalDecision: 'RECYCLE',
      certainty: 100,
      sohUncertaintyPts: sigma,
      sohInterval,
      nearestThreshold,
      dataTier,
      triggeredSafetySignal: safetyTriggers.map((s) => s.signal).join(', '),
      levelProbabilities: { recycle: 1, secondLifeOrRepair: 0, continueEv: 0 },
      expectedCostByAction: {
        RECYCLE: 0,
        SECOND_LIFE_OR_REPAIR: costs.C_UNSAFE,
        CONTINUE_EV: costs.C_UNSAFE * 2,
        TEST_REQUIRED: costs.C_TEST,
      },
      reasons,
      estimatedRulMonths: 0,
      rulRangeMonths: [0, 0],
    }
  }

  // Compute P(true level = j) for j in {0: <60, 1: 60-80, 2: >=80}
  let p0: number
  let p1: number
  let p2: number

  if (sigma === 0) {
    p0 = soh < cfg.secondLifeMinSoh ? 1 : 0
    p2 = soh >= cfg.continueEvMinSoh ? 1 : 0
    p1 = 1 - p0 - p2
  } else {
    p0 = standardNormalCdf((cfg.secondLifeMinSoh - soh) / sigma)
    p2 = 1 - standardNormalCdf((cfg.continueEvMinSoh - soh) / sigma)
    p1 = Math.max(0, 1 - p0 - p2)
    const sum = p0 + p1 + p2
    p0 /= sum
    p1 /= sum
    p2 /= sum
  }

  const probs = [p0, p1, p2]
  const expectedCostForLevel = (k: 0 | 1 | 2): number => {
    let total = 0
    for (let j = 0; j < 3; j++) {
      if (k > j) total += probs[j] * costs.C_UNSAFE * (k - j)
      else if (k < j) total += probs[j] * costs.C_WASTE * (j - k)
    }
    return Number(total.toFixed(4))
  }

  const cost0 = expectedCostForLevel(0)
  const cost1 = expectedCostForLevel(1)
  const cost2 = expectedCostForLevel(2)
  const costTest = Number(costs.C_TEST.toFixed(4))

  const expectedCostByAction: ExpectedCostByAction = {
    RECYCLE: cost0,
    SECOND_LIFE_OR_REPAIR: cost1,
    CONTINUE_EV: cost2,
    TEST_REQUIRED: costTest,
  }

  // Best commit level (0, 1, or 2)
  const commitCosts: { level: 0 | 1 | 2; cost: number }[] = [
    { level: 0, cost: cost0 },
    { level: 1, cost: cost1 },
    { level: 2, cost: cost2 },
  ]
  commitCosts.sort((a, b) => a.cost - b.cost)
  const bestCommit = commitCosts[0]

  const hasRepairableFault = Boolean(
    repairableFault || (voltageAnomaly && soh >= cfg.repairMinSoh && soh <= cfg.continueEvMinSoh)
  )

  const levelToRoute = (lvl: 0 | 1 | 2): Exclude<LifecycleDecision, 'TEST_REQUIRED'> => {
    if (lvl === 2) return 'CONTINUE_EV'
    if (lvl === 1) return hasRepairableFault ? 'REPAIR' : 'SECOND_LIFE'
    return 'RECYCLE'
  }

  const provisionalDecision = levelToRoute(bestCommit.level)
  const isOod = Boolean(outOfDistribution?.isOod)
  const decision: LifecycleDecision =
    isOod || costTest < bestCommit.cost ? 'TEST_REQUIRED' : provisionalDecision

  const certainty = Math.round(probs[bestCommit.level] * 100)

  const floorSoh =
    provisionalDecision === 'CONTINUE_EV'
      ? cfg.repairMinSoh
      : provisionalDecision === 'RECYCLE'
      ? 0
      : cfg.secondLifeMinSoh

  const rul =
    provisionalDecision === 'RECYCLE'
      ? { point: 0, range: [0, 0] as [number, number] }
      : computeRulMonths(soh, floorSoh, ageMonths, sigma)

  const reasons: string[] = [
    `Estimated SoH is ${soh}% (±${sigma} pts, ${dataTier}); P(<60%)=${(p0 * 100).toFixed(1)}%, P(60–80%)=${(p1 * 100).toFixed(1)}%, P(>=80%)=${(p2 * 100).toFixed(1)}%.`,
    `Expected costs (C_UNSAFE=${costs.C_UNSAFE}, C_WASTE=${costs.C_WASTE}, C_TEST=${costs.C_TEST}): RECYCLE=${cost0.toFixed(2)}, SECOND_LIFE/REPAIR=${cost1.toFixed(2)}, CONTINUE_EV=${cost2.toFixed(2)}, TEST=${costTest.toFixed(2)}.`,
    `Maximum temperature is ${maxTempC}°C (limit ${cfg.criticalTempC}°C); ${cycles.toLocaleString()} cycles over ${ageMonths} months (${chemistry}).`,
  ]

  if (isOod) {
    const oodList = outOfDistribution?.reasons?.length
      ? outOfDistribution.reasons.join('; ')
      : 'Input operating condition or feature values fall outside training distribution'
    reasons.unshift(
      `Out-of-distribution (OOD) check triggered -> TEST_REQUIRED: ${oodList}.`
    )
  } else if (decision === 'TEST_REQUIRED') {
    reasons.unshift(
      `TEST_REQUIRED minimizes expected cost (${costTest.toFixed(2)} < ${bestCommit.cost.toFixed(2)} for ${provisionalDecision}); physical capacity test recommended.`
    )
  } else if (provisionalDecision === 'REPAIR') {
    const faultDescription =
      typeof repairableFault === 'string'
        ? repairableFault
        : voltageAnomaly
        ? 'Cell voltage anomaly flagged in pack telemetry'
        : 'Repairable fault detected'
    reasons.push(`Repairable fault identified: ${faultDescription}.`)
  }

  return {
    decision,
    provisionalDecision,
    certainty,
    sohUncertaintyPts: sigma,
    sohInterval,
    nearestThreshold,
    dataTier,
    oodTriggered: isOod,
    oodReasons: isOod ? outOfDistribution?.reasons || [] : [],
    levelProbabilities: {
      recycle: Number(p0.toFixed(4)),
      secondLifeOrRepair: Number(p1.toFixed(4)),
      continueEv: Number(p2.toFixed(4)),
    },
    expectedCostByAction,
    reasons,
    estimatedRulMonths: rul.point,
    rulRangeMonths: rul.range,
  }
}

export const evaluateBattery = decisionEngine
export default decisionEngine
