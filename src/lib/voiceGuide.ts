import type { DecisionOutput, LifecycleDecision } from './decisionEngine'
import { THRESHOLDS } from './decisionEngine'
import { UI_STRINGS, type Lang } from './i18n'
import resultsV4 from '../../validation/results_v4.json'

export type VoiceIntent =
  | 'why_route'
  | 'is_safe'
  | 'how_sure'
  | 'what_is_soh'
  | 'test_required'
  | 'what_next'
  | 'how_long'
  | 'back_in_car'
  | 'real_data'
  | 'accuracy'
  | 'what_is_circularai'
  | 'fallback'

export interface VoiceGuideContext {
  batteryId: string
  soh: number
  tempC: number
  evaluation: DecisionOutput
  lang: Lang
}

export interface VoiceLike {
  name: string
  lang: string
  localService?: boolean
  voiceURI?: string
  default?: boolean
}

const FEMALE_TIEBREAK_NAMES = [
  'swara',
  'neerja',
  'lekha',
  'heera',
  'kalpana',
  'veena',
]

/**
 * Extracts a short human-friendly number from IDs like "IND-EVB-2045" -> "2045".
 */
export function shortBatteryNumber(batteryId: string): string {
  const match = batteryId.match(/([0-9]+)\s*$/)
  if (match) return match[1]
  const parts = batteryId.split('-')
  return parts[parts.length - 1] || batteryId
}

/**
 * Splits spoken text into sentences at '.', '!', '?', or Devanagari '।'
 * without splitting decimal numbers (e.g. 3.84 or 0.23).
 */
export function splitIntoSentences(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (!normalized) return []
  return normalized
    .replace(/([.!?।])(?=\s|$)/g, '$1\n')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
}

function splitLongPiece(piece: string, maxLen: number): string[] {
  if (piece.length <= maxLen) return [piece]
  const out: string[] = []
  const commaParts = piece.split(/,\s+/)
  let buf = ''
  for (let i = 0; i < commaParts.length; i++) {
    const seg = i < commaParts.length - 1 ? `${commaParts[i]},` : commaParts[i]
    if (seg.length > maxLen) {
      if (buf) {
        out.push(buf)
        buf = ''
      }
      const words = seg.split(/\s+/)
      let wBuf = ''
      for (const word of words) {
        const cand = wBuf ? `${wBuf} ${word}` : word
        if (cand.length <= maxLen) {
          wBuf = cand
        } else {
          if (wBuf) out.push(wBuf)
          wBuf = word
        }
      }
      if (wBuf) out.push(wBuf)
    } else {
      const cand = buf ? `${buf} ${seg}` : seg
      if (cand.length <= maxLen) {
        buf = cand
      } else {
        if (buf) out.push(buf)
        buf = seg
      }
    }
  }
  if (buf) out.push(buf)
  return out
}

/**
 * Splits text into sentences and merges them into chunks up to maxLen (default 180 chars)
 * at sentence or comma boundaries so all chunks can be queued together without gaps.
 */
export function chunkForSpeech(text: string, maxLen = 180): string[] {
  const sentences = splitIntoSentences(text)
  if (sentences.length === 0) return []

  const chunks: string[] = []
  let current = ''

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current)
        current = ''
      }
      const sub = splitLongPiece(sentence, maxLen)
      for (const s of sub) {
        chunks.push(s)
      }
      continue
    }

    const combined = current ? `${current} ${sentence}` : sentence
    if (combined.length <= maxLen) {
      current = combined
    } else {
      if (current) chunks.push(current)
      current = sentence
    }
  }

  if (current) chunks.push(current)
  return chunks
}

function getLocaleRank(voiceLang: string, targetLang: Lang): number {
  const l = (voiceLang || '').toLowerCase()
  if (targetLang === 'hi') {
    if (l === 'hi-in') return 0
    if (l.startsWith('hi')) return 1
    return 99
  }
  if (l === 'en-in') return 0
  if (l === 'en-us') return 1
  if (l.startsWith('en')) return 2
  return 99
}

function getQualityRank(voice: VoiceLike): number {
  const name = (voice.name || '').toLowerCase()
  if (name.includes('natural') || name.includes('neural') || name.includes('online')) {
    return 0
  }
  if (name.includes('google')) {
    return 1
  }
  if (
    (name.includes('enhanced') || name.includes('premium')) &&
    voice.localService !== false
  ) {
    return 2
  }
  return 3
}

function getFemaleTieBreakRank(voice: VoiceLike): number {
  const name = (voice.name || '').toLowerCase()
  return FEMALE_TIEBREAK_NAMES.some((n) => name.includes(n)) ? 0 : 1
}

