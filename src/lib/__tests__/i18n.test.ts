import { describe, it, expect } from 'vitest'
import { buildPlainWords, UI_STRINGS } from '../i18n'
import type { LifecycleDecision } from '../decisionEngine'

const DECISIONS: LifecycleDecision[] = [
  'CONTINUE_EV',
  'SECOND_LIFE',
  'REPAIR',
  'RECYCLE',
  'TEST_REQUIRED',
]

describe('i18n plain-language templates', () => {
  it('generates 3 short sentences without decision codes in headline for all 5 decisions in EN and HI', () => {
    for (const lang of ['en', 'hi'] as const) {
      for (const decision of DECISIONS) {
        const res = buildPlainWords(
          {
            decision,
            soh: 76,
            sohLow: 74,
            sohHigh: 78,
            rulMonths: 36,
            triggeredSafetySignal: decision === 'RECYCLE' ? 'maxTempC' : undefined,
          },
          lang
        )
        expect(res.headline).toBe(UI_STRINGS[lang].verdictLabels[decision])
        expect(res.headline).not.toMatch(/CONTINUE_EV|SECOND_LIFE|TEST_REQUIRED/)
        expect(res.whatToDo.length).toBeGreaterThan(5)
        expect(res.why.length).toBeGreaterThan(5)
        expect(res.whatNext.length).toBeGreaterThan(5)
      }
    }
  })
})
