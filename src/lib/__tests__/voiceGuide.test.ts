import { describe, it, expect } from 'vitest'
import {
  decisionEngine,
  type BatteryDecisionInput,
  type LifecycleDecision,
} from '../decisionEngine'
import {
  answerVoiceQuestion,
  buildExplanationPair,
  buildSpokenExplanation,
  chunkForSpeech,
  matchVoiceIntent,
  rankVoices,
  splitIntoSentences,
  type VoiceLike,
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

describe('buildSpokenExplanation & buildExplanationPair', () => {
  const cases: Array<{
    decision: LifecycleDecision
    input: BatteryDecisionInput
    shortNum: string
  }> = [
    {
      decision: 'CONTINUE_EV',
      input: makeInput('IND-EVB-1012', { soh: 88 }),
      shortNum: '1012',
    },
    {
      decision: 'SECOND_LIFE',
      input: makeInput('IND-EVB-2045', { soh: 75 }),
      shortNum: '2045',
    },
    {
      decision: 'REPAIR',
      input: makeInput('IND-EVB-4178', { soh: 76, repairableFault: true }),
      shortNum: '4178',
    },
    {
      decision: 'RECYCLE',
      input: makeInput('IND-EVB-6204', {
        soh: 82,
        maxTempC: 52,
        safetyFlag: true,
      }),
      shortNum: '6204',
    },
    {
      decision: 'TEST_REQUIRED',
      input: makeInput('IND-BORDER-01', { soh: 81, dataTier: 'BASIC' }),
      shortNum: '01',
    },
  ]

  for (const { decision, input, shortNum } of cases) {
    it(`builds natural EN and HI spoken templates without jargon/symbols for ${decision}`, () => {
      const evaluation = decisionEngine(input)
      expect(evaluation.decision).toBe(decision)

      const enPair = buildExplanationPair({
        batteryId: input.id,
        soh: input.soh,
        tempC: input.maxTempC,
        evaluation,
        lang: 'en',
      })
      const enText = buildSpokenExplanation({
        batteryId: input.id,
        soh: input.soh,
        tempC: input.maxTempC,
        evaluation,
        lang: 'en',
      })
      expect(enText).toBe(enPair.spoken)
      expect(enText).not.toContain('±')
      expect(enText).not.toContain('P(')
      expect(enText).not.toContain('%')
      expect(enText).not.toContain('IND-EVB')
      expect(enText).toContain(`battery number ${shortNum}`)
      expect(enText).toContain(`${Math.round(input.soh)} percent`)
      expect(enText).toContain(`${Math.round(evaluation.certainty)} percent`)
      expect(enText).toContain('only a demo estimate')
      expect(enText).toContain('sample battery')
      expect(enPair.caption).toContain(input.id)
      expect(enPair.caption).toContain('±')

      const hiPair = buildExplanationPair({
        batteryId: input.id,
        soh: input.soh,
        tempC: input.maxTempC,
        evaluation,
        lang: 'hi',
      })
      expect(hiPair.spoken).not.toContain('±')
      expect(hiPair.spoken).not.toContain('P(')
      expect(hiPair.spoken).not.toContain('%')
      expect(hiPair.spoken).not.toContain('IND-EVB')
      expect(hiPair.spoken).toContain(`नंबर ${shortNum}`)
      expect(hiPair.spoken).toContain(`${Math.round(input.soh)} प्रतिशत`)
      expect(hiPair.spoken).toContain(`${Math.round(evaluation.certainty)} प्रतिशत`)
      expect(hiPair.spoken).toContain('डेमो अनुमान')
      expect(hiPair.spoken).toContain('सैंपल बैटरी')
      expect(hiPair.caption).toContain(input.id)
    })
  }
})

describe('chunkForSpeech', () => {
  it('respects max chunk length and preserves order', () => {
    const longText =
      'Hi! This is battery number 2045. Its health is about 76 percent, which is a bit weak for a car, but still in good shape. The safety check passed, with no heat or fault risk. Our advice is to reuse it for solar or backup storage.'
    const chunks = chunkForSpeech(longText, 120)
    expect(chunks.length).toBeGreaterThan(1)
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(120)
    }
    expect(chunks.join(' ')).toBe(longText)
  })

  it('splits an extra-long single sentence at comma boundaries', () => {
    const sentence =
      'First clause with some words here, second clause with more words here, third clause with even more words to exceed the limit.'
    const chunks = chunkForSpeech(sentence, 70)
    expect(chunks.length).toBeGreaterThan(1)
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(70)
    }
    expect(chunks.join(' ')).toBe(sentence)
  })
})

describe('rankVoices', () => {
  it('ranks Natural/Neural/Online > Google > Enhanced > others, with female tie-break', () => {
    const fakeVoices: VoiceLike[] = [
      { name: 'Rishi', lang: 'en-IN', localService: true },
      { name: 'Veena', lang: 'en-IN', localService: true },
      { name: 'Google US English', lang: 'en-US', localService: false },
      { name: 'Veena (Enhanced)', lang: 'en-IN', localService: true },
      { name: 'Microsoft Neerja Online (Natural)', lang: 'en-IN', localService: false },
      { name: 'Google हिन्दी', lang: 'hi-IN', localService: false },
    ]
    const rankedEn = rankVoices(fakeVoices, 'en')
    expect(rankedEn.map((v) => v.name)).toEqual([
      'Microsoft Neerja Online (Natural)',
      'Veena (Enhanced)',
      'Veena', // female tie-break over Rishi in same tier
      'Rishi',
      'Google US English',
    ])
  })

  it('prefers hi-IN over hi and ranks Natural > Google > others', () => {
    const fakeVoices: VoiceLike[] = [
      { name: 'Lekha', lang: 'hi-IN', localService: true },
      { name: 'Google हिन्दी', lang: 'hi-IN', localService: false },
      { name: 'Microsoft Swara Online (Natural)', lang: 'hi-IN', localService: false },
      { name: 'Other EN', lang: 'en-US', localService: true },
    ]
    const rankedHi = rankVoices(fakeVoices, 'hi')
    expect(rankedHi.map((v) => v.name)).toEqual([
      'Microsoft Swara Online (Natural)',
      'Google हिन्दी',
      'Lekha',
    ])
  })
})

describe('answerVoiceQuestion & splitIntoSentences', () => {
  it('grounds accuracy answer in validation/results_v4.json', () => {
    const input = makeInput('IND-EVB-2045', { soh: 75 })
    const evaluation = decisionEngine(input)
    const { intent, text, spokenText } = answerVoiceQuestion(
      'How accurate is the system?',
      {
        batteryId: input.id,
        soh: input.soh,
        tempC: input.maxTempC,
        evaluation,
        lang: 'en',
      }
    )
    expect(intent).toBe('accuracy')
    expect(text).toContain(String(resultsV4.pooled_nested_lobo.ridge.soh_mae_pts))
    expect(text).toContain(String(resultsV4.pooled_nested_lobo.ridge.unsafe_pct))
    expect(text).toContain(String(resultsV4.pooled_nested_lobo.ridge.unsafe_count))
    expect(text).toContain(String(resultsV4.dataset.cells))
    expect(spokenText).not.toContain('%')
    expect(spokenText).toContain(String(resultsV4.pooled_nested_lobo.ridge.soh_mae_pts))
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