/**
 * Ranks available voices for the chosen language:
 * 1. Exact locale match (hi-IN; en-IN then en-US then en*)
 * 2. Quality tier: Natural/Neural/Online > Google > Enhanced/Premium local > others
 * 3. Female names (Swara, Neerja, Lekha, Heera, Kalpana, Veena) only as tie-break
 */
export function rankVoices<T extends VoiceLike>(voices: T[], lang: Lang): T[] {
  const matching = voices.filter((v) => getLocaleRank(v.lang, lang) < 99)
  return [...matching].sort((a, b) => {
    const locDiff = getLocaleRank(a.lang, lang) - getLocaleRank(b.lang, lang)
    if (locDiff !== 0) return locDiff

    const qualDiff = getQualityRank(a) - getQualityRank(b)
    if (qualDiff !== 0) return qualDiff

    const femDiff = getFemaleTieBreakRank(a) - getFemaleTieBreakRank(b)
    if (femDiff !== 0) return femDiff

    return (a.name || '').localeCompare(b.name || '')
  })
}

function getDecisionMeaning(decision: LifecycleDecision, lang: Lang): string {
  if (lang === 'hi') {
    switch (decision) {
      case 'CONTINUE_EV':
        return 'यह बैटरी इलेक्ट्रिक गाड़ी में ही चलाने लायक है।'
      case 'SECOND_LIFE':
        return 'इसे सोलर या बैकअप स्टोरेज में दोबारा इस्तेमाल किया जा सकता है।'
      case 'REPAIR':
        return 'दोबारा उपयोग से पहले इसकी सर्विस या मरम्मत ज़रूरी है।'
      case 'RECYCLE':
        return 'इसे तुरंत अधिकृत रीसायकल केंद्र भेजना चाहिए।'
      case 'TEST_REQUIRED':
        return 'अंतिम फैसला करने से पहले वर्कशॉप में क्षमता जांच ज़रूरी है।'
    }
  }
  switch (decision) {
    case 'CONTINUE_EV':
      return 'This battery can stay in electric vehicle service.'
    case 'SECOND_LIFE':
      return 'This battery is suited for stationary solar or backup storage.'
    case 'REPAIR':
      return 'This battery needs module or sensor repair before reuse.'
    case 'RECYCLE':
      return 'This battery should go directly to authorized recycling.'
    case 'TEST_REQUIRED':
      return 'A physical workshop capacity test is needed before choosing a route.'
  }
}

function getHealthImpression(decision: LifecycleDecision, lang: Lang): string {
  if (lang === 'hi') {
    switch (decision) {
      case 'CONTINUE_EV':
        return 'यह गाड़ी चलाने के लिए काफी अच्छी हालत में है।'
      case 'SECOND_LIFE':
        return 'यह गाड़ी के लिए थोड़ी कम है, पर दूसरे काम के लिए अभी अच्छी है।'
      case 'REPAIR':
        return 'इसकी सेहत ठीक है, बस एक हिस्से की मरम्मत की ज़रूरत है।'
      case 'RECYCLE':
        return 'इसकी सेहत या सुरक्षा स्थिति अब उपयोग के लायक नहीं है।'
      case 'TEST_REQUIRED':
        return 'इसकी सेहत बिल्कुल सीमा के पास है, इसलिए पक्का अनुमान लगाना मुश्किल है।'
    }
  }
  switch (decision) {
    case 'CONTINUE_EV':
      return "That's strong enough for everyday driving."
    case 'SECOND_LIFE':
      return "That's a bit weak for a car, but still in good shape."
    case 'REPAIR':
      return 'The cells look decent, though there is a fixable fault.'
    case 'RECYCLE':
      return 'Either the health is too low or a safety limit was crossed.'
    case 'TEST_REQUIRED':
      return "That sits right on a boundary, so we can't be sure from quick data alone."
  }
}

function getSpokenAdvice(decision: LifecycleDecision, lang: Lang): string {
  if (lang === 'hi') {
    switch (decision) {
      case 'CONTINUE_EV':
        return 'हमारी सलाह है कि इसे इलेक्ट्रिक गाड़ी में ही चलाते रहें।'
      case 'SECOND_LIFE':
        return 'हमारी सलाह है कि इसे सोलर या बैकअप स्टोरेज में इस्तेमाल करें।'
      case 'REPAIR':
        return 'हमारी सलाह है कि दोबारा लगाने से पहले इसकी मरम्मत कराएं।'
      case 'RECYCLE':
        return 'हमारी सलाह है कि इसे तुरंत सुरक्षित रीसायकल के लिए भेजें।'
      case 'TEST_REQUIRED':
        return 'हमारी सलाह है कि कोई फैसला लेने से पहले वर्कशॉप में क्षमता जांच कराएं।'
    }
  }
  switch (decision) {
    case 'CONTINUE_EV':
      return 'Our advice is to keep it in the vehicle.'
    case 'SECOND_LIFE':
      return 'Our advice is to reuse it for solar or backup storage.'
    case 'REPAIR':
      return 'Our advice is to repair the faulty module before reusing it.'
    case 'RECYCLE':
      return 'Our advice is to send it straight for recycling.'
    case 'TEST_REQUIRED':
      return 'Our advice is to run a workshop capacity test before routing it.'
  }
}

