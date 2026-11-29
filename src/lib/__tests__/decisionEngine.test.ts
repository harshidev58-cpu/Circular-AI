import { describe, it, expect } from 'vitest'
import {
  decisionEngine,
  THRESHOLDS,
  COST_CONFIG,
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

describe('decisionEngine (asymmetric expected-cost)', () => {
  it('keeps all six simulated batteries on their intended decisions with FULL_BMS tier', () => {
    const expected: Record<string, string> = {
      'IND-EVB-2045': 'SECOND_LIFE',
      'IND-EVB-1012': 'CONTINUE_EV',
      'IND-EVB-3088': 'REPAIR',
      'IND-EVB-4178': 'RECYCLE',
      'IND-EVB-5520': 'RECYCLE',
      'IND-EVB-6204': 'CONTINUE_EV',
    }

    for (const battery of simulatedBatteries) {
      const result = decisionEngine({ ...battery, dataTier: 'FULL_BMS' })
      expect(result.decision).toBe(expected[battery.id])
    }
  })

  it('reproduces deterministic thresholds as sigma -> 0', () => {
    expect(decisionEngine({ ...baseInput, soh: 80, sohUncertaintyPts: 0 }).decision).toBe('CONTINUE_EV')
    expect(decisionEngine({ ...baseInput, soh: 79.9, sohUncertaintyPts: 0 }).decision).toBe('SECOND_LIFE')
    expect(decisionEngine({ ...baseInput, soh: 75, sohUncertaintyPts: 0, repairableFault: true }).decision).toBe('REPAIR')
    expect(decisionEngine({ ...baseInput, soh: 60, sohUncertaintyPts: 0 }).decision).toBe('SECOND_LIFE')
    expect(decisionEngine({ ...baseInput, soh: 59.9, sohUncertaintyPts: 0 }).decision).toBe('RECYCLE')
  })

  it('raising C_UNSAFE never makes the decision less conservative', () => {
    const levelRank: Record<string, number> = {
      RECYCLE: 0,
      TEST_REQUIRED: 0.5,
      REPAIR: 1,
      SECOND_LIFE: 1,
      CONTINUE_EV: 2,
    }
    const testSohs = [58, 61, 63, 78, 81, 83]
    for (const soh of testSohs) {
      const lowPenalty = decisionEngine({
        ...baseInput,
        soh,
        dataTier: 'SERVICE_CHECK',
        costConfig: { C_UNSAFE: 2, C_WASTE: 1, C_TEST: 0.5 },
      })
      const highPenalty = decisionEngine({
        ...baseInput,
        soh,
        dataTier: 'SERVICE_CHECK',
        costConfig: { C_UNSAFE: 50, C_WASTE: 1, C_TEST: 0.5 },
      })
      expect(levelRank[highPenalty.decision]).toBeLessThanOrEqual(levelRank[lowPenalty.decision])
    }
  })

  it('handles asymmetric borderline cases: unsafe-side defers/conservates, waste-side commits when safe', () => {
    // Just above 60% (61%) with large sigma (8): high unsafe risk -> TEST_REQUIRED or RECYCLE
    const unsafeBorder = decisionEngine({ ...baseInput, soh: 61, sohUncertaintyPts: 8 })
    expect(['RECYCLE', 'TEST_REQUIRED']).toContain(unsafeBorder.decision)

    // Just below 60% (58%) with sigma=2: P(level 1) is small (~16%) and downside is only C_WASTE=1
    // E[cost(0)] ≈ 0.16 < C_TEST (0.5), so it commits to RECYCLE instead of deferring!
    const wasteSide = decisionEngine({ ...baseInput, soh: 58, sohUncertaintyPts: 2 })
    expect(wasteSide.decision).toBe('RECYCLE')
  })

  it('enforces safety gate above all else (beats high SoH)', () => {
    const highSohHazard = decisionEngine({
      ...baseInput,
      soh: 98,
      maxTempC: 48,
      safetyFlag: true,
    })
    expect(highSohHazard.decision).toBe('RECYCLE')
    expect(highSohHazard.estimatedRulMonths).toBe(0)
    expect(highSohHazard.triggeredSafetySignal).toContain('maxTempC')
  })

  it('triggers RECYCLE for each optional safety signal', () => {
    expect(
      decisionEngine({ ...baseInput, tempRiseRateCPerMin: THRESHOLDS.DEFAULT.maxTempRiseRateCPerMin })
        .triggeredSafetySignal
    ).toContain('tempRiseRateCPerMin')

    expect(
      decisionEngine({ ...baseInput, cellVoltageDeltaMv: THRESHOLDS.DEFAULT.maxCellVoltageDeltaMv })
        .triggeredSafetySignal
    ).toContain('cellVoltageDeltaMv')

    expect(
      decisionEngine({
        ...baseInput,
        internalResistanceGrowthPct: THRESHOLDS.DEFAULT.maxInternalResistanceGrowthPct,
      }).triggeredSafetySignal
    ).toContain('internalResistanceGrowthPct')
  })

  it('chooses TEST_REQUIRED if and only if C_TEST < min commit expected cost', () => {
    const res = decisionEngine({ ...baseInput, soh: 81, dataTier: 'BASIC' })
    const minCommit = Math.min(
      res.expectedCostByAction.RECYCLE,
      res.expectedCostByAction.SECOND_LIFE_OR_REPAIR,
      res.expectedCostByAction.CONTINUE_EV
    )
    expect(COST_CONFIG.C_TEST < minCommit).toBe(res.decision === 'TEST_REQUIRED')
  })

  it('levelProbabilities sum to 1 and RUL is never negative', () => {
    for (const soh of [0, 45, 60, 75, 80, 100]) {
      const res = decisionEngine({ ...baseInput, soh, ageMonths: 0 })
      const sum =
        res.levelProbabilities.recycle +
        res.levelProbabilities.secondLifeOrRepair +
        res.levelProbabilities.continueEv
      expect(sum).toBeCloseTo(1, 3)
      expect(res.estimatedRulMonths).toBeGreaterThanOrEqual(0)
      expect(res.rulRangeMonths[0]).toBeGreaterThanOrEqual(0)
    }
  })

  it('computes standard normal CDF accurately', () => {
    expect(standardNormalCdf(0)).toBeCloseTo(0.5, 5)
    expect(standardNormalCdf(1)).toBeCloseTo(0.84134, 4)
  })

  it('forces TEST_REQUIRED on out-of-distribution input unless safety gate fires', () => {
    const oodRes = decisionEngine({
      ...baseInput,
      soh: 90,
      outOfDistribution: {
        isOod: true,
        reasons: ['ambient_temp_c=4.0°C outside training range [22.0, 43.0]°C'],
      },
    })
    expect(oodRes.decision).toBe('TEST_REQUIRED')
    expect(oodRes.oodTriggered).toBe(true)
    expect(oodRes.reasons[0]).toContain('Out-of-distribution')

    // Hard safety gate still overrides OOD -> RECYCLE
    const safetyAndOod = decisionEngine({
      ...baseInput,
      soh: 90,
      maxTempC: 50,
      outOfDistribution: { isOod: true, reasons: ['unseen load'] },
    })
    expect(safetyAndOod.decision).toBe('RECYCLE')
  })
})
