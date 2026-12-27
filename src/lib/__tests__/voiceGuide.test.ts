import { describe, it, expect } from 'vitest'
import {
  decisionEngine,
  type BatteryDecisionInput,
  type LifecycleDecision,
} from '../decisionEngine'
import {
  answerVoiceQuestion,
  buildSpokenExplanation,
  matchVoiceIntent,
  splitIntoSentences,
} from '../voiceGuide'
import resultsV4 from '../../../validation/results_v4.json'

function makeInput(
  id: string,
  overrides: Partial<BatteryDecisionInput>
): BatteryDecisionInput {
  return {
    id,
    chemistry: 'NMC',
    soh: 85,
    cycles: 400,
    maxTempC: 32,
    safetyFlag: false,
    repairableFault: false,
    ageMonths: 24,
    dataTier: 'FULL_BMS',
    ...overrides,
  }
}

describe('matchVoiceIntent', () => {
  it('matches >= 6 English inputs accurately', () => {
    expect(matchVoiceIntent('Why this route?')).toBe('why_route')
    expect(matchVoiceIntent('Is it safe?')).toBe('is_safe')
    expect(matchVoiceIntent('How sure are you?')).toBe('how_sure')
    expect(matchVoiceIntent('What is SoH?')).toBe('what_is_soh')
    expect(matchVoiceIntent('What does test required mean?')).toBe('test_required')
    expect(matchVoiceIntent('What should we do next?')).toBe('what_next')
    expect(matchVoiceIntent('How long will it last?')).toBe('how_long')
    expect(matchVoiceIntent('Can it go back in a car?')).toBe('back_in_car')
    expect(matchVoiceIntent('Is this real data?')).toBe('real_data')
    expect(matchVoiceIntent('How accurate is the system?')).toBe('accuracy')
    expect(matchVoiceIntent('What is CircularAI?')).toBe('what_is_circularai')
  })

  it('matches >= 6 Hindi (Devanagari) inputs accurately', () => {
    expect(matchVoiceIntent('यह रास्ता क्यों चुना?')).toBe('why_route')
    expect(matchVoiceIntent('क्या यह सुरक्षित है?')).toBe('is_safe')
    expect(matchVoiceIntent('सिस्टम को कितना भरोसा है?')).toBe('how_sure')
    expect(matchVoiceIntent('यह कितने दिन चलेगी?')).toBe('how_long')
    expect(matchVoiceIntent('क्या यह गाड़ी में वापस लग सकती है?')).toBe('back_in_car')
    expect(matchVoiceIntent('क्या यह असली डेटा है?')).toBe('real_data')
    expect(matchVoiceIntent('सिस्टम कितना सटीक है?')).toBe('accuracy')
  })

  it('matches >= 4 Hinglish (Roman Hindi) inputs accurately', () => {
    expect(matchVoiceIntent('ye route kyun diya?')).toBe('why_route')
    expect(matchVoiceIntent('kya ye battery surakshit hai?')).toBe('is_safe')
    expect(matchVoiceIntent('is par kitna bharosa kar sakte hain?')).toBe('how_sure')
    expect(matchVoiceIntent('ye gadi me wapas lag sakti hai kya?')).toBe('back_in_car')
    expect(matchVoiceIntent('ye kaise decide hua?')).toBe('why_route')
  })

  it('returns fallback for out-of-scope questions', () => {
    expect(matchVoiceIntent('What is the weather in Delhi today?')).toBe('fallback')
    expect(matchVoiceIntent('Tell me a cricket score')).toBe('fallback')
    expect(matchVoiceIntent('')).toBe('fallback')
  })
})

describe('buildSpokenExplanation', () => {
  const cases: Array<{ decision: LifecycleDecision; input: BatteryDecisionInput }> = [
    { decision: 'CONTINUE_EV', input: makeInput('IND-EVB-1012', { soh: 88 }) },
    { decision: 'SECOND_LIFE', input: makeInput('IND-EVB-2045', { soh: 75 }) },
    {
      decision: 'REPAIR',
      input: makeInput('IND-EVB-4178', { soh: 76, repairableFault: true }),
    },
    {
      decision: 'RECYCLE',
      input: makeInput('IND-EVB-6204', { soh: 82, maxTempC: 52, safetyFlag: true }),
    },
    {
      decision: 'TEST_REQUIRED',
      input: makeInput('IND-BORDER-01', { soh: 81, dataTier: 'BASIC' }),
    },
  ]

  for (const { decision, input } of cases) {
    it(`builds English and Hindi explanations for ${decision}`, () => {
      const evaluation = decisionEngine(input)
      expect(evaluation.decision).toBe(decision)

      const enText = buildSpokenExplanation({
        batteryId: input.id,
        soh: input.soh,
        tempC: input.maxTempC,
        evaluation,
        lang: 'en',
      })
      expect(enText).toContain(input.id)
      expect(enText).toContain(`${input.soh} percent`)
      expect(enText).toContain(`${evaluation.certainty} percent`)
      expect(enText).toContain('demo estimate')
      expect(enText).toContain('sample battery')
      if (evaluation.triggeredSafetySignal) {
        expect(enText).toContain(evaluation.triggeredSafetySignal)
      }

      const hiText = buildSpokenExplanation({
        batteryId: input.id,
        soh: input.soh,
        tempC: input.maxTempC,
        evaluation,
        lang: 'hi',
      })
      expect(hiText).toContain(input.id)
      expect(hiText).toContain(`${input.soh} प्रतिशत`)
      expect(hiText).toContain(`${evaluation.certainty} प्रतिशत`)
      expect(hiText).toContain('डेमो अनुमान')
      expect(hiText).toContain('सैंपल डेमो बैटरी')
    })
  }
})

describe('answerVoiceQuestion & splitIntoSentences', () => {
  it('grounds accuracy answer in validation/results_v4.json', () => {
    const input = makeInput('IND-EVB-2045', { soh: 75 })
    const evaluation = decisionEngine(input)
    const { intent, text } = answerVoiceQuestion('How accurate is the system?', {
      batteryId: input.id,
      soh: input.soh,
      tempC: input.maxTempC,
      evaluation,
      lang: 'en',
    })
    expect(intent).toBe('accuracy')
    expect(text).toContain(String(resultsV4.pooled_nested_lobo.ridge.soh_mae_pts))
    expect(text).toContain(String(resultsV4.pooled_nested_lobo.ridge.unsafe_pct))
    expect(text).toContain(String(resultsV4.pooled_nested_lobo.ridge.unsafe_count))
    expect(text).toContain(String(resultsV4.dataset.cells))
  })

  it('splits sentences without breaking decimal numbers', () => {
    const sentences = splitIntoSentences(
      'MAE is 3.84 points. Unsafe rate is 0.23%. What next?'
    )
    expect(sentences).toEqual([
      'MAE is 3.84 points.',
      'Unsafe rate is 0.23%.',
      'What next?',
    ])
  })
})
