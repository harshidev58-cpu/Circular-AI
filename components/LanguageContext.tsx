'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import type { Lang } from '@/src/lib/i18n'

interface LanguageContextValue {
  lang: Lang
  setLang: (next: Lang) => void
  autoExplain: boolean
  setAutoExplain: (next: boolean) => void
  muted: boolean
  toggleMuted: () => void
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  autoExplain: true,
  setAutoExplain: () => {},
  muted: false,
  toggleMuted: () => {},
})

const STORAGE_KEY = 'circularai-lang'
const AUTO_EXPLAIN_KEY = 'circularai-auto-explain'

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en')
  const [autoExplain, setAutoExplainState] = useState<boolean>(true)
  const [muted, setMuted] = useState<boolean>(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved === 'en' || saved === 'hi') {
        setLangState(saved)
      }
      const savedAuto = window.localStorage.getItem(AUTO_EXPLAIN_KEY)
      if (savedAuto === 'false') {
        setAutoExplainState(false)
      }
    } catch {
      // Ignore storage access errors
    }
  }, [])

  const setLang = (next: Lang) => {
    setLangState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Ignore storage access errors
    }
  }

  const setAutoExplain = (next: boolean) => {
    setAutoExplainState(next)
    if (next) setMuted(false)
    try {
      window.localStorage.setItem(AUTO_EXPLAIN_KEY, String(next))
    } catch {
      // Ignore storage access errors
    }
  }

  const toggleMuted = () => {
    setMuted((prev) => {
      const next = !prev
      if (next) {
        setAutoExplainState(false)
        try {
          window.localStorage.setItem(AUTO_EXPLAIN_KEY, 'false')
        } catch {
          // Ignore
        }
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel()
          } catch {
            // Ignore
          }
        }
      } else {
        setAutoExplainState(true)
        try {
          window.localStorage.setItem(AUTO_EXPLAIN_KEY, 'true')
        } catch {
          // Ignore
        }
      }
      return next
    })
  }

  return (
    <LanguageContext.Provider
      value={{ lang, setLang, autoExplain, setAutoExplain, muted, toggleMuted }}
    >
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
