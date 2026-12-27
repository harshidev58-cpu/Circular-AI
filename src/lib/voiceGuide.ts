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

/**
 * Builds the full spoken explanation from real engine output and thresholds.
 */
export function buildSpokenExplanation(ctx: VoiceGuideContext): string {
  const { batteryId, soh, evaluation, lang } = ctx
  const [sohLow, sohHigh] = evaluation.sohInterval
  const verdictLabel = UI_STRINGS[lang].verdictLabels[evaluation.decision]
  const meaning = getDecisionMeaning(evaluation.decision, lang)

  if (lang === 'hi') {
    const safetyPart = evaluation.triggeredSafetySignal
      ? `सुरक्षा जांच में ${evaluation.triggeredSafetySignal} के कारण खतरा मिला, इसलिए दोबारा उपयोग रोक दिया गया है।`
      : 'सुरक्षा जांच पास हो गई है और कोई तुरंत खतरा नहीं मिला।'
    const rulPart =
      evaluation.decision === 'RECYCLE'
        ? 'सुरक्षा या सेहत के कारण आगे की सेवा अवधि लागू नहीं होती (डेमो अनुमान 0 महीने)।'
        : `बची हुई जीवन अवधि का डेमो अनुमान लगभग ${evaluation.estimatedRulMonths} महीने है (${evaluation.rulRangeMonths[0]} से ${evaluation.rulRangeMonths[1]} महीने)।`

    return [
      `बैटरी आईडी ${batteryId} का विवरण।`,
      `इसकी सेहत ${soh} प्रतिशत है, जिसमें प्लस माइनस ${evaluation.sohUncertaintyPts} अंकों की अनिश्चितता है, यानी दायरा ${sohLow} से ${sohHigh} प्रतिशत है।`,
      safetyPart,
      `सिस्टम की सलाह है: ${verdictLabel}। ${meaning}`,
      `इस फैसले पर सिस्टम का भरोसा ${evaluation.certainty} प्रतिशत है।`,
      rulPart,
      'ध्यान दें: यह एक सैंपल डेमो बैटरी है, असली फील्ड डेटा नहीं।',
    ].join(' ')
  }

  const safetyPart = evaluation.triggeredSafetySignal
    ? `The safety gate triggered on ${evaluation.triggeredSafetySignal}, blocking all reuse.`
    : 'The safety gate passed with no safety limits exceeded.'
  const rulPart =
    evaluation.decision === 'RECYCLE'
      ? 'Remaining useful life is not applicable for reuse (demo estimate 0 months).'
      : `Estimated remaining life is ${evaluation.estimatedRulMonths} months (range ${evaluation.rulRangeMonths[0]} to ${evaluation.rulRangeMonths[1]} months), which is a demo estimate.`

  return [
    `Battery ${batteryId}.`,
    `Measured health is ${soh} percent, plus or minus ${evaluation.sohUncertaintyPts} points, giving a range of ${sohLow} to ${sohHigh} percent.`,
    safetyPart,
    `The recommendation is ${verdictLabel}. ${meaning}`,
    `System certainty is ${evaluation.certainty} percent.`,
    rulPart,
    'Reminder: this is a sample battery for demonstration, not live field telemetry.',
  ].join(' ')
}

/**
 * Deterministic keyword and phrase intent matcher supporting English,
 * Hindi (Devanagari), and Roman Hindi / Hinglish.
 */