/**
 * Builds both the warm conversational SPOKEN script (no symbols/jargon/full ID)
 * and the detailed on-screen CAPTION text.
 */
export function buildExplanationPair(ctx: VoiceGuideContext): {
  spoken: string
  caption: string
} {
  const { batteryId, soh, evaluation, lang } = ctx
  const [sohLow, sohHigh] = evaluation.sohInterval
  const verdictLabel = UI_STRINGS[lang].verdictLabels[evaluation.decision]
  const meaning = getDecisionMeaning(evaluation.decision, lang)

  const shortNum = shortBatteryNumber(batteryId)
  const sohRound = Math.round(soh)
  const certaintyRound = Math.round(evaluation.certainty)
  const rulRound = Math.round(evaluation.estimatedRulMonths)

  if (lang === 'hi') {
    const captionSafety = evaluation.triggeredSafetySignal
      ? `सुरक्षा जांच में ${evaluation.triggeredSafetySignal} के कारण खतरा मिला, इसलिए दोबारा उपयोग रोक दिया गया है।`
      : 'सुरक्षा जांच पास हो गई है और कोई तुरंत खतरा नहीं मिला।'
    const captionRul =
      evaluation.decision === 'RECYCLE'
        ? 'सुरक्षा या सेहत के कारण आगे की सेवा अवधि लागू नहीं होती (डेमो अनुमान 0 महीने)।'
        : `बची हुई जीवन अवधि का डेमो अनुमान लगभग ${evaluation.estimatedRulMonths} महीने है (${evaluation.rulRangeMonths[0]}–${evaluation.rulRangeMonths[1]} महीने)।`

    const caption = [
      `बैटरी ${batteryId}: सेहत ${soh}% (±${evaluation.sohUncertaintyPts}, दायरा ${sohLow}–${sohHigh}%)।`,
      captionSafety,
      `सलाह: ${verdictLabel}। ${meaning}`,
      `भरोसा: ${evaluation.certainty}%।`,
      captionRul,
      'यह एक सैंपल डेमो बैटरी है, असली फील्ड डेटा नहीं।',
    ].join(' ')

    const spokenSafety = evaluation.triggeredSafetySignal
      ? 'सुरक्षा जांच में चेतावनी मिली है, इसलिए इसे दोबारा इस्तेमाल नहीं किया जा सकता।'
      : 'सुरक्षा जांच पूरी तरह पास है और कोई खतरा नहीं है।'
    const spokenRul =
      evaluation.decision === 'RECYCLE'
        ? 'सुरक्षा की वजह से इसकी आगे की उम्र लागू नहीं होती, और यह सिर्फ एक डेमो अनुमान है।'
        : `यह लगभग ${rulRound} महीने चल सकती है, लेकिन यह सिर्फ एक डेमो अनुमान है।`

    const spoken = [
      `नमस्ते! यह बैटरी नंबर ${shortNum} है।`,
      `इसकी सेहत लगभग ${sohRound} प्रतिशत है।`,
      getHealthImpression(evaluation.decision, 'hi'),
      spokenSafety,
      getSpokenAdvice(evaluation.decision, 'hi'),
      `इस फैसले पर करीब ${certaintyRound} प्रतिशत भरोसा है।`,
      spokenRul,
      'ध्यान दें कि यह एक सैंपल बैटरी है, असली फील्ड डेटा नहीं।',
      'अगर कोई सवाल हो, तो नीचे से चुनें या पूछें!',
    ].join(' ')

    return { spoken, caption }
  }

  const captionSafety = evaluation.triggeredSafetySignal
    ? `Safety gate triggered on ${evaluation.triggeredSafetySignal}, blocking all reuse.`
    : 'Safety gate passed with no safety limits exceeded.'
  const captionRul =
    evaluation.decision === 'RECYCLE'
      ? 'Remaining useful life is not applicable for reuse (demo estimate 0 months).'
      : `Estimated remaining life is ${evaluation.estimatedRulMonths} months (${evaluation.rulRangeMonths[0]}–${evaluation.rulRangeMonths[1]} months, demo estimate).`

  const caption = [
    `Battery ${batteryId}: SoH ${soh}% (±${evaluation.sohUncertaintyPts}, range ${sohLow}–${sohHigh}%).`,
    captionSafety,
    `Recommendation: ${verdictLabel}. ${meaning}`,
    `Certainty: ${evaluation.certainty}%.`,
    captionRul,
    'Sample battery for demonstration, not live field telemetry.',
  ].join(' ')

  const spokenSafety = evaluation.triggeredSafetySignal
    ? 'The safety check flagged a warning, so we cannot reuse this pack.'
    : 'The safety check passed, with no heat or fault risk.'
  const spokenRul =
    evaluation.decision === 'RECYCLE'
      ? 'Because it is going for recycling, remaining life does not apply, and that is only a demo estimate.'
      : `It could last around ${rulRound} months, though that is only a demo estimate.`

  const spoken = [
    `Hi! This is battery number ${shortNum}.`,
    `Its health is about ${sohRound} percent.`,
    getHealthImpression(evaluation.decision, 'en'),
    spokenSafety,
    getSpokenAdvice(evaluation.decision, 'en'),
    `We're about ${certaintyRound} percent sure about this choice.`,
    spokenRul,
    'Please note this is a sample battery for demonstration, not live field data.',
    'If you have any questions, just pick one below or ask me!',
  ].join(' ')

  return { spoken, caption }
}

