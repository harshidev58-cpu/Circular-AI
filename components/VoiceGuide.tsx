'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Send, Square, Volume2 } from 'lucide-react'
import type { DecisionOutput } from '@/lib/decisionEngine'
import { VOICE_GUIDE_STRINGS } from '@/lib/i18n'
import {
  answerVoiceQuestion,
  buildSpokenExplanation,
  splitIntoSentences,
} from '@/lib/voiceGuide'
import { useLanguage } from '@/components/LanguageContext'

interface VoiceGuideProps {
  batteryId: string
  soh: number
  tempC: number
  evaluation: DecisionOutput
}

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionErrorEventLike {
  error: string
}

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return win.SpeechRecognition || win.webkitSpeechRecognition || null
}

function selectVoiceForLang(
  voices: SpeechSynthesisVoice[],
  lang: 'en' | 'hi'
): SpeechSynthesisVoice | null {
  if (!voices.length) return null
  const lower = (v: SpeechSynthesisVoice) => (v.lang || '').toLowerCase()
  if (lang === 'hi') {
    return (
      voices.find((v) => lower(v) === 'hi-in') ||
      voices.find((v) => lower(v).startsWith('hi')) ||
      null
    )
  }
  return (
    voices.find((v) => lower(v) === 'en-in') ||
    voices.find((v) => lower(v) === 'en-us') ||
    voices.find((v) => lower(v).startsWith('en')) ||
    null
  )
}