export function matchVoiceIntent(rawQuery: string): VoiceIntent {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return 'fallback'

  // 1. What is CircularAI
  if (
    /circular\s*ai|what is this app|what does this do|about this system/.test(q) ||
    /सर्कुलर\s*एआई|circularai क्या है|यह सिस्टम क्या है|यह ऐप क्या/.test(q) ||
    /circularai kya|ye app kya|yeh system kya/.test(q)
  ) {
    return 'what_is_circularai'
  }

  // 2. Accuracy / validation metrics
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

  // 3. Is this real data?
  if (
    /real data|sample|simulated|field data|fake|live data|nasa data/.test(q) ||
    /असली डेटा|सैंपल|नकली|फील्ड डेटा|असली है/.test(q) ||
    /asli data|real hai|sample hai|field data/.test(q)
  ) {
    return 'real_data'
  }

  // 4. Can it go back in a car?
  if (
    /back in a car|in a car|back in ev|drive|vehicle|car again|stay in ev/.test(q) ||
    /गाड़ी में|कार में|वाहन में|ईवी में/.test(q) ||
    /gadi me|gaadi me|car me|ev me/.test(q)
  ) {
    return 'back_in_car'
  }

  // 5. Is it safe / safety gate
  if (
    /safe|safety|danger|fire|thermal|hazard|temp|override|risk/.test(q) ||
    /सुरक्षित|सुरक्षा|खतरा|आग|तापमान/.test(q) ||
    /surakshit|suraksha|khatra|safe hai|safety gate/.test(q)
  ) {
    return 'is_safe'
  }

  // 6. What does test required mean
  if (
    /test required|why test|workshop test|capacity test|bench test|defer/.test(q) ||
    /क्षमता जांच|जांच क्यों|टेस्ट क्यों|टेस्ट ज़रूरी/.test(q) ||
    /test kyun|jaanch kyun|test required kya/.test(q)
  ) {
    return 'test_required'
  }

  // 7. How sure are you / certainty
  if (
    /how sure|certain|confidence|trust|bharosa|uncertainty|interval/.test(q) ||
    /कितना भरोसा|विश्वास|निश्चित|अनिश्चितता/.test(q) ||
    /kitna bharosa|bharosa|kaise bharosa/.test(q)
  ) {
    return 'how_sure'
  }

  // 8. What is SoH
  if (
    /what is soh|state of health|what does soh|health mean|soh mean/.test(q) ||
    /एसओएच क्या|सेहत क्या|soh क्या/.test(q) ||
    /soh kya|sehat kya/.test(q)
  ) {
    return 'what_is_soh'
  }

  // 9. How long will it last (RUL)
  if (
    /how long|last|months|rul|remaining life|lifetime|lifespan/.test(q) ||
    /कितने दिन|कितने महीने|कब तक|जीवन अवधि|कितना चलेगी/.test(q) ||
    /kitne din|kitne mahine|kab tak|kitna chalegi/.test(q)
  ) {
    return 'how_long'
  }

  // 10. What should we do next
  if (
    /what next|what should we do|next step|action|do now/.test(q) ||
    /आगे क्या|अब क्या करें|अगला कदम/.test(q) ||
    /aage kya|ab kya kare|kya karna/.test(q)
  ) {
    return 'what_next'
  }

  // 11. Why this route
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
 * Generates a deterministic, passport-grounded answer for a user question.
 */
export function answerVoiceQuestion(
  query: string,
  ctx: VoiceGuideContext
): { intent: VoiceIntent; text: string } {
  const intent = matchVoiceIntent(query)
  const { batteryId, soh, tempC, evaluation, lang } = ctx
  const [sohLow, sohHigh] = evaluation.sohInterval
  const verdictLabel = UI_STRINGS[lang].verdictLabels[evaluation.decision]
  const plain = UI_STRINGS[lang]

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
        }
      case 'is_safe':
        return {
          intent,
          text: evaluation.triggeredSafetySignal
            ? `नहीं, यह सुरक्षित नहीं है। सुरक्षा गेट ${evaluation.triggeredSafetySignal} पर ट्रिगर हुआ (तापमान ${tempC}°C, सीमा ${THRESHOLDS.DEFAULT.criticalTempC}°C), इसलिए दोबारा उपयोग बंद है।`
            : `हाँ, सुरक्षा गेट पास है। तापमान ${tempC}°C है, जो ${THRESHOLDS.DEFAULT.criticalTempC}°C की सीमा से नीचे है, और कोई सुरक्षा सिग्नल ट्रिगर नहीं हुआ।`,
        }
      case 'how_sure':
        return {
          intent,
          text: `सिस्टम का भरोसा ${evaluation.certainty}% है। सेहत ${soh}% है जिसमें ±${evaluation.sohUncertaintyPts} अंकों की अनिश्चितता (${sohLow}–${sohHigh}%) शामिल है।`,
        }
      case 'what_is_soh':
        return {
          intent,
          text: `एसओएच (State of Health) का मतलब है कि नई बैटरी की तुलना में अभी कितनी क्षमता बची है। इस बैटरी की सेहत ${soh}% है (${THRESHOLDS.DEFAULT.continueEvMinSoh}%+ गाड़ी के लिए, ${THRESHOLDS.DEFAULT.secondLifeMinSoh}–${THRESHOLDS.DEFAULT.continueEvMinSoh}% दूसरे उपयोग के लिए, ${THRESHOLDS.DEFAULT.secondLifeMinSoh}% से कम रीसायकल)।`,
        }
      case 'test_required':
        return {
          intent,
          text: `"जांच ज़रूरी है" का मतलब है कि सेहत का दायरा (${sohLow}–${sohHigh}%) सीमा को छू रहा है और गलत फैसले का जोखिम ज़्यादा है। इसलिए वर्कशॉप में असली क्षमता जांच के बाद ही रास्ता तय होगा।`,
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
        }
      case 'how_long':
        return {
          intent,
          text:
            evaluation.decision === 'RECYCLE'
              ? 'यह बैटरी रीसायकल के लिए है, इसलिए आगे चलने की अवधि लागू नहीं होती (डेमो अनुमान 0 महीने)।'
              : `बची हुई जीवन अवधि का डेमो अनुमान लगभग ${evaluation.estimatedRulMonths} महीने है (${evaluation.rulRangeMonths[0]}–${evaluation.rulRangeMonths[1]} महीने)। यह केवल एक डेमो अनुमान है।`,
        }
      case 'back_in_car':
        return {
          intent,
          text:
            evaluation.decision === 'CONTINUE_EV'
              ? `हाँ, सेहत ${soh}% (${THRESHOLDS.DEFAULT.continueEvMinSoh}% सीमा से ऊपर) और सुरक्षा जांच पास होने के कारण यह गाड़ी में रह सकती है।`
              : `नहीं, अभी इसे गाड़ी में वापस नहीं लगाना चाहिए। गाड़ी में रखने के लिए कम से कम ${THRESHOLDS.DEFAULT.continueEvMinSoh}% सेहत और पास सुरक्षा जांच ज़रूरी है; इसकी सलाह "${verdictLabel}" है।`,
        }
      case 'real_data':
        return {
          intent,
          text: `यह बैटरी (${batteryId}) एक सैंपल डेमो बैटरी है। हमारा मॉडल नासा (NASA) के ${totalCells} लैब सेल (${totalCycles} चक्र) पर परखा गया है, अभी असली भारतीय फील्ड डेटा पर नहीं।`,
        }
      case 'accuracy':
        return {
          intent,
          text: `नासा लैब डेटा (${totalCells} सेल, ${totalCycles} चक्र) पर सेहत की औसत त्रुटि ${mae} अंक, असुरक्षित गलती ${unsafePct}% (${totalCycles} में ${unsafeCount}), और जांच-सलाह दर ${deferralPct}% रही। अनदेखे तापमान पर त्रुटि ${unseenMae} अंक और असुरक्षित दर ${unseenUnsafePct}% है।`,
        }
      case 'what_is_circularai':
        return {
          intent,
          text: 'CircularAI एक निर्णय-सहायता प्रोटोटाइप है जो सुरक्षा को सबसे पहले रखकर पुरानी ईवी बैटरी को सही रास्ता (गाड़ी, दूसरा उपयोग, मरम्मत, जांच या रीसायकल) दिखाता है।',
        }
      case 'fallback':
        return {
          intent,
          text: `मैं केवल इस बैटरी के पासपोर्ट से जुड़े सवालों के जवाब दे सकता हूँ। पूछकर देखें: "${plain.verdictLabels.TEST_REQUIRED === 'जांच ज़रूरी है' ? 'यह रास्ता क्यों चुना?' : ''}", "क्या यह सुरक्षित है?", या "सिस्टम कितना सटीक है?"`,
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
      }
    case 'is_safe':
      return {
        intent,
        text: evaluation.triggeredSafetySignal
          ? `No, it is not safe for reuse. The safety gate triggered on ${evaluation.triggeredSafetySignal} (temperature ${tempC}°C vs ${THRESHOLDS.DEFAULT.criticalTempC}°C limit).`
          : `Yes, the safety gate passed. Temperature is ${tempC}°C (below the ${THRESHOLDS.DEFAULT.criticalTempC}°C limit) and no safety signals were triggered.`,
      }
    case 'how_sure':
      return {
        intent,
        text: `System certainty is ${evaluation.certainty}%. Measured health is ${soh}% with ±${evaluation.sohUncertaintyPts} points uncertainty (${sohLow}–${sohHigh}%).`,
      }
    case 'what_is_soh':
      return {
        intent,
        text: `State of Health (SoH) is remaining capacity compared to a new pack. This pack is at ${soh}% (thresholds: ${THRESHOLDS.DEFAULT.continueEvMinSoh}%+ keep in EV, ${THRESHOLDS.DEFAULT.secondLifeMinSoh}–${THRESHOLDS.DEFAULT.continueEvMinSoh}% reuse elsewhere, below ${THRESHOLDS.DEFAULT.secondLifeMinSoh}% recycle).`,
      }
    case 'test_required':
      return {
        intent,
        text: `Test Required means the health interval (${sohLow}–${sohHigh}%) crosses a threshold and unsafe reuse is too risky. A workshop capacity test resolves the true health before routing.`,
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
      }
    case 'how_long':
      return {
        intent,
        text:
          evaluation.decision === 'RECYCLE'
            ? `This battery is routed to recycling, so remaining service life is not applicable (demo estimate 0 months).`
            : `Estimated remaining life is ${evaluation.estimatedRulMonths} months (${evaluation.rulRangeMonths[0]}–${evaluation.rulRangeMonths[1]} months). This is a demo estimate.`,
      }
    case 'back_in_car':
      return {
        intent,
        text:
          evaluation.decision === 'CONTINUE_EV'
            ? `Yes, with ${soh}% health (above ${THRESHOLDS.DEFAULT.continueEvMinSoh}%) and a passed safety check, it can stay in a vehicle.`
            : `No, it should not go back in an EV. Staying in a car requires at least ${THRESHOLDS.DEFAULT.continueEvMinSoh}% health and a passed safety check; the current route is ${verdictLabel}.`,
      }
    case 'real_data':
      return {
        intent,
        text: `This pack (${batteryId}) is a sample battery for demonstration. The estimator is validated on ${totalCells} NASA lab cells (${totalCycles} cycles), not Indian field data yet.`,
      }
    case 'accuracy':
      return {
        intent,
        text: `On NASA lab data (${totalCells} cells, ${totalCycles} cycles), SoH MAE is ${mae} points, unsafe rate is ${unsafePct}% (${unsafeCount} of ${totalCycles}), and deferral rate is ${deferralPct}%. On unseen temperatures, MAE rises to ${unseenMae} points and unsafe rate is ${unseenUnsafePct}%.`,
      }
    case 'what_is_circularai':
      return {
        intent,
        text: 'CircularAI is a safety-first EV battery triage prototype that routes retired packs to EV reuse, repair, second-life storage, workshop testing, or recycling.',
      }
    case 'fallback':
      return {
        intent,
        text: "I can answer questions about this battery's passport. Try asking: Why this route?, Is it safe?, or How accurate is the system?",
      }
  }
}
