// Hindi strings need native-speaker proofreading

import type { LifecycleDecision } from './decisionEngine'

export type Lang = 'en' | 'hi'

export interface PlainWordsResult {
  headline: string
  whatToDo: string
  why: string
  whatNext: string
}

export interface PlainWordsInput {
  decision: LifecycleDecision
  soh: number
  sohLow: number
  sohHigh: number
  rulMonths: number
  triggeredSafetySignal?: string
}

export const UI_STRINGS: Record<
  Lang,
  {
    inPlainWordsTitle: string
    healthMeterTitle: string
    outOf100: (soh: number) => string
    zones: {
      keepInCar: (t80: number) => string
      reuseElsewhere: (t60: number, t80: number) => string
      recycle: (t60: number) => string
    }
    technicalDetails: string
    verdictLabels: Record<LifecycleDecision, string>
    tooltips: {
      soh: { label: string; text: string }
      certainty: { label: string; text: string }
      safetyGate: { label: string; text: string }
      testRequired: { label: string; text: string }
      rul: { label: string; text: string }
    }
    demoHowToRead: {
      title: string
      step1: string
      step2: string
      step3: string
    }
  }
> = {
  en: {
    inPlainWordsTitle: 'In plain words',
    healthMeterTitle: 'Simple health meter',
    outOf100: (soh) => `${soh} out of 100`,
    zones: {
      keepInCar: (t80) => `Keep in car (${t80}+)`,
      reuseElsewhere: (t60, t80) => `Reuse elsewhere (${t60}-${t80})`,
      recycle: (t60) => `Recycle (below ${t60})`,
    },
    technicalDetails: 'Technical details',
    verdictLabels: {
      CONTINUE_EV: 'Keep in the vehicle',
      SECOND_LIFE: 'Reuse for solar or backup',
      REPAIR: 'Repair before reuse',
      RECYCLE: 'Send for recycling now',
      TEST_REQUIRED: 'Run a physical check first',
    },
    tooltips: {
      soh: {
        label: 'SoH',
        text: 'State of Health: how much energy capacity remains compared to a new battery.',
      },
      certainty: {
        label: 'Certainty',
        text: 'How confident the engine is that the true health falls inside this decision band.',
      },
      safetyGate: {
        label: 'Safety gate',
        text: 'A strict first check for heat or fault signals that blocks reuse.',
      },
      testRequired: {
        label: 'Test required',
        text: 'Readings are too close to a boundary, so a workshop load test is needed.',
      },
      rul: {
        label: 'RUL (demo estimate)',
        text: 'Rough months of remaining life based on past wear; for demo only.',
      },
    },
    demoHowToRead: {
      title: 'How to read this',
      step1: '1. Scan',
      step2: '2. See the verdict',
      step3: '3. Ask why',
    },
  },
  hi: {
    inPlainWordsTitle: 'सरल शब्दों में',
    healthMeterTitle: 'बैटरी सेहत मीटर',
    outOf100: (soh) => `100 में से ${soh}`,
    zones: {
      keepInCar: (t80) => `गाड़ी में रखें (${t80}+)`,
      reuseElsewhere: (t60, t80) => `कहीं और उपयोग (${t60}-${t80})`,
      recycle: (t60) => `रीसायकल करें (${t60} से कम)`,
    },
    technicalDetails: 'तकनीकी जानकारी',
    verdictLabels: {
      CONTINUE_EV: 'गाड़ी में उपयोग जारी रखें',
      SECOND_LIFE: 'सोलर या बैकअप में लगाएं',
      REPAIR: 'मरम्मत के बाद उपयोग करें',
      RECYCLE: 'अभी रीसायकल के लिए भेजें',
      TEST_REQUIRED: 'पहले भौतिक जांच कराएं',
    },
    tooltips: {
      soh: {
        label: 'SoH',
        text: 'बैटरी सेहत: नई बैटरी की तुलना में अभी कितनी क्षमता बची है।',
      },
      certainty: {
        label: 'भरोसा (Certainty)',
        text: 'सिस्टम को कितना विश्वास है कि बैटरी इसी श्रेणी में आती है।',
      },
      safetyGate: {
        label: 'सुरक्षा जांच',
        text: 'पहला सख्त नियम जो ज़्यादा गर्मी या खराबी पर दोबारा उपयोग रोकता है।',
      },
      testRequired: {
        label: 'जांच ज़रूरी',
        text: 'रीडिंग सीमा के बहुत करीब है, इसलिए वर्कशॉप टेस्ट ज़रूरी है।',
      },
      rul: {
        label: 'बाकी उम्र (डेमो अनुमान)',
        text: 'पिछली घिसावट के आधार पर बचे महीनों का अनुमान; केवल डेमो के लिए।',
      },
    },
    demoHowToRead: {
      title: 'इसे कैसे पढ़ें',
      step1: '1. स्कैन करें',
      step2: '2. फैसला देखें',
      step3: '3. कारण पूछें',
    },
  },
}