export function VoiceGuide({
  batteryId,
  soh,
  tempC,
  evaluation,
}: VoiceGuideProps) {
  const { lang, setLang } = useLanguage()
  const strings = VOICE_GUIDE_STRINGS[lang]

  const [caption, setCaption] = useState('')
  const [question, setQuestion] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [noVoiceWarning, setNoVoiceWarning] = useState(false)
  const [micSupported, setMicSupported] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)

  const cancelledRef = useRef(false)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  const stopSpeech = useCallback(() => {
    cancelledRef.current = true
    setIsSpeaking(false)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore browser cancel errors
      }
    }
  }, [])

  // Detect SpeechRecognition support on mount and cancel speech on unmount/navigation
  useEffect(() => {
    setMicSupported(getSpeechRecognitionCtor() !== null)
    return () => {
      cancelledRef.current = true
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel()
        } catch {
          // Ignore
        }
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {
          // Ignore
        }
      }
    }
  }, [])

  // Cancel speech if battery or language changes
  useEffect(() => {
    stopSpeech()
    setNoVoiceWarning(false)
  }, [batteryId, lang, stopSpeech])

  const speakText = useCallback(
    (text: string, activeLang: 'en' | 'hi') => {
      setCaption(text)
      setMicError(null)

      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setNoVoiceWarning(true)
        setIsSpeaking(false)
        return
      }

      const synth = window.speechSynthesis
      try {
        synth.cancel()
      } catch {
        // Ignore
      }

      const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : []
      const selectedVoice = selectVoiceForLang(voices, activeLang)
      if (!selectedVoice) {
        setNoVoiceWarning(true)
        setIsSpeaking(false)
        return
      }

      setNoVoiceWarning(false)
      const sentences = splitIntoSentences(text)
      if (sentences.length === 0) {
        setIsSpeaking(false)
        return
      }

      cancelledRef.current = false
      setIsSpeaking(true)

      let index = 0
      const speakNext = () => {
        if (cancelledRef.current || index >= sentences.length) {
          setIsSpeaking(false)
          return
        }
        const utterance = new SpeechSynthesisUtterance(sentences[index])
        utterance.voice = selectedVoice
        utterance.lang = selectedVoice.lang || (activeLang === 'hi' ? 'hi-IN' : 'en-IN')
        utterance.rate = 1
        utterance.onend = () => {
          index += 1
          speakNext()
        }
        utterance.onerror = () => {
          setIsSpeaking(false)
        }
        synth.speak(utterance)
      }

      speakNext()
    },
    []
  )

  const handleExplain = () => {
    const explanation = buildSpokenExplanation({
      batteryId,
      soh,
      tempC,
      evaluation,
      lang,
    })
    speakText(explanation, lang)
  }

  const handleAsk = (rawQuery: string) => {
    const trimmed = rawQuery.trim()
    if (!trimmed) return
    const { text } = answerVoiceQuestion(trimmed, {
      batteryId,
      soh,
      tempC,
      evaluation,
      lang,
    })
    speakText(text, lang)
  }

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleAsk(question)
  }

  const handleToggleMic = () => {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) return

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // Ignore
      }
      setIsListening(false)
      return
    }

    stopSpeech()
    setMicError(null)
    const recognition = new Ctor()
    recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? ''
      setIsListening(false)
      if (transcript) {
        setQuestion(transcript)
        handleAsk(transcript)
      } else {
        setMicError(strings.micNoSpeech)
      }
    }

    recognition.onerror = (event) => {
      setIsListening(false)
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicError(strings.micDenied)
      } else if (event.error === 'no-speech') {
        setMicError(strings.micNoSpeech)
      } else {
        setMicError(strings.micNoSpeech)
      }
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognitionRef.current = recognition
    setIsListening(true)
    try {
      recognition.start()
    } catch {
      setIsListening(false)
      setMicError(strings.micDenied)
    }
  }

  return (
    <section
      aria-label={strings.panelTitle}
      className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-lg p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div className="flex items-center space-x-2">
          <Volume2 className="w-5 h-5 text-[#F28C1E] shrink-0" />
          <h2 className="font-heading font-extrabold text-white text-base sm:text-lg">
            {strings.panelTitle}
          </h2>
        </div>

        {/* Language toggle inside the Voice Guide */}
        <div
          className="inline-flex items-center rounded-lg bg-[#1B1B1B] border border-white/10 p-0.5 self-start sm:self-auto"
          role="group"
          aria-label="Voice guide language"
        >
          <button
            type="button"
            onClick={() => {
              stopSpeech()
              setLang('en')
            }}
            className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors ${
              lang === 'en'
                ? 'bg-[#F28C1E] text-[#1B1B1B]'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech()
              setLang('hi')
            }}
            className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors ${
              lang === 'hi'
                ? 'bg-[#F28C1E] text-[#1B1B1B]'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* Primary controls: Explain + Stop */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <button
          type="button"
          onClick={handleExplain}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#F28C1E] hover:bg-[#d97914] text-[#1B1B1B] font-bold text-sm transition-colors"
        >
          <Volume2 className="w-4 h-4" />
          <span>{strings.explainBtn}</span>
        </button>

        <button
          type="button"
          onClick={stopSpeech}
          className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl bg-[#1B1B1B] hover:bg-white/10 border border-white/15 text-gray-200 font-semibold text-sm transition-colors"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span>{strings.stopBtn}</span>
        </button>

        {isSpeaking && (
          <span className="text-xs font-semibold text-[#F28C1E]">
            {strings.speakingStatus}
          </span>
        )}
      </div>

      {/* Suggested question chips */}
      <div className="flex flex-wrap gap-2 mb-4">
        {strings.chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => {
              setQuestion(chip.query)
              handleAsk(chip.query)
            }}
            className="text-xs font-medium px-3 py-1.5 rounded-full bg-[#1B1B1B] hover:bg-[#F28C1E]/20 hover:border-[#F28C1E]/50 border border-white/10 text-gray-200 transition-colors"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Question input + optional mic */}
      <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-2 mb-3">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={strings.inputPlaceholder}
          aria-label={strings.inputPlaceholder}
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#1B1B1B] border border-white/15 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-[#F28C1E]"
        />
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{strings.askBtn}</span>
          </button>

          {micSupported && (
            <button
              type="button"
              onClick={handleToggleMic}
              aria-label={isListening ? strings.micStop : strings.micStart}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                isListening
                  ? 'bg-red-500/20 border-red-400 text-red-200'
                  : 'bg-[#1B1B1B] border-white/15 hover:border-[#F28C1E]/50 text-gray-200'
              }`}
            >
              {isListening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4 text-[#F28C1E]" />
              )}
              <span>{isListening ? strings.micStop : strings.micStart}</span>
            </button>
          )}
        </div>
      </form>

      {micSupported && (
        <p className="text-[11px] text-gray-400 mb-3">{strings.micNote}</p>
      )}

      {micError && (
        <p
          role="alert"
          className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 mb-3"
        >
          {micError}
        </p>
      )}

      {noVoiceWarning && (
        <p
          role="status"
          className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 mb-3"
        >
          {strings.noVoiceWarning}
        </p>
      )}

      {/* Live caption / transcript */}
      <div
        aria-live="polite"
        data-testid="voice-guide-caption"
        className="bg-[#1B1B1B] border border-white/10 rounded-xl p-4"
      >
        <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
          {strings.captionLabel}
        </div>
        <p className="text-sm text-gray-100 leading-relaxed">
          {caption || strings.emptyCaption}
        </p>
      </div>
    </section>
  )
}