export function buildSpokenExplanation(ctx: VoiceGuideContext): string {
  return buildExplanationPair(ctx).spoken
}

/**
 * Deterministic keyword and phrase intent matcher supporting English,
 * Hindi (Devanagari), and Roman Hindi / Hinglish.
 */
export function matchVoiceIntent(rawQuery: string): VoiceIntent {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return 'fallback'

  if (
    /circular\s*ai|what is this app|what does this do|about this system/.test(q) ||
    /सर्कुलर\s*एआई|circularai क्या है|यह सिस्टम क्या है|यह ऐप क्या/.test(q) ||
    /circularai kya|ye app kya|yeh system kya/.test(q)
  ) {
    return 'what_is_circularai'
  }

  if (
    /accura|mae|rmse|unsafe rate|validation|how good|reliable|error rate|nasa/.test(q) &&
    !/real data|sample|field/.test(q)
  ) {
    return 'accuracy'
  }
  if (
    /कितना सटीक|सटीकता|गलती|एक्यूरेसी|सही कितना/.test(q) ||
    /kitna sahi|kitna accurate|accuracy|kitni galti/.test(q)
  ) {
    return 'accuracy'
  }

  if (
    /real data|sample|simulated|field data|fake|live data|nasa data/.test(q) ||
    /असली डेटा|सैंपल|नकली|फील्ड डेटा|असली है/.test(q) ||
    /asli data|real hai|sample hai|field data/.test(q)
  ) {
    return 'real_data'
  }

  if (
    /back in a car|in a car|back in ev|drive|vehicle|car again|stay in ev/.test(q) ||
    /गाड़ी में|कार में|वाहन में|ईवी में/.test(q) ||
    /gadi me|gaadi me|car me|ev me/.test(q)
  ) {
    return 'back_in_car'
  }

  if (
    /safe|safety|danger|fire|thermal|hazard|temp|override|risk/.test(q) ||
    /सुरक्षित|सुरक्षा|खतरा|आग|तापमान/.test(q) ||
    /surakshit|suraksha|khatra|safe hai|safety gate/.test(q)
  ) {
    return 'is_safe'
  }

  if (
    /test required|why test|workshop test|capacity test|bench test|defer/.test(q) ||
    /क्षमता जांच|जांच क्यों|टेस्ट क्यों|टेस्ट ज़रूरी/.test(q) ||
    /test kyun|jaanch kyun|test required kya/.test(q)
  ) {
    return 'test_required'
  }

  if (
    /how sure|certain|confidence|trust|bharosa|uncertainty|interval/.test(q) ||
    /कितना भरोसा|विश्वास|निश्चित|अनिश्चितता/.test(q) ||
    /kitna bharosa|bharosa|kaise bharosa/.test(q)
  ) {
    return 'how_sure'
  }

  if (
    /what is soh|state of health|what does soh|health mean|soh mean/.test(q) ||
    /एसओएच क्या|सेहत क्या|soh क्या/.test(q) ||
    /soh kya|sehat kya/.test(q)
  ) {
    return 'what_is_soh'
  }

  if (
    /how long|last|months|rul|remaining life|lifetime|lifespan/.test(q) ||
    /कितने दिन|कितने महीने|कब तक|जीवन अवधि|कितना चलेगी/.test(q) ||
    /kitne din|kitne mahine|kab tak|kitna chalegi/.test(q)
  ) {
    return 'how_long'
  }

  if (
    /what next|what should we do|next step|action|do now/.test(q) ||
    /आगे क्या|अब क्या करें|अगला कदम/.test(q) ||
    /aage kya|ab kya kare|kya karna/.test(q)
  ) {
    return 'what_next'
  }

  if (
    /why this|why route|why decision|why recommend|explain|reason|kaise|kyun/.test(q) ||
    /यह रास्ता क्यों|क्यों चुना|कैसे तय|कारण/.test(q) ||
    /kyun|kaise|ye route|yeh rasta/.test(q)
  ) {
    return 'why_route'
  }

  return 'fallback'
}

