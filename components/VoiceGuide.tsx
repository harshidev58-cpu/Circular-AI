'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Mic, MicOff, RotateCcw, Send, Square, Volume2 } from 'lucide-react'
import type { DecisionOutput } from '@/lib/decisionEngine'
import { VOICE_GUIDE_STRINGS } from '@/lib/i18n'
import {
  answerVoiceQuestion,
  buildExplanationPair,
  chunkForSpeech,
  rankVoices,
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

function getVoiceStorageKey(lang: 'en' | 'hi'): string {
  return `circularai-voice-${lang}`
}

function getVoiceId(voice: SpeechSynthesisVoice): string {
  return voice.voiceURI || voice.name
}

export function VoiceGuide({
  batteryId,
  soh,
  tempC,
  evaluation,
}: VoiceGuideProps) {
  const { lang, setLang, autoExplain, setAutoExplain, muted } = useLanguage()
  const strings = VOICE_GUIDE_STRINGS[lang]

  const [caption, setCaption] = useState('')
  const [question, setQuestion] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voicesLoaded, setVoicesLoaded] = useState(false)
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('')
  const [needsTap, setNeedsTap] = useState(false)
  const [micSupported, setMicSupported] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)

  const speakTimerRef = useRef<number | null>(null)
  const sessionIdRef = useRef(0)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const autoPlayedKeyRef = useRef<string | null>(null)
  const pendingTapSpeechRef = useRef<{ spoken: string; caption: string } | null>(null)

  const rankedVoices = useMemo(() => rankVoices(voices, lang), [voices, lang])
  const noVoiceForLang = voicesLoaded && rankedVoices.length === 0

  const selectedVoice = useMemo(() => {
    if (!rankedVoices.length) return null
    return rankedVoices.find((v) => getVoiceId(v) === selectedVoiceId) || rankedVoices[0]
  }, [rankedVoices, selectedVoiceId])

  const stopSpeech = useCallback(() => {
    sessionIdRef.current += 1
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current)
      speakTimerRef.current = null
    }
    setIsSpeaking(false)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore browser cancel errors
      }
    }
  }, [])

  // Load voices and listen for voiceschanged + SpeechRecognition feature detect
  useEffect(() => {
    setMicSupported(getSpeechRecognitionCtor() !== null)

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoicesLoaded(true)
      return
    }

    const synth = window.speechSynthesis
    const loadVoices = () => {
      const list = typeof synth.getVoices === 'function' ? synth.getVoices() : []
      if (list.length > 0) {
        setVoices(list)
        setVoicesLoaded(true)
      }
    }

    loadVoices()
    const fallbackTimer = window.setTimeout(() => {
      loadVoices()
      setVoicesLoaded(true)
    }, 300)

    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', loadVoices)
    }

    return () => {
      window.clearTimeout(fallbackTimer)
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', loadVoices)
      }
      sessionIdRef.current += 1
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current)
        speakTimerRef.current = null
      }
      try {
        synth.cancel()
      } catch {
        // Ignore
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

  // Sync selected voice from localStorage or top ranked voice when lang/voices change
  useEffect(() => {
    if (!rankedVoices.length) {
      setSelectedVoiceId('')
      return
    }
    try {
      const savedId = window.localStorage.getItem(getVoiceStorageKey(lang))
      if (savedId && rankedVoices.some((v) => getVoiceId(v) === savedId)) {
        setSelectedVoiceId(savedId)
        return
      }
    } catch {
      // Ignore storage access errors
    }
    setSelectedVoiceId(getVoiceId(rankedVoices[0]))
  }, [lang, rankedVoices])

  // Stop speech if muted or language/battery changes
  useEffect(() => {
    if (muted) {
      stopSpeech()
      setNeedsTap(false)
    }
  }, [muted, stopSpeech])

  useEffect(() => {
    stopSpeech()
    setNeedsTap(false)
  }, [batteryId, lang, stopSpeech])

  const speakPair = useCallback(
    (
      spokenText: string,
      captionText: string,
      activeLang: 'en' | 'hi',
      isAutoAttempt = false
    ) => {
      setCaption(captionText)
      setMicError(null)

      if (muted) return
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return
      }
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsSpeaking(false)
        return
      }

      const voiceToUse = selectedVoice
      if (!voiceToUse) {
        setIsSpeaking(false)
        return
      }

      const chunks = chunkForSpeech(spokenText, 180)
      if (chunks.length === 0) {
        setIsSpeaking(false)
        return
      }

      const synth = window.speechSynthesis
      sessionIdRef.current += 1
      const currentSession = sessionIdRef.current

      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current)
        speakTimerRef.current = null
      }

      try {
        synth.cancel()
      } catch {
        // Ignore
      }

      // ~50 ms delay between cancel() and the first speak() to avoid Chrome race condition
      speakTimerRef.current = window.setTimeout(() => {
        speakTimerRef.current = null
        if (sessionIdRef.current !== currentSession) return
        if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return

        setIsSpeaking(true)
        chunks.forEach((chunk, idx) => {
          const utterance = new SpeechSynthesisUtterance(chunk)
          utterance.voice = voiceToUse
          utterance.lang =
            voiceToUse.lang || (activeLang === 'hi' ? 'hi-IN' : 'en-IN')
          utterance.rate = 0.95
          utterance.pitch = 1.0

          if (idx === chunks.length - 1) {
            utterance.onend = () => {
              if (sessionIdRef.current === currentSession) {
                setIsSpeaking(false)
              }
            }
          }

          utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
            if (sessionIdRef.current !== currentSession) return
            setIsSpeaking(false)
            if (isAutoAttempt && event?.error === 'not-allowed') {
              pendingTapSpeechRef.current = {
                spoken: spokenText,
                caption: captionText,
              }
              setNeedsTap(true)
            }
          }

          synth.speak(utterance)
        })
      }, 50)
    },
    [muted, selectedVoice]
  )

  // Arm one-time pointerdown/keydown listeners when waiting for user activation
  useEffect(() => {
    if (!needsTap) return

    const handleFirstInteraction = () => {
      setNeedsTap(false)
      const pending = pendingTapSpeechRef.current
      pendingTapSpeechRef.current = null
      if (pending && !muted) {
        speakPair(pending.spoken, pending.caption, lang, false)
      }
    }

    window.addEventListener('pointerdown', handleFirstInteraction, { once: true })
    window.addEventListener('keydown', handleFirstInteraction, { once: true })
    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction)
      window.removeEventListener('keydown', handleFirstInteraction)
    }
  }, [needsTap, muted, lang, speakPair])

  // Auto-explain once per battery+lang per page visit when voices are ready
  useEffect(() => {
    if (!voicesLoaded || !autoExplain || muted) return
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      return
    }

    const playKey = `${batteryId}:${lang}`
    if (autoPlayedKeyRef.current === playKey) return
    autoPlayedKeyRef.current = playKey

    const pair = buildExplanationPair({
      batteryId,
      soh,
      tempC,
      evaluation,
      lang,
    })

    // Always show the full caption on load
    setCaption(pair.caption)

    if (!selectedVoice) return

    const nav = navigator as Navigator & {
      userActivation?: { hasBeenActive?: boolean }
    }
    const hasActivation = nav.userActivation?.hasBeenActive

    if (hasActivation === false) {
      pendingTapSpeechRef.current = pair
      setNeedsTap(true)
      return
    }

    speakPair(pair.spoken, pair.caption, lang, true)
  }, [
    voicesLoaded,
    autoExplain,
    muted,
    batteryId,
    lang,
    soh,
    tempC,
    evaluation,
    selectedVoice,
    speakPair,
  ])

  const handleReplay = () => {
    setNeedsTap(false)
    pendingTapSpeechRef.current = null
    const pair = buildExplanationPair({
      batteryId,
      soh,
      tempC,
      evaluation,
      lang,
    })
    speakPair(pair.spoken, pair.caption, lang, false)
  }

  const handleAsk = (rawQuery: string) => {
    const trimmed = rawQuery.trim()
    if (!trimmed) return
    setNeedsTap(false)
    pendingTapSpeechRef.current = null
    const { text, spokenText } = answerVoiceQuestion(trimmed, {
      batteryId,
      soh,
      tempC,
      evaluation,
      lang,
    })
    speakPair(spokenText, text, lang, false)
  }

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleAsk(question)
  }

  const handleVoiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextId = e.target.value
    setSelectedVoiceId(nextId)
    try {
      window.localStorage.setItem(getVoiceStorageKey(lang), nextId)
    } catch {
      // Ignore
    }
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

      {/* Tap-to-start banner when browser user activation is missing */}
      {needsTap && (
        <div
          role="status"
          data-testid="tap-to-hear-banner"
          className="mb-4 rounded-xl bg-[#F28C1E]/20 border border-[#F28C1E] px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center space-x-2 text-sm font-bold text-[#F28C1E]">
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>{strings.tapBanner}</span>
          </div>
        </div>
      )}

      {/* Primary controls: Replay, Stop, Auto-explain switch, Voice dropdown */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <button
          type="button"
          onClick={handleReplay}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#F28C1E] hover:bg-[#d97914] text-[#1B1B1B] font-bold text-sm transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{strings.replayBtn}</span>
        </button>

        <button
          type="button"
          onClick={stopSpeech}
          className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl bg-[#1B1B1B] hover:bg-white/10 border border-white/15 text-gray-200 font-semibold text-sm transition-colors"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span>{strings.stopBtn}</span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={autoExplain && !muted}
          onClick={() => setAutoExplain(!(autoExplain && !muted))}
          className="inline-flex items-center space-x-2 px-3 py-2 rounded-xl bg-[#1B1B1B] border border-white/10 text-xs font-semibold text-gray-200 hover:border-white/25 transition-colors"
        >
          <span>{strings.autoExplainLabel}</span>
          <span
            className={`inline-block w-7 h-4 rounded-full p-0.5 transition-colors ${
              autoExplain && !muted ? 'bg-[#F28C1E]' : 'bg-white/20'
            }`}
          >
            <span
              className={`block w-3 h-3 rounded-full bg-[#1B1B1B] transition-transform ${
                autoExplain && !muted ? 'translate-x-3' : 'translate-x-0'
              }`}
            />
          </span>
        </button>

        {rankedVoices.length > 0 && (
          <label className="inline-flex items-center space-x-2 text-xs text-gray-300">
            <span className="font-semibold">{strings.voiceLabel}:</span>
            <select
              aria-label={strings.voiceLabel}
              value={selectedVoice ? getVoiceId(selectedVoice) : ''}
              onChange={handleVoiceChange}
              className="bg-[#1B1B1B] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white max-w-[200px] focus:outline-none focus:border-[#F28C1E]"
            >
              {rankedVoices.map((voice) => {
                const id = getVoiceId(voice)
                return (
                  <option key={id} value={id}>
                    {voice.name} ({voice.lang})
                  </option>
                )
              })}
            </select>
          </label>
        )}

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

      {noVoiceForLang && (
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
