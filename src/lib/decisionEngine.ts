/**
 * CircularAI India - Battery Lifecycle Decision Engine
 * 
 * Pure, deterministic, explainable rules engine for battery lifecycle triage.
 * Evaluates telemetry parameters and determines whether a battery should:
 * - CONTINUE_EV: Remain in automotive service
 * - REPAIR: Service module/BMS faults to restore health
 * - SECOND_LIFE: Repurpose for stationary energy storage
 * - RECYCLE: Decommission for material recovery
 */

export type LifecycleDecision = 'CONTINUE_EV' | 'REPAIR' | 'SECOND_LIFE' | 'RECYCLE'

export interface BatteryDecisionInput {
  soh: number // State of Health (0-100)
  cycles: number
  ageMonths: number
  maxTempC: number
  voltageAnomaly: boolean
  chemistry: string
  repairableFault?: boolean | string
  safetyFlag?: boolean
}

export interface DecisionOutput {
  decision: LifecycleDecision
  confidence: number // Rule confidence (0-100 percentage)
  reasons: string[]
  estimatedRulMonths: number // Estimated Remaining Useful Life in months
}

// Safety thresholds
export const CRITICAL_TEMPERATURE_THRESHOLD_C = 48 // Temperatures >= 48°C indicate severe thermal risk

/**
 * Pure rules-based function to evaluate battery health and lifecycle destination.
 * 
 * Rules:
 * 1. Any safety flag -> RECYCLE (never reuse)
 * 2. SoH >= 80 -> CONTINUE_EV
 * 3. 70-80 with a repairable fault -> REPAIR
 * 4. 60-80 with no safety flags -> SECOND_LIFE
 * 5. < 60 -> RECYCLE
 */
export function decisionEngine(input: BatteryDecisionInput): DecisionOutput {
  const { soh, cycles, ageMonths, maxTempC, voltageAnomaly, chemistry, repairableFault, safetyFlag } = input

  // Rule 1: SAFETY CHECK - Any safety flag mandates RECYCLE (never reuse)
  const isThermalHazard = maxTempC >= CRITICAL_TEMPERATURE_THRESHOLD_C
  const hasSafetyFlag = Boolean(safetyFlag || isThermalHazard)

  if (hasSafetyFlag) {
    const reasons: string[] = []
    if (isThermalHazard) {
      reasons.push(
        `Maximum recorded temperature of ${maxTempC}°C meets or exceeds the critical thermal safety threshold of ${CRITICAL_TEMPERATURE_THRESHOLD_C}°C.`
      )
    }
    if (safetyFlag && !isThermalHazard) {
      reasons.push('Safety flag present in battery diagnostic inputs.')
    }
    if (voltageAnomaly) {
      reasons.push('Voltage anomaly is flagged as true in telemetry data.')
    }
    reasons.push(
      'Rule enforced: Any safety flag mandates RECYCLE (never reuse).'
    )
    reasons.push(
      `Battery pack chemistry is ${chemistry}; immediate recycling mandated.`
    )

    return {
      decision: 'RECYCLE',
      confidence: 98,
      reasons,
      estimatedRulMonths: 0,
    }
  }

  // Rule 2: SoH >= 80 -> CONTINUE_EV
  if (soh >= 80) {
    const monthlyDegradation = ageMonths > 0 ? (100 - soh) / ageMonths : 0.4
    const monthsTo70 = monthlyDegradation > 0 ? Math.round((soh - 70) / monthlyDegradation) : 48
    const estimatedRulMonths = Math.min(72, Math.max(36, monthsTo70))

    return {
      decision: 'CONTINUE_EV',
      confidence: 95,
      reasons: [
        `State of Health (SoH) is ${soh}%, which meets or exceeds the 80% threshold.`,
        `Maximum temperature recorded is ${maxTempC}°C, which is below the ${CRITICAL_TEMPERATURE_THRESHOLD_C}°C safety limit.`,
        `Battery has completed ${cycles.toLocaleString()} charging cycles over ${ageMonths} months.`,
        `Voltage anomaly flag is ${voltageAnomaly ? 'true' : 'false'}.`,
        `Battery chemistry is ${chemistry}; eligible for continued electric vehicle operations.`,
      ],
      estimatedRulMonths,
    }
  }

  // Rule 3: 70-80 with a repairable fault -> REPAIR
  const hasRepairableFault = Boolean(repairableFault || (voltageAnomaly && soh >= 70 && soh <= 80))

  if (soh >= 70 && soh <= 80 && hasRepairableFault) {
    const faultDescription =
      typeof repairableFault === 'string'
        ? repairableFault
        : voltageAnomaly
        ? 'Cell voltage anomaly flagged in pack telemetry'
        : 'Repairable fault detected'

    return {
      decision: 'REPAIR',
      confidence: 92,
      reasons: [
        `State of Health (SoH) is ${soh}%, within the 70% to 80% serviceable range.`,
        `Repairable fault identified: ${faultDescription}.`,
        `Maximum temperature recorded is ${maxTempC}°C, within safe thermal operating limits.`,
        `Battery has logged ${cycles.toLocaleString()} charging cycles across ${ageMonths} months.`,
        `Battery chemistry is ${chemistry}; designated for servicing before reassessment.`,
      ],
      estimatedRulMonths: 42,
    }
  }

  // Rule 4: 60-80 with no safety flags -> SECOND_LIFE
  if (soh >= 60 && soh <= 80) {
    const estimatedRulMonths = 40

    return {
      decision: 'SECOND_LIFE',
      confidence: 96,
      reasons: [
        `State of Health (SoH) is ${soh}%, falling within the 60% to 80% second-life threshold.`,
        `Maximum temperature recorded is ${maxTempC}°C, with no safety flags detected.`,
        `Voltage anomaly flag is ${voltageAnomaly ? 'true' : 'false'}.`,
        `Battery has completed ${cycles.toLocaleString()} charging cycles over ${ageMonths} months.`,
        `Battery chemistry is ${chemistry}; rule specifies 60-80% SoH with no safety flags qualifies for SECOND_LIFE.`,
      ],
      estimatedRulMonths,
    }
  }

  // Rule 5: < 60 -> RECYCLE
  return {
    decision: 'RECYCLE',
    confidence: 97,
    reasons: [
      `State of Health (SoH) is ${soh}%, which is below the 60% minimum threshold.`,
      `Battery has accumulated ${cycles.toLocaleString()} charging cycles over ${ageMonths} months.`,
      `Maximum temperature recorded is ${maxTempC}°C.`,
      `Battery chemistry is ${chemistry}.`,
      'Rule enforced: SoH < 60% mandates RECYCLE.',
    ],
    estimatedRulMonths: 0,
  }
}

// Alias for convenience
export const evaluateBattery = decisionEngine
export default decisionEngine