/**
 * Generates deterministic, passport-grounded answers:
 * `text` for the detailed on-screen caption, and `spokenText` in a warm conversational voice.
 */
export function answerVoiceQuestion(
  query: string,
  ctx: VoiceGuideContext
): { intent: VoiceIntent; text: string; spokenText: string } {
  const intent = matchVoiceIntent(query)
  const { batteryId, soh, tempC, evaluation, lang } = ctx
  const [sohLow, sohHigh] = evaluation.sohInterval
  const verdictLabel = UI_STRINGS[lang].verdictLabels[evaluation.decision]

  const shortNum = shortBatteryNumber(batteryId)
  const sohRound = Math.round(soh)
  const tempRound = Math.round(tempC)
  const certaintyRound = Math.round(evaluation.certainty)
  const rulRound = Math.round(evaluation.estimatedRulMonths)

  const mae = resultsV4.pooled_nested_lobo.ridge.soh_mae_pts
  const unsafePct = resultsV4.pooled_nested_lobo.ridge.unsafe_pct
  const unsafeCount = resultsV4.pooled_nested_lobo.ridge.unsafe_count
  const totalCycles = resultsV4.pooled_nested_lobo.ridge.n
  const deferralPct = resultsV4.pooled_nested_lobo.ridge.test_required_pct
  const totalCells = resultsV4.dataset.cells
  const unseenMae = resultsV4.leave_one_condition_out.overall_no_ood.soh_mae_pts
  const unseenUnsafePct = resultsV4.leave_one_condition_out.overall_no_ood.unsafe_pct

  if (lang === 'hi') {
    switch (intent) {
      case 'why_route':
        return {
          intent,
          text: evaluation.triggeredSafetySignal
            ? `बैटरी ${batteryId} को ${verdictLabel} इसलिए मिला क्योंकि सुरक्षा नियम (${evaluation.triggeredSafetySignal}) ने खतरा पकड़ा।`
            : `बैटरी ${batteryId} की सेहत ${soh}% (${sohLow}–${sohHigh}%) और डेटा स्तर ${evaluation.dataTier} है, इसलिए कम जोखिम वाला रास्ता "${verdictLabel}" चुना गया।`,
          spokenText: evaluation.triggeredSafetySignal
            ? `बैटरी नंबर ${shortNum} को रीसायकल के लिए इसलिए भेजा गया है क्योंकि सुरक्षा जांच में खतरा मिला।`
            : `बैटरी नंबर ${shortNum} की सेहत करीब ${sohRound} प्रतिशत है। इसी सेहत और डेटा के आधार पर "${verdictLabel}" सबसे सुरक्षित रास्ता है।`,
        }
      case 'is_safe':
        return {
          intent,
          text: evaluation.triggeredSafetySignal
            ? `नहीं, यह सुरक्षित नहीं है। सुरक्षा गेट ${evaluation.triggeredSafetySignal} पर ट्रिगर हुआ (तापमान ${tempC}°C, सीमा ${THRESHOLDS.DEFAULT.criticalTempC}°C), इसलिए दोबारा उपयोग बंद है।`
            : `हाँ, सुरक्षा गेट पास है। तापमान ${tempC}°C है, जो ${THRESHOLDS.DEFAULT.criticalTempC}°C की सीमा से नीचे है, और कोई सुरक्षा सिग्नल ट्रिगर नहीं हुआ।`,
          spokenText: evaluation.triggeredSafetySignal
            ? `नहीं, यह अभी सुरक्षित नहीं है। इसका तापमान करीब ${tempRound} डिग्री है और सुरक्षा नियम ने इसे रोक दिया है।`
            : `हाँ, सुरक्षा जांच पास है। तापमान करीब ${tempRound} डिग्री है, जो सुरक्षित सीमा के अंदर है।`,
        }
      case 'how_sure':
        return {
          intent,
          text: `सिस्टम का भरोसा ${evaluation.certainty}% है। सेहत ${soh}% है जिसमें ±${evaluation.sohUncertaintyPts} अंकों की अनिश्चितता (${sohLow}–${sohHigh}%) शामिल है।`,
          spokenText: `इस फैसले पर हमारा भरोसा करीब ${certaintyRound} प्रतिशत है, क्योंकि सेहत लगभग ${sohRound} प्रतिशत मापी गई है।`,
        }
      case 'what_is_soh':
        return {
          intent,
          text: `एसओएच (State of Health) का मतलब है कि नई बैटरी की तुलना में अभी कितनी क्षमता बची है। इस बैटरी की सेहत ${soh}% है (${THRESHOLDS.DEFAULT.continueEvMinSoh}%+ गाड़ी के लिए, ${THRESHOLDS.DEFAULT.secondLifeMinSoh}–${THRESHOLDS.DEFAULT.continueEvMinSoh}% दूसरे उपयोग के लिए, ${THRESHOLDS.DEFAULT.secondLifeMinSoh}% से कम रीसायकल)।`,
          spokenText: `सेहत का मतलब है कि नई बैटरी के मुकाबले इसमें अभी कितनी ताकत बची है। इस बैटरी की सेहत लगभग ${sohRound} प्रतिशत है।`,
        }
      case 'test_required':
        return {
          intent,
          text: `"जांच ज़रूरी है" का मतलब है कि सेहत का दायरा (${sohLow}–${sohHigh}%) सीमा को छू रहा है और गलत फैसले का जोखिम ज़्यादा है। इसलिए वर्कशॉप में असली क्षमता जांच के बाद ही रास्ता तय होगा।`,
          spokenText:
            'जांच ज़रूरी का मतलब है कि बैटरी की सेहत बिल्कुल सीमा के पास है। गलत फैसले से बचने के लिए पहले वर्कशॉप में जांच करना बेहतर है।',
        }
      case 'what_next':
        return {
          intent,
          text:
            evaluation.decision === 'CONTINUE_EV'
              ? `अगला कदम: ${batteryId} को गाड़ी में चलाते रहें और नियमित जांच जारी रखें।`
              : evaluation.decision === 'SECOND_LIFE'
                ? `अगला कदम: ${batteryId} को सोलर या बैकअप स्टोरेज में लगाने के लिए भेजें।`
                : evaluation.decision === 'REPAIR'
                  ? `अगला कदम: ${batteryId} की मॉड्यूल/बीएमएस सर्विस कराएं और फिर दोबारा जांचें।`
                  : evaluation.decision === 'RECYCLE'
                    ? `अगला कदम: ${batteryId} को सुरक्षित अलग रखें और अधिकृत रीसायकल केंद्र भेजें।`
                    : `अगला कदम: ${batteryId} का वर्कशॉप में लोड/क्षमता टेस्ट कराएं और नया परिणाम दर्ज करें।`,
          spokenText: getSpokenAdvice(evaluation.decision, 'hi'),
        }
      case 'how_long':
        return {
          intent,
          text:
            evaluation.decision === 'RECYCLE'
              ? 'यह बैटरी रीसायकल के लिए है, इसलिए आगे चलने की अवधि लागू नहीं होती (डेमो अनुमान 0 महीने)।'
              : `बची हुई जीवन अवधि का डेमो अनुमान लगभग ${evaluation.estimatedRulMonths} महीने है (${evaluation.rulRangeMonths[0]}–${evaluation.rulRangeMonths[1]} महीने)। यह केवल एक डेमो अनुमान है।`,
          spokenText:
            evaluation.decision === 'RECYCLE'
              ? 'यह बैटरी रीसायकल के लिए है, इसलिए आगे की उम्र लागू नहीं होती। यह सिर्फ एक डेमो अनुमान है।'
              : `यह बैटरी करीब ${rulRound} महीने और चल सकती है, लेकिन ध्यान रहे यह सिर्फ एक डेमो अनुमान है।`,
        }
      case 'back_in_car':
        return {
          intent,
          text:
            evaluation.decision === 'CONTINUE_EV'
              ? `हाँ, सेहत ${soh}% (${THRESHOLDS.DEFAULT.continueEvMinSoh}% सीमा से ऊपर) और सुरक्षा जांच पास होने के कारण यह गाड़ी में रह सकती है।`
              : `नहीं, अभी इसे गाड़ी में वापस नहीं लगाना चाहिए। गाड़ी में रखने के लिए कम से कम ${THRESHOLDS.DEFAULT.continueEvMinSoh}% सेहत और पास सुरक्षा जांच ज़रूरी है; इसकी सलाह "${verdictLabel}" है।`,
          spokenText:
            evaluation.decision === 'CONTINUE_EV'
              ? `हाँ, इसकी सेहत करीब ${sohRound} प्रतिशत है और सुरक्षा जांच पास है, इसलिए यह गाड़ी में रह सकती है।`
              : `नहीं, इसे अभी गाड़ी में वापस नहीं लगाना चाहिए। गाड़ी के लिए कम से कम ${THRESHOLDS.DEFAULT.continueEvMinSoh} प्रतिशत सेहत ज़रूरी है।`,
        }
      case 'real_data':
        return {
          intent,
          text: `यह बैटरी (${batteryId}) एक सैंपल डेमो बैटरी है। हमारा मॉडल नासा (NASA) के ${totalCells} लैब सेल (${totalCycles} चक्र) पर परखा गया है, अभी असली भारतीय फील्ड डेटा पर नहीं।`,
          spokenText: `यह बैटरी नंबर ${shortNum} एक सैंपल बैटरी है। हमारा मॉडल नासा के ${totalCells} लैब सेल और ${totalCycles} चक्र पर परखा गया है, असली भारतीय फील्ड डेटा पर अभी नहीं।`,
        }
      case 'accuracy':
        return {
          intent,
          text: `नासा लैब डेटा (${totalCells} सेल, ${totalCycles} चक्र) पर सेहत की औसत त्रुटि ${mae} अंक, असुरक्षित गलती ${unsafePct}% (${totalCycles} में ${unsafeCount}), और जांच-सलाह दर ${deferralPct}% रही। अनदेखे तापमान पर त्रुटि ${unseenMae} अंक और असुरक्षित दर ${unseenUnsafePct}% है।`,
          spokenText: `नासा के ${totalCells} लैब सेल और ${totalCycles} चक्र पर औसत गलती ${mae} अंक रही, और असुरक्षित गलती ${unsafePct} प्रतिशत रही। नए तापमान पर गलती ${unseenMae} अंक तक जाती है।`,
        }
      case 'what_is_circularai':
        return {
          intent,
          text: 'CircularAI एक निर्णय-सहायता प्रोटोटाइप है जो सुरक्षा को सबसे पहले रखकर पुरानी ईवी बैटरी को सही रास्ता (गाड़ी, दूसरा उपयोग, मरम्मत, जांच या रीसायकल) दिखाता है।',
          spokenText:
            'सर्कुलर एआई एक प्रोटोटाइप है जो सुरक्षा को सबसे पहले रखकर पुरानी इलेक्ट्रिक गाड़ी की बैटरी के लिए सही रास्ता बताता है।',
        }
      case 'fallback':
        return {
          intent,
          text: 'मैं केवल इस बैटरी के पासपोर्ट से जुड़े सवालों के जवाब दे सकता हूँ। पूछकर देखें: "यह रास्ता क्यों चुना?", "क्या यह सुरक्षित है?", या "सिस्टम कितना सटीक है?"',
          spokenText:
            'मैं केवल इस बैटरी के पासपोर्ट से जुड़े सवालों के जवाब दे सकता हूँ। आप पूछ सकते हैं: यह रास्ता क्यों चुना, क्या यह सुरक्षित है, या यह कितने दिन चलेगी?',
        }
    }
  }

  switch (intent) {
    case 'why_route':
      return {
        intent,
        text: evaluation.triggeredSafetySignal
          ? `Battery ${batteryId} received ${verdictLabel} because the safety gate triggered on ${evaluation.triggeredSafetySignal}.`
          : `Battery ${batteryId} has ${soh}% health (${sohLow}–${sohHigh}%) with ${evaluation.dataTier} data, so expected-cost routing selected ${verdictLabel}.`,
        spokenText: evaluation.triggeredSafetySignal
          ? `Battery number ${shortNum} was sent to recycling because the safety check flagged a warning.`
          : `Battery number ${shortNum} has about ${sohRound} percent health, so ${verdictLabel} is the safest, lowest-risk choice.`,
      }
    case 'is_safe':
      return {
        intent,
        text: evaluation.triggeredSafetySignal
          ? `No, it is not safe for reuse. The safety gate triggered on ${evaluation.triggeredSafetySignal} (temperature ${tempC}°C vs ${THRESHOLDS.DEFAULT.criticalTempC}°C limit).`
          : `Yes, the safety gate passed. Temperature is ${tempC}°C (below the ${THRESHOLDS.DEFAULT.criticalTempC}°C limit) and no safety signals were triggered.`,
        spokenText: evaluation.triggeredSafetySignal
          ? `No, it is not safe for reuse. Temperature is around ${tempRound} degrees Celsius and the safety check blocked reuse.`
          : `Yes, the safety check passed. Temperature is around ${tempRound} degrees Celsius, well below the ${THRESHOLDS.DEFAULT.criticalTempC} degree limit.`,
      }
    case 'how_sure':
      return {
        intent,
        text: `System certainty is ${evaluation.certainty}%. Measured health is ${soh}% with ±${evaluation.sohUncertaintyPts} points uncertainty (${sohLow}–${sohHigh}%).`,
        spokenText: `We are about ${certaintyRound} percent sure about this choice, based on a health reading around ${sohRound} percent.`,
      }
    case 'what_is_soh':
      return {
        intent,
        text: `State of Health (SoH) is remaining capacity compared to a new pack. This pack is at ${soh}% (thresholds: ${THRESHOLDS.DEFAULT.continueEvMinSoh}%+ keep in EV, ${THRESHOLDS.DEFAULT.secondLifeMinSoh}–${THRESHOLDS.DEFAULT.continueEvMinSoh}% reuse elsewhere, below ${THRESHOLDS.DEFAULT.secondLifeMinSoh}% recycle).`,
        spokenText: `Battery health means how much energy capacity is left compared to a brand new pack. This battery is at about ${sohRound} percent.`,
      }
    case 'test_required':
      return {
        intent,
        text: `Test Required means the health interval (${sohLow}–${sohHigh}%) crosses a threshold and unsafe reuse is too risky. A workshop capacity test resolves the true health before routing.`,
        spokenText:
          'Test required means the health reading sits close to a cutoff line. A quick workshop capacity test removes the guesswork before routing.',
      }
    case 'what_next':
      return {
        intent,
        text:
          evaluation.decision === 'CONTINUE_EV'
            ? `Next step: keep ${batteryId} in EV service with routine monitoring.`
            : evaluation.decision === 'SECOND_LIFE'
              ? `Next step: route ${batteryId} to stationary solar or backup storage.`
              : evaluation.decision === 'REPAIR'
                ? `Next step: send ${batteryId} for module or BMS repair, then re-test.`
                : evaluation.decision === 'RECYCLE'
                  ? `Next step: quarantine ${batteryId} and send it to authorized recycling.`
                  : `Next step: run a bench capacity test on ${batteryId} and re-evaluate.`,
        spokenText: getSpokenAdvice(evaluation.decision, 'en'),
      }
    case 'how_long':
      return {
        intent,
        text:
          evaluation.decision === 'RECYCLE'
            ? 'This battery is routed to recycling, so remaining service life is not applicable (demo estimate 0 months).'
            : `Estimated remaining life is ${evaluation.estimatedRulMonths} months (${evaluation.rulRangeMonths[0]}–${evaluation.rulRangeMonths[1]} months). This is a demo estimate.`,
        spokenText:
          evaluation.decision === 'RECYCLE'
            ? 'Because this battery is going for recycling, remaining life does not apply, and that is only a demo estimate.'
            : `It could last around ${rulRound} months, though remember that is only a demo estimate.`,
      }
    case 'back_in_car':
      return {
        intent,
        text:
          evaluation.decision === 'CONTINUE_EV'
            ? `Yes, with ${soh}% health (above ${THRESHOLDS.DEFAULT.continueEvMinSoh}%) and a passed safety check, it can stay in a vehicle.`
            : `No, it should not go back in an EV. Staying in a car requires at least ${THRESHOLDS.DEFAULT.continueEvMinSoh}% health and a passed safety check; the current route is ${verdictLabel}.`,
        spokenText:
          evaluation.decision === 'CONTINUE_EV'
            ? `Yes, with about ${sohRound} percent health and a passed safety check, it can stay in a car.`
            : `No, it should not go back in a car. Keeping a pack in a vehicle needs at least ${THRESHOLDS.DEFAULT.continueEvMinSoh} percent health.`,
      }
    case 'real_data':
      return {
        intent,
        text: `This pack (${batteryId}) is a sample battery for demonstration. The estimator is validated on ${totalCells} NASA lab cells (${totalCycles} cycles), not Indian field data yet.`,
        spokenText: `Battery number ${shortNum} is a sample battery for demonstration. Our estimator is validated on ${totalCells} NASA lab cells across ${totalCycles} cycles, not Indian field data yet.`,
      }
    case 'accuracy':
      return {
        intent,
        text: `On NASA lab data (${totalCells} cells, ${totalCycles} cycles), SoH MAE is ${mae} points, unsafe rate is ${unsafePct}% (${unsafeCount} of ${totalCycles}), and deferral rate is ${deferralPct}%. On unseen temperatures, MAE rises to ${unseenMae} points and unsafe rate is ${unseenUnsafePct}%.`,
        spokenText: `On ${totalCells} NASA lab cells across ${totalCycles} cycles, the average health error is ${mae} points, and unsafe errors were ${unsafePct} percent, or ${unsafeCount} out of ${totalCycles} cycles. On unseen temperatures, average error rises to ${unseenMae} points.`,
      }
    case 'what_is_circularai':
      return {
        intent,
        text: 'CircularAI is a safety-first EV battery triage prototype that routes retired packs to EV reuse, repair, second-life storage, workshop testing, or recycling.',
        spokenText:
          'Circular AI is a safety-first prototype that decides whether a retired electric vehicle battery should stay in a car, be repaired, move to solar storage, get tested, or be recycled.',
      }
    case 'fallback':
      return {
        intent,
        text: "I can answer questions about this battery's passport. Try asking: Why this route?, Is it safe?, or How accurate is the system?",
        spokenText:
          "I can answer questions about this battery's passport. Try asking: Why this route, Is it safe, or How accurate is the system?",
      }
  }
}