export function buildPlainWords(input: PlainWordsInput, lang: Lang): PlainWordsResult {
  const { decision, soh, sohLow, sohHigh, rulMonths, triggeredSafetySignal } = input
  const headline = UI_STRINGS[lang].verdictLabels[decision]

  if (lang === 'hi') {
    switch (decision) {
      case 'CONTINUE_EV':
        return {
          headline,
          whatToDo: 'इस बैटरी को इलेक्ट्रिक गाड़ी में ही चलाते रहें।',
          why: `सेहत ${soh}% (${sohLow}–${sohHigh}%) है और सुरक्षा जांच पास है।`,
          whatNext: `नियमित जांच के साथ लगभग ${rulMonths} महीने और चल सकती है।`,
        }
      case 'SECOND_LIFE':
        return {
          headline,
          whatToDo: 'इस बैटरी को सोलर या बैकअप स्टोरेज में लगाएं।',
          why: `सेहत ${soh}% (${sohLow}–${sohHigh}%) है और कोई सुरक्षा खतरा नहीं है।`,
          whatNext: `हल्के लोड पर लगभग ${rulMonths} महीने अतिरिक्त सेवा दे सकती है।`,
        }
      case 'REPAIR':
        return {
          headline,
          whatToDo: 'दोबारा लगाने से पहले इस बैटरी की सर्विस कराएं।',
          why: `सेहत ${soh}% है, पर एक ठीक होने लायक खराबी मिली है।`,
          whatNext: 'मॉड्यूल या बीएमएस ठीक करके दोबारा जांच करें।',
        }
      case 'RECYCLE':
        return {
          headline,
          whatToDo: 'इस बैटरी को तुरंत रीसायकल केंद्र भेजें।',
          why: triggeredSafetySignal
            ? `सुरक्षा नियम (${triggeredSafetySignal}) ने खतरा पकड़ा, इसलिए उपयोग बंद है।`
            : `सेहत ${soh}% है, जो सुरक्षित दोबारा उपयोग सीमा से कम है।`,
          whatNext: 'पैक को सुरक्षित अलग करें और धातु रिकवरी के लिए भेजें।',
        }
      case 'TEST_REQUIRED':
        return {
          headline,
          whatToDo: 'कोई फैसला लेने से पहले वर्कशॉप में क्षमता जांच कराएं।',
          why: `सेहत का दायरा ${sohLow}–${sohHigh}% सीमा को छू रहा है।`,
          whatNext: 'भौतिक लोड टेस्ट के बाद सही रास्ता तय होगा।',
        }
    }
  }

  switch (decision) {
    case 'CONTINUE_EV':
      return {
        headline,
        whatToDo: 'Keep this battery pack in electric vehicle service.',
        why: `Health is ${soh}% (${sohLow}–${sohHigh}%) and the safety check passed.`,
        whatNext: `Continue normal monitoring for about ${rulMonths} estimated months.`,
      }
    case 'SECOND_LIFE':
      return {
        headline,
        whatToDo: 'Move this battery to stationary solar or backup storage.',
        why: `Health is ${soh}% (${sohLow}–${sohHigh}%) with all safety checks passed.`,
        whatNext: `Match it to light stationary duty for roughly ${rulMonths} months.`,
      }
    case 'REPAIR':
      return {
        headline,
        whatToDo: 'Send this battery for module or sensor repair first.',
        why: `Health is ${soh}% (${sohLow}–${sohHigh}%) with a serviceable fault.`,
        whatNext: 'Fix the flagged module and re-test before redeployment.',
      }
    case 'RECYCLE':
      return {
        headline,
        whatToDo: 'Send this battery directly to authorized material recycling.',
        why: triggeredSafetySignal
          ? `The safety check (${triggeredSafetySignal}) blocked reuse immediately.`
          : `Health is ${soh}%, below the safe reuse cutoff.`,
        whatNext: 'Quarantine the pack and schedule certified material recovery.',
      }
    case 'TEST_REQUIRED':
      return {
        headline,
        whatToDo: 'Run a physical workshop capacity test before routing.',
        why: `Health range ${sohLow}–${sohHigh}% crosses a decision boundary.`,
        whatNext: 'Confirm true capacity on a bench tester, then re-evaluate.',
      }
  }
}

