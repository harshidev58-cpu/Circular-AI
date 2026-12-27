'use client'

import { useState, Suspense, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { QRCodeSVG } from 'qrcode.react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle,
  ChevronDown,
  Printer,
  RotateCw,
  Scan,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import Navbar from '@/components/Navbar'
import InfoTooltip from '@/components/InfoTooltip'
import { useLanguage } from '@/components/LanguageContext'
import { VoiceGuide } from '@/components/VoiceGuide'
import { buildPlainWords, UI_STRINGS } from '@/src/lib/i18n'
import { simulatedBatteries, getBatteryById } from '@/src/data/batteries'
import {
  decisionEngine,
  THRESHOLDS,
  type DataTier,
  type LifecycleDecision,
} from '@/src/lib/decisionEngine'
import { evaluateEconomics } from '@/src/lib/economics'

const VERDICT_BANNER: Record<
  LifecycleDecision,
  { bg: string; icon: typeof CheckCircle }
> = {
  CONTINUE_EV: {
    bg: 'bg-emerald-600 text-white border-emerald-400/50',
    icon: CheckCircle,
  },
  SECOND_LIFE: {
    bg: 'bg-teal-600 text-white border-teal-400/50',
    icon: RotateCw,
  },
  REPAIR: {
    bg: 'bg-amber-600 text-white border-amber-400/50',
    icon: Wrench,
  },
  RECYCLE: {
    bg: 'bg-rose-600 text-white border-rose-400/50',
    icon: ShieldAlert,
  },
  TEST_REQUIRED: {
    bg: 'bg-sky-600 text-white border-sky-400/50',
    icon: AlertTriangle,
  },
}

function PassportContent() {
  const { lang } = useLanguage()
  const t = UI_STRINGS[lang]
  const searchParams = useSearchParams()
  const [selectedId, setSelectedId] = useState('IND-EVB-2045')
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  useEffect(() => {
    const idFromUrl = searchParams.get('id')
    if (idFromUrl) {
      const resolved = getBatteryById(idFromUrl)
      setSelectedId(resolved.id)
    }
  }, [searchParams])

  const sohOverride = searchParams.get('soh')
  const tierOverride = searchParams.get('tier') as DataTier | null

  const baseBattery = getBatteryById(selectedId)
  const effectiveInput = {
    ...baseBattery,
    ...(sohOverride && !Number.isNaN(Number(sohOverride))
      ? { soh: Number(sohOverride) }
      : {}),
    ...(tierOverride && ['FULL_BMS', 'SERVICE_CHECK', 'BASIC'].includes(tierOverride)
      ? { dataTier: tierOverride }
      : {}),
  }

  const evaluation = decisionEngine(effectiveInput)
  const economics = evaluateEconomics(effectiveInput)
  const banner = VERDICT_BANNER[evaluation.decision]
  const BannerIcon = banner.icon

  const [sohLow, sohHigh] = evaluation.sohInterval
  const t60 = THRESHOLDS.DEFAULT.secondLifeMinSoh
  const t70 = THRESHOLDS.DEFAULT.repairMinSoh
  const t80 = THRESHOLDS.DEFAULT.continueEvMinSoh

  const plainWords = buildPlainWords(
    {
      decision: evaluation.decision,
      soh: effectiveInput.soh,
      sohLow,
      sohHigh,
      rulMonths: evaluation.estimatedRulMonths,
      triggeredSafetySignal: evaluation.triggeredSafetySignal,
    },
    lang
  )

  const qrUrl = `${origin}/passport?id=${encodeURIComponent(baseBattery.id)}${
    sohOverride ? `&soh=${encodeURIComponent(sohOverride)}` : ''
  }${tierOverride ? `&tier=${encodeURIComponent(tierOverride)}` : ''}`

  const handlePrintTag = () => {
    const qrElement = document.getElementById('circulartag-qr')
    const qrSvgHtml = qrElement ? qrElement.innerHTML : ''
    const printWindow = window.open('', '_blank', 'width=480,height=620')
    if (!printWindow) {
      window.print()
      return
    }
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>CircularTag - ${baseBattery.id}</title>
          <style>
            body { font-family: sans-serif; padding: 24px; text-align: center; }
            .card { border: 2px solid #111; border-radius: 16px; padding: 20px; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>CircularTag™ • ${baseBattery.id}</h2>
            <div>${qrSvgHtml}</div>
            <p>${baseBattery.chemistry} • SoH ${effectiveInput.soh}% • ${evaluation.decision}</p>
          </div>
          <script>window.onload = function(){ window.print(); }</script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  return (
    <div className="min-h-screen bg-[#1B1B1B] text-neutral-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header & Sample Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#F28C1E] mb-1">
              Digital Battery Identity (Sample Telemetry)
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
              Battery <span className="text-[#F28C1E]">Passport</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#2B2B2B] p-1.5 rounded-xl border border-white/10">
            {simulatedBatteries.map((b) => (
              <Link
                key={b.id}
                href={`/passport?id=${encodeURIComponent(b.id)}`}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-smooth ${
                  b.id === baseBattery.id && !sohOverride
                    ? 'bg-[#F28C1E] text-[#1B1B1B] font-bold'
                    : 'text-neutral-300 hover:bg-white/5'
                }`}
              >
                {b.id}
              </Link>
            ))}
            <Link
              href="/scan"
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/20 inline-flex items-center space-x-1"
            >
              <Scan className="w-3.5 h-3.5 text-[#F28C1E]" />
              <span>Scan</span>
            </Link>
          </div>
        </div>

        {/* IN PLAIN WORDS CARD (Very Top) */}
        <section
          aria-label={t.inPlainWordsTitle}
          className={`rounded-2xl border p-6 shadow-card ${banner.bg}`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 rounded-xl bg-black/25 flex items-center justify-center flex-shrink-0">
                <BannerIcon className="w-7 h-7" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider font-bold opacity-85">
                  {t.inPlainWordsTitle} • {baseBattery.id}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-0.5">
                  {plainWords.headline}
                </h2>
                <div className="mt-2.5 space-y-1 text-sm opacity-95">
                  <p>{plainWords.whatToDo}</p>
                  <p>{plainWords.why}</p>
                  <p>{plainWords.whatNext}</p>
                </div>
              </div>
            </div>

            {/* Safety Gate Chip */}
            <div className="flex-shrink-0">
              {evaluation.triggeredSafetySignal ? (
                <span className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-black/30 border border-white/30 text-xs font-bold">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Safety gate: Triggered by {evaluation.triggeredSafetySignal}</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-black/25 border border-white/25 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Safety gate: Passed</span>
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Simple Health Meter + QR Code */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-neutral-400 uppercase font-semibold flex items-center">
                  <span>{t.healthMeterTitle}</span>
                  <InfoTooltip label={t.tooltips.soh.label} text={t.tooltips.soh.text} />
                </p>
                <p className="text-3xl font-extrabold text-white mt-1">
                  {t.outOf100(effectiveInput.soh)}{' '}
                  <span className="text-base font-semibold text-[#F28C1E]">
                    (± {evaluation.sohUncertaintyPts} pts)
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-[#1B1B1B] border border-white/10 text-neutral-200">
                  {t.tooltips.safetyGate.label}
                  <InfoTooltip
                    label={t.tooltips.safetyGate.label}
                    text={t.tooltips.safetyGate.text}
                  />
                </span>
                <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-[#1B1B1B] border border-white/10 text-neutral-200">
                  {t.tooltips.testRequired.label}
                  <InfoTooltip
                    label={t.tooltips.testRequired.label}
                    text={t.tooltips.testRequired.text}
                  />
                </span>
                <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-[#1B1B1B] border border-white/10 text-neutral-200">
                  {t.tooltips.rul.label}: {evaluation.estimatedRulMonths} mo
                  <InfoTooltip label={t.tooltips.rul.label} text={t.tooltips.rul.text} />
                </span>
              </div>
            </div>

            {/* 3-Zone Health Meter */}
            <div>
              <div className="relative h-7 bg-[#1B1B1B] rounded-xl border border-white/10 overflow-hidden flex">
                <div
                  className="bg-rose-500/25 border-r border-white/40 h-full"
                  style={{ width: `${t60}%` }}
                />
                <div
                  className="bg-teal-500/25 border-r border-white/40 h-full"
                  style={{ width: `${t80 - t60}%` }}
                />
                <div
                  className="bg-emerald-500/25 h-full"
                  style={{ width: `${100 - t80}%` }}
                />

                {/* Uncertainty interval overlay */}
                <div
                  className="absolute top-0 bottom-0 bg-[#F28C1E]/40 border-x border-[#F28C1E]"
                  style={{ left: `${sohLow}%`, width: `${Math.max(1, sohHigh - sohLow)}%` }}
                />
                {/* Point estimate marker */}
                <div
                  className="absolute top-0 bottom-0 w-1 bg-[#F28C1E]"
                  style={{ left: `${effectiveInput.soh}%` }}
                />
                {/* 70% tick */}
                <div
                  className="absolute top-0 bottom-0 w-px bg-white/40"
                  style={{ left: `${t70}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 mt-2 text-[11px] font-semibold">
                <span className="text-rose-300">{t.zones.recycle(t60)}</span>
                <span className="text-teal-300 text-center">{t.zones.reuseElsewhere(t60, t80)}</span>
                <span className="text-emerald-300 text-right">{t.zones.keepInCar(t80)}</span>
              </div>
            </div>

            {/* Pack Telemetry Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10 text-xs">
              <div className="bg-[#1B1B1B] rounded-xl p-3 border border-white/10">
                <p className="text-neutral-400">Chemistry</p>
                <p className="font-bold text-white mt-0.5">{effectiveInput.chemistry}</p>
              </div>
              <div className="bg-[#1B1B1B] rounded-xl p-3 border border-white/10">
                <p className="text-neutral-400">Peak Temp</p>
                <p className="font-bold text-white mt-0.5">{effectiveInput.maxTempC} °C</p>
              </div>
              <div className="bg-[#1B1B1B] rounded-xl p-3 border border-white/10">
                <p className="text-neutral-400">Cycles / Age</p>
                <p className="font-bold text-white mt-0.5">
                  {effectiveInput.cycles.toLocaleString()} / {effectiveInput.ageMonths} mo
                </p>
              </div>
              <div className="bg-[#1B1B1B] rounded-xl p-3 border border-white/10">
                <p className="text-neutral-400">Data Tier</p>
                <p className="font-bold text-white mt-0.5">{evaluation.dataTier}</p>
              </div>
            </div>
          </div>

          {/* QR Code Card */}
          <div className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-6 flex flex-col items-center justify-between text-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#F28C1E] mb-1">
                CircularTag™ QR
              </p>
              <p className="text-xs text-neutral-400 mb-4">{baseBattery.id}</p>
              <div id="circulartag-qr" className="bg-white rounded-xl p-3 inline-block">
                <QRCodeSVG value={qrUrl} size={148} />
              </div>
            </div>

            <button
              type="button"
              onClick={handlePrintTag}
              className="mt-4 w-full py-2.5 px-4 bg-[#1B1B1B] hover:bg-neutral-800 border border-white/15 rounded-xl text-xs font-semibold text-white inline-flex items-center justify-center space-x-2"
            >
              <Printer className="w-4 h-4 text-[#F28C1E]" />
              <span>Print CircularTag</span>
            </button>
          </div>
        </div>

        {/* Collapsed Technical Details */}
        <details className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-6 group">
          <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-extrabold text-base text-white">
            <span className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-[#F28C1E]" />
              <span>{t.technicalDetails}</span>
            </span>
            <ChevronDown className="w-4 h-4 text-[#F28C1E] group-open:rotate-180 transition-transform" />
          </summary>

          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              {/* Certainty Gauge Detail */}
              <div className="flex items-center space-x-4 bg-[#1B1B1B] px-4 py-3 rounded-xl border border-white/10">
                <div className="relative w-14 h-14">
                  <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                    <circle cx="18" cy="18" r="15.5" fill="none" stroke="#3f3f46" strokeWidth="3.5" />
                    <circle
                      cx="18"
                      cy="18"
                      r="15.5"
                      fill="none"
                      stroke="#F28C1E"
                      strokeWidth="3.5"
                      strokeDasharray={`${(evaluation.certainty / 100) * 97.4} 97.4`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-white">
                    {evaluation.certainty}%
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold text-white flex items-center">
                    <span>{t.tooltips.certainty.label}</span>
                    <InfoTooltip
                      label={t.tooltips.certainty.label}
                      text={t.tooltips.certainty.text}
                    />
                  </p>
                  <p className="text-[11px] text-neutral-400">
                    P(true level = {evaluation.provisionalDecision}) • Verdict code: {evaluation.decision}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">Engine Trace &amp; Probabilities</h3>
                <Link
                  href={`/intelligence?id=${encodeURIComponent(baseBattery.id)}`}
                  className="text-xs font-bold text-[#F28C1E] hover:underline inline-flex items-center space-x-1"
                >
                  <span>Open full reasoning</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <ul className="space-y-2 text-xs text-neutral-200">
                {evaluation.reasons.map((r, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-xl bg-[#1B1B1B] border border-white/10 leading-relaxed"
                  >
                    {r}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#1B1B1B] rounded-xl border border-white/10 p-5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#F28C1E] mb-1">
                  Technical/Safety Route vs. Economic Best Route
                </p>
                <p className="text-xs text-neutral-400 mb-4">
                  Placeholder INR assumptions (safety always overrides economics).
                </p>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-[#2B2B2B] rounded-xl p-4 border border-white/10">
                    <p className="text-[11px] text-neutral-400">Technical / Safety</p>
                    <p className="text-lg font-extrabold text-white mt-0.5">{evaluation.decision}</p>
                  </div>
                  <div className="bg-[#2B2B2B] rounded-xl p-4 border border-white/10">
                    <p className="text-[11px] text-neutral-400">Economic Best (placeholder)</p>
                    <p className="text-lg font-extrabold text-[#F28C1E] mt-0.5">
                      {economics.economicBestRoute}
                    </p>
                  </div>
                </div>
                {economics.differsFromTechnical && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
                    {economics.explanation}
                  </p>
                )}
              </div>

              <Link
                href="/economics"
                className="mt-4 text-xs font-bold text-[#F28C1E] hover:underline inline-flex items-center space-x-1"
              >
                <span>Open Economics Sensitivity</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </details>

        <VoiceGuide
          batteryId={baseBattery.id}
          soh={effectiveInput.soh}
          tempC={effectiveInput.maxTempC}
          evaluation={evaluation}
        />
      </main>
    </div>
  )
}

export default function PassportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#1B1B1B] text-neutral-200 flex items-center justify-center text-sm">
          Loading Battery Passport...
        </div>
      }
    >
      <PassportContent />
    </Suspense>
  )
}
