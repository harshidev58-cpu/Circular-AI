'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { QRCodeSVG } from 'qrcode.react'
import { ArrowRight, ChevronDown, ChevronUp, Mic } from 'lucide-react'
import Navbar from '@/components/Navbar'
import { useLanguage } from '@/components/LanguageContext'
import { UI_STRINGS } from '@/src/lib/i18n'
import { simulatedBatteries } from '@/src/data/batteries'
import { decisionEngine, type BatteryDecisionInput, type LifecycleDecision } from '@/src/lib/decisionEngine'

const VERDICT_BADGE: Record<LifecycleDecision, string> = {
  CONTINUE_EV: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  SECOND_LIFE: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
  REPAIR: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  RECYCLE: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  TEST_REQUIRED: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
}

const BORDERLINE_INPUT: BatteryDecisionInput = {
  soh: 81,
  cycles: 1247,
  ageMonths: 29,
  maxTempC: 41,
  voltageAnomaly: false,
  chemistry: 'NMC 811',
  dataTier: 'BASIC',
}

export default function DemoPage() {
  const { lang } = useLanguage()
  const t = UI_STRINGS[lang]
  const [origin, setOrigin] = useState('')
  const [showTips, setShowTips] = useState(false)

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  const cards = [
    ...simulatedBatteries.map((b) => ({
      key: b.id,
      id: b.id,
      soh: b.soh,
      tag: b.applicationNote || `${b.chemistry} • ${b.cycles.toLocaleString()} cycles`,
      label: 'sample',
      evaluation: decisionEngine(b),
      passportHref: `/passport?id=${encodeURIComponent(b.id)}`,
      qrValue: `${origin}/passport?id=${encodeURIComponent(b.id)}`,
    })),
    {
      key: 'BORDERLINE-CASE',
      id: 'Borderline case',
      soh: BORDERLINE_INPUT.soh,
      tag: `NMC 811 • ${BORDERLINE_INPUT.soh}% SoH with BASIC tier (±8 pts)`,
      label: 'sample',
      evaluation: decisionEngine(BORDERLINE_INPUT),
      passportHref: `/passport?id=IND-EVB-2045&soh=${BORDERLINE_INPUT.soh}&tier=${BORDERLINE_INPUT.dataTier}`,
      qrValue: `${origin}/passport?id=IND-EVB-2045&soh=${BORDERLINE_INPUT.soh}&tier=${BORDERLINE_INPUT.dataTier}`,
    },
  ]

  return (
    <div className="min-h-screen bg-[#1B1B1B] text-neutral-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#F28C1E] mb-1">
              3-Minute Live Judge Walkthrough
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
              Battery <span className="text-[#F28C1E]">Triage</span> Demo
            </h1>
            <p className="text-sm text-neutral-300 mt-1 max-w-2xl">
              Every verdict below is computed live by <code className="bg-[#2B2B2B] px-1.5 py-0.5 rounded text-[#F28C1E]">decisionEngine.ts</code> on sample pack profiles. Scan any QR code or open its passport.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowTips((prev) => !prev)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-[#2B2B2B] hover:bg-neutral-700 border border-white/10 rounded-xl text-xs font-semibold text-neutral-200 self-start md:self-auto"
          >
            <Mic className="w-4 h-4 text-[#F28C1E]" />
            <span>Presenter tips (90s script)</span>
            {showTips ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {/* 3-step How to read this strip */}
        <div className="mb-6 bg-[#2B2B2B] rounded-2xl border border-white/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-bold uppercase tracking-wider text-[#F28C1E]">
            {t.demoHowToRead.title}
          </span>
          <div className="flex flex-wrap items-center gap-3 sm:gap-6 font-semibold text-neutral-200">
            <span>{t.demoHowToRead.step1}</span>
            <span className="text-neutral-500">&rarr;</span>
            <span>{t.demoHowToRead.step2}</span>
            <span className="text-neutral-500">&rarr;</span>
            <span>{t.demoHowToRead.step3}</span>
          </div>
        </div>

        {showTips && (
          <div className="mb-8 bg-[#2B2B2B] rounded-2xl border border-[#F28C1E]/40 shadow-card p-6 text-xs sm:text-sm text-neutral-200 space-y-2.5">
            <p className="font-bold text-[#F28C1E] uppercase tracking-wider text-xs">
              90-Second Presenter Script
            </p>
            <p>
              <strong>0:00–0:20 (Problem &amp; Safety Gate):</strong> &ldquo;When an EV battery retires, routing it purely by SoH is unsafe—a pack at 68% SoH with a 52 °C thermal flag (<code className="text-[#F28C1E]">IND-EVB-4178</code>) must never be reused. Our hard safety gate always runs first and mandates RECYCLE.&rdquo;
            </p>
            <p>
              <strong>0:20–0:45 (Asymmetric Risk &amp; Borderline Case):</strong> &ldquo;For packs without a hard hazard, telemetry uncertainty matters. Look at the 7th card—81% SoH with a BASIC check (±8 pts). Because unsafe over-routing costs 10&times; wasteful under-routing, the engine refuses to guess and outputs <code className="text-[#F28C1E]">TEST_REQUIRED</code>.&rdquo;
            </p>
            <p>
              <strong>0:45–1:10 (Interactive Reasoning):</strong> Click <em>Reasoning</em> &rarr; move the SoH/tier sliders or click <em>Try the safety override</em> to show the verdict flip live with expected cost bars.
            </p>
            <p>
              <strong>1:10–1:30 (Empirical Evidence):</strong> Click <em>Evidence</em> &rarr; show the NASA PCoE Nested-LOBO validation (18 cells, 1,310 clean cycles, 3.84 pts MAE, 0.23% unsafe rate) and honest unseen-condition limits.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {cards.map((c) => (
            <div
              key={c.key}
              className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-5 flex flex-col justify-between hover:border-[#F28C1E]/50 transition-smooth"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="font-heading font-extrabold text-base text-white truncate">
                    {c.id}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-neutral-300 font-semibold">
                    {c.label}
                  </span>
                </div>

                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-[11px] text-neutral-400">SoH</p>
                    <p className="text-2xl font-extrabold text-white">{c.soh}%</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${VERDICT_BADGE[c.evaluation.decision]}`}
                  >
                    {c.evaluation.decision}
                  </span>
                </div>

                <p className="text-xs text-neutral-300 leading-relaxed mb-4 line-clamp-2">
                  {c.tag}
                </p>

                <div className="bg-white rounded-xl p-2.5 w-fit mx-auto mb-4">
                  <QRCodeSVG value={c.qrValue} size={92} />
                </div>
              </div>

              <Link
                href={c.passportHref}
                className="w-full py-2.5 px-4 bg-[#F28C1E] hover:bg-[#e07d12] text-[#1B1B1B] rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-smooth"
              >
                <span>Open passport</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
