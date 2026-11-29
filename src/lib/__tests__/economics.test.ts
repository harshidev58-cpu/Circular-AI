import { describe, it, expect } from 'vitest'
import { evaluateEconomics, ECONOMICS_ASSUMPTIONS } from '../economics'
import { type BatteryDecisionInput } from '../decisionEngine'

const sample: BatteryDecisionInput = {
  soh: 76,
  cycles: 1200,
  ageMonths: 29,
  maxTempC: 40,
  voltageAnomaly: false,
  chemistry: 'NMC 811',
}

describe('evaluateEconomics', () => {
  it('computes all 4 route valuations and break-even price', () => {
    const res = evaluateEconomics(sample)
    expect(res.valuations).toHaveLength(4)
    expect(res.breakEvenNewPackPricePerKwhInr).not.toBeNull()
    expect(res.breakEvenNewPackPricePerKwhInr!).toBeGreaterThan(0)
  })

  it('switches SECOND_LIFE below RECYCLE when new pack price drops below break-even', () => {
    const res = evaluateEconomics(sample, { newPackPricePerKwhInr: 2000 })
    const secondLife = res.valuations.find((v) => v.route === 'SECOND_LIFE')!
    const recycle = res.valuations.find((v) => v.route === 'RECYCLE')!
    expect(secondLife.expectedValueInr).toBeLessThan(recycle.expectedValueInr)
  })

  it('safety override always wins over economics', () => {
    const hazard: BatteryDecisionInput = {
      ...sample,
      soh: 92,
      maxTempC: 52,
      safetyFlag: true,
    }
    const res = evaluateEconomics(hazard, {
      newPackPricePerKwhInr: ECONOMICS_ASSUMPTIONS.newPackPricePerKwhInr,
    })
    expect(res.safetyOverrideActive).toBe(true)
    expect(res.finalRecommendedRoute).toBe('RECYCLE')
  })
})
