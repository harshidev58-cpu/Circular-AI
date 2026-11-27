import { describe, it, expect } from 'vitest'
import {
  decisionEngine,
  THRESHOLDS,
  standardNormalCdf,
  type BatteryDecisionInput,
} from '../decisionEngine'
import { simulatedBatteries } from '../../data/batteries'

const baseInput: BatteryDecisionInput = {
  soh: 85,
  cycles: 500,
  ageMonths: 24,
  maxTempC: 35,
  voltageAnomaly: false,
  chemistry: 'NMC 811',
}

describe('decisionEngine', () => {
  it('keeps all six simulated batteries on their intended decisions', () => {
    const expected: Record<string, string> = {
      'IND-EVB-2045': 'SECOND_LIFE',
      'IND-EVB-1012': 'CONTINUE_EV',
      'IND-EVB-3088': 'REPAIR',
      'IND-EVB-4178': 'RECYCLE',
      'IND-EVB-5520': 'RECYCLE',
      'IND-EVB-6204': 'CONTINUE_EV',
    }

    for (const battery of simulatedBatteries) {
      const result = decisionEngine(battery)
      expect(result.decision).toBe(expected[battery.id])
    }
  })

  it('handles exact SoH boundaries (80, 70, 60) with explicit low uncertainty', () => {
    // At exact boundaries with 0.1 uncertainty? Note: at exact threshold, margin = 0 -> certainty = 50% -> TEST_REQUIRED
    expect(decisionEngine({ ...baseInput, soh: 80 }).decision).toBe('TEST_REQUIRED')
    expect(decisionEngine({ ...baseInput, soh: 80 }).provisionalDecision).toBe('CONTINUE_EV')

    expect(decisionEngine({ ...baseInput, soh: 70, repairableFault: true }).decision).toBe('TEST_REQUIRED')
    expect(decisionEngine({ ...baseInput, soh: 70, repairableFault: true }).provisionalDecision).toBe('REPAIR')

    expect(decisionEngine({ ...baseInput, soh: 60 }).decision).toBe('TEST_REQUIRED')
    expect(decisionEngine({ ...baseInput, soh: 60 }).provisionalDecision).toBe('SECOND_LIFE')

    // Just clear of boundaries with FULL_BMS (±2 pts): margin 2 pts -> Φ(1) ≈ 84% >= 80%
    expect(decisionEngine({ ...baseInput, soh: 82 }).decision).toBe('CONTINUE_EV')
    expect(decisionEngine({ ...baseInput, soh: 78 }).decision).toBe('SECOND_LIFE')
    expect(decisionEngine({ ...baseInput, soh: 72, repairableFault: true }).decision).toBe('REPAIR')
    expect(decisionEngine({ ...baseInput, soh: 58 }).decision).toBe('RECYCLE')
  })

  it('enforces exact temperature boundary (47.9 vs 48)', () => {
    const below = decisionEngine({ ...baseInput, soh: 85, maxTempC: 47.9 })
    expect(below.decision).toBe('CONTINUE_EV')

    const atLimit = decisionEngine({ ...baseInput, soh: 85, maxTempC: 48 })
    expect(atLimit.decision).toBe('RECYCLE')
    expect(atLimit.triggeredSafetySignal).toContain('maxTempC')
  })

  it('safety override beats high SoH', () => {
    const highSohHazard = decisionEngine({
      ...baseInput,
      soh: 98,
      maxTempC: 50,
      safetyFlag: true,
    })
    expect(highSohHazard.decision).toBe('RECYCLE')
    expect(highSohHazard.estimatedRulMonths).toBe(0)
  })

  it('borderline SoH with BASIC tier gives TEST_REQUIRED, same SoH with FULL_BMS does not', () => {
    // SoH 76%: margin to 80 is 4 pts.
    // FULL_BMS (±2 pts): z = 4/2 = 2.0 -> certainty ≈ 98% -> SECOND_LIFE
    const fullBms = decisionEngine({ ...baseInput, soh: 76, dataTier: 'FULL_BMS' })
    expect(fullBms.decision).toBe('SECOND_LIFE')
    expect(fullBms.certainty).toBeGreaterThanOrEqual(80)

    // BASIC (±8 pts): z = 4/8 = 0.5 -> certainty ≈ 69% < 80% -> TEST_REQUIRED
    const basic = decisionEngine({ ...baseInput, soh: 76, dataTier: 'BASIC' })
    expect(basic.decision).toBe('TEST_REQUIRED')
    expect(basic.provisionalDecision).toBe('SECOND_LIFE')
    expect(basic.certainty).toBeLessThan(80)
    expect(basic.sohInterval).toEqual([68, 84])
  })

  it('triggers RECYCLE for each optional safety signal and identifies the signal', () => {
    const tempRate = decisionEngine({
      ...baseInput,
      soh: 92,
      tempRiseRateCPerMin: THRESHOLDS.DEFAULT.maxTempRiseRateCPerMin,
    })
    expect(tempRate.decision).toBe('RECYCLE')
    expect(tempRate.triggeredSafetySignal).toContain('tempRiseRateCPerMin')

    const vDelta = decisionEngine({
      ...baseInput,
      soh: 92,
      cellVoltageDeltaMv: THRESHOLDS.DEFAULT.maxCellVoltageDeltaMv,
    })
    expect(vDelta.decision).toBe('RECYCLE')
    expect(vDelta.triggeredSafetySignal).toContain('cellVoltageDeltaMv')

    const rGrowth = decisionEngine({
      ...baseInput,
      soh: 92,
      internalResistanceGrowthPct: THRESHOLDS.DEFAULT.maxInternalResistanceGrowthPct,
    })
    expect(rGrowth.decision).toBe('RECYCLE')
    expect(rGrowth.triggeredSafetySignal).toContain('internalResistanceGrowthPct')
  })

  it('never produces negative RUL, even for edge inputs', () => {
    const cases: BatteryDecisionInput[] = [
      { ...baseInput, soh: 100, ageMonths: 0 },
      { ...baseInput, soh: 85, ageMonths: 0 },
      { ...baseInput, soh: 55, ageMonths: 60 },
      { ...baseInput, soh: 60, ageMonths: 40 },
      { ...baseInput, soh: 95, ageMonths: 1, maxTempC: 55 },
    ]
    for (const c of cases) {
      const res = decisionEngine(c)
      expect(res.estimatedRulMonths).toBeGreaterThanOrEqual(0)
      expect(res.rulRangeMonths[0]).toBeGreaterThanOrEqual(0)
      expect(res.rulRangeMonths[1]).toBeGreaterThanOrEqual(res.rulRangeMonths[0])
    }
  })

  it('computes standard normal CDF accurately', () => {
    expect(standardNormalCdf(0)).toBeCloseTo(0.5, 5)
    expect(standardNormalCdf(1)).toBeCloseTo(0.84134, 4)
    expect(standardNormalCdf(2)).toBeCloseTo(0.97725, 4)
  })
})