export interface VoiceGuideUIStrings {
  panelTitle: string
  replayBtn: string
  stopBtn: string
  autoExplainLabel: string
  voiceLabel: string
  tapBanner: string
  askBtn: string
  inputPlaceholder: string
  micStart: string
  micStop: string
  micNote: string
  micDenied: string
  micNoSpeech: string
  captionLabel: string
  emptyCaption: string
  noVoiceWarning: string
  speakingStatus: string
  chips: Array<{ id: string; label: string; query: string }>
}

export const VOICE_GUIDE_STRINGS: Record<Lang, VoiceGuideUIStrings> = {
  en: {
    panelTitle: 'Voice guide (rule-based, answers only from the passport)',
    replayBtn: 'Replay',
    stopBtn: 'Stop',
    autoExplainLabel: 'Auto-explain',
    voiceLabel: 'Voice',
    tapBanner: 'Tap anywhere to hear the explanation',
    askBtn: 'Ask',
    inputPlaceholder: 'Ask about this battery (e.g. "Is it safe?" or "Why this route?")',
    micStart: 'Speak question',
    micStop: 'Listening...',
    micNote: 'Note: browser speech recognition may require an internet connection.',
    micDenied: 'Microphone permission was denied. Please type your question or click a chip.',
    micNoSpeech: 'No speech was detected. Please try speaking again or type your question.',
    captionLabel: 'Live caption / transcript',
    emptyCaption: 'Click "Replay" or pick a question below to hear and read the answer.',
    noVoiceWarning: 'Voice for this language is not installed on this device; showing text only.',
    speakingStatus: 'Speaking...',
    chips: [
      { id: 'why_route', label: 'Why this route?', query: 'Why this route?' },
      { id: 'is_safe', label: 'Is it safe?', query: 'Is it safe?' },
      { id: 'how_sure', label: 'How sure are you?', query: 'How sure are you?' },
      { id: 'how_long', label: 'How long will it last?', query: 'How long will it last?' },
      { id: 'back_in_car', label: 'Can it go back in a car?', query: 'Can it go back in a car?' },
      { id: 'real_data', label: 'Is this real data?', query: 'Is this real data?' },
      { id: 'accuracy', label: 'How accurate is the system?', query: 'How accurate is the system?' },
    ],
  },
  hi: {
    panelTitle: 'वॉइस गाइड (नियम-आधारित, केवल पासपोर्ट से उत्तर)',
    replayBtn: 'फिर से सुनें',
    stopBtn: 'रोकें (Stop)',
    autoExplainLabel: 'अपने आप समझाएं',
    voiceLabel: 'आवाज़',
    tapBanner: 'सुनने के लिए कहीं भी टैप करें',
    askBtn: 'पूछें',
    inputPlaceholder: 'इस बैटरी के बारे में पूछें (जैसे "क्या यह सुरक्षित है?" या "यह रास्ता क्यों?")',
    micStart: 'बोलकर पूछें',
    micStop: 'सुन रहा है...',
    micNote: 'नोट: ब्राउज़र की आवाज़ पहचान (mic) को इंटरनेट की ज़रूरत हो सकती है।',
    micDenied: 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया लिखकर पूछें या नीचे दिए बटन चुनें।',
    micNoSpeech: 'कोई आवाज़ सुनाई नहीं दी। कृपया फिर से बोलें या लिखकर पूछें।',
    captionLabel: 'लाइव कैप्शन / लिखित उत्तर',
    emptyCaption: 'सुनने और पढ़ने के लिए "फिर से सुनें" दबाएं या नीचे से कोई सवाल चुनें।',
    noVoiceWarning: 'Voice for this language is not installed on this device; showing text only.',
    speakingStatus: 'बोल रहा है...',
    chips: [
      { id: 'why_route', label: 'यह रास्ता क्यों चुना?', query: 'यह रास्ता क्यों चुना?' },
      { id: 'is_safe', label: 'क्या यह सुरक्षित है?', query: 'क्या यह सुरक्षित है?' },
      { id: 'how_sure', label: 'सिस्टम को कितना भरोसा है?', query: 'सिस्टम को कितना भरोसा है?' },
      { id: 'how_long', label: 'यह कितने दिन चलेगी?', query: 'यह कितने दिन चलेगी?' },
      { id: 'back_in_car', label: 'क्या यह गाड़ी में वापस लग सकती है?', query: 'क्या यह गाड़ी में वापस लग सकती है?' },
      { id: 'real_data', label: 'क्या यह असली डेटा है?', query: 'क्या यह असली डेटा है?' },
      { id: 'accuracy', label: 'सिस्टम कितना सटीक है?', query: 'सिस्टम कितना सटीक है?' },
    ],
  },
}
