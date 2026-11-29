'use client'

import { motion } from 'framer-motion'
import { useState, Suspense, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { QRCodeSVG } from 'qrcode.react'
import {
  Search,
  Activity,
  AlertCircle,
  AlertTriangle,
  TrendingUp,
  Zap,
  ShieldAlert,
  CheckCircle,
  RotateCw,
  Wrench,
  QrCode,
  Printer,
  Scan,
} from 'lucide-react'
import Navbar from '@/components/Navbar'
import { simulatedBatteries, getBatteryById } from '@/src/data/batteries'
import { decisionEngine } from '@/src/lib/decisionEngine'
import { evaluateEconomics } from '@/src/lib/economics'

function PassportContent() {
  const searchParams = useSearchParams()
  const rawId = searchParams.get('id')
  
  // Select battery automatically on load from query param; fallback to first battery if invalid
  const initialBattery = rawId ? getBatteryById(rawId) : simulatedBatteries[0]
  const [searchQuery, setSearchQuery] = useState(initialBattery.id)
  const [showDetails] = useState(true)
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin)
    }
  }, [])

  useEffect(() => {
    const idFromUrl = searchParams.get('id')
    if (idFromUrl) {
      const resolved = getBatteryById(idFromUrl)
      setSearchQuery(resolved.id)
    }
  }, [searchParams])

  const batteryData = getBatteryById(searchQuery)
  const evaluation = decisionEngine(batteryData)
  const economics = evaluateEconomics(batteryData)

  const qrUrl = `${origin || (typeof window !== 'undefined' ? window.location.origin : '')}/passport?id=${batteryData.id}`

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
          <meta charset="utf-8" />
          <title>CircularTag — ${batteryData.id}</title>
          <style>
            @page { size: auto; margin: 12mm; }
            * { box-sizing: border-box; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 90vh;
              margin: 0;
              background: #ffffff;
              color: #0f172a;
            }
            .tag-sheet {
              border: 2px dashed #0f172a;
              border-radius: 18px;
              padding: 32px 36px;
              text-align: center;
              max-width: 320px;
              width: 100%;
              background: #ffffff;
            }
            .brand-kicker {
              font-size: 11px;
              font-weight: 700;
              letter-spacing: 0.1em;
              text-transform: uppercase;
              color: #64748b;
              margin-bottom: 2px;
            }
            .tag-title {
              font-size: 22px;
              font-weight: 800;
              color: #0f172a;
              margin: 0 0 16px 0;
            }
            .qr-wrapper {
              display: inline-flex;
              padding: 12px;
              background: #ffffff;
              border: 1px solid #cbd5e1;
              border-radius: 12px;
              margin-bottom: 12px;
            }
            .battery-id {
              font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
              font-size: 18px;
              font-weight: 800;
              letter-spacing: 0.05em;
              color: #0f172a;
              margin-bottom: 4px;
            }
            .tag-label {
              font-size: 11px;
              color: #64748b;
              font-weight: 600;
              margin-bottom: 14px;
            }
            .meta-box {
              font-size: 11px;
              color: #334155;
              border-top: 1px solid #e2e8f0;
              padding-top: 12px;
              text-align: left;
              line-height: 1.6;
            }
            .meta-box div {
              display: flex;
              justify-content: space-between;
            }
            .meta-label {
              color: #64748b;
              font-weight: 500;
            }
            .meta-val {
              font-weight: 700;
            }
            .footer-note {
              margin-top: 14px;
              font-size: 9px;
              color: #94a3b8;
              text-transform: uppercase;
              letter-spacing: 0.05em;
            }
          </style>
        </head>
        <body>
          <div class="tag-sheet">
            <div class="brand-kicker">CircularAI India</div>
            <h1 class="tag-title">CircularTag</h1>
            <div class="qr-wrapper">
              ${qrSvgHtml}
            </div>
            <div class="battery-id">${batteryData.id}</div>
            <div class="tag-label">QR tag (NFC planned for Phase 2)</div>
            <div class="meta-box">
              <div><span class="meta-label">Chemistry:</span><span class="meta-val">${batteryData.chemistry}</span></div>
              <div><span class="meta-label">State of Health:</span><span class="meta-val">${batteryData.soh}%</span></div>
              <div><span class="meta-label">Triage Decision:</span><span class="meta-val">${evaluation.decision}</span></div>
              <div><span class="meta-label">Manufacturer:</span><span class="meta-val">${batteryData.manufacturer}</span></div>
            </div>
            <div class="footer-note">Scan with any camera or CircularAI scanner</div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 250);
            };
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  const decisionBadgeConfig = {
    CONTINUE_EV: {
      label: 'Continue EV Service',
      bg: 'bg-primary-900 text-white',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: CheckCircle,
    },
    REPAIR: {
      label: 'Service & Repair Required',
      bg: 'bg-amber-600 text-white',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: Wrench,
    },
    SECOND_LIFE: {
      label: 'Second Life Candidate',
      bg: 'bg-teal-700 text-white',
      badge: 'bg-teal-50 text-teal-800 border-teal-200',
      icon: RotateCw,
    },
    RECYCLE: {
      label: 'Recycle Mandated (Zero Reuse)',
      bg: 'bg-rose-700 text-white',
      badge: 'bg-rose-50 text-rose-800 border-rose-200',
      icon: ShieldAlert,
    },
    TEST_REQUIRED: {
      label: 'Physical Capacity Test Required',
      bg: 'bg-amber-700 text-white',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: AlertTriangle,
    },
  }[evaluation.decision]

  const BadgeIcon = decisionBadgeConfig.icon

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-semibold text-primary-900 mb-2">Battery Passport</h1>
          <p className="text-primary-500">
            Lifecycle registry and health metrics powered by the AI decision layer for the battery lifecycle
          </p>
        </motion.div>

        {/* Search & Quick Selector */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8 space-y-3"
        >
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-primary-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Battery ID (e.g., IND-EVB-2045, IND-EVB-4178)..."
              className="w-full pl-12 pr-4 py-4 rounded-2xl border border-primary-200 focus:outline-none focus:ring-2 focus:ring-primary-900 bg-white shadow-soft"
            />
          </div>

          {/* Quick Select Chips */}
          <div className="flex items-center space-x-2 overflow-x-auto py-1">
            <span className="text-xs text-primary-400 font-medium whitespace-nowrap">Simulated Batteries:</span>
            {simulatedBatteries.map((b) => {
              const bEval = decisionEngine(b)
              const isSelected = batteryData.id === b.id
              return (
                <button
                  key={b.id}
                  onClick={() => setSearchQuery(b.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-smooth whitespace-nowrap border ${
                    isSelected
                      ? 'bg-primary-900 text-white border-primary-900 shadow-sm'
                      : 'bg-white text-primary-700 border-primary-200 hover:bg-primary-50'
                  }`}
                >
                  {b.id} • {bEval.decision} ({b.soh}%)
                </button>
              )
            })}
          </div>
        </motion.div>

        {showDetails && (
          <>
            {/* Battery Overview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 mb-8"
            >
              {/* Main Info Card */}
              <div className="lg:col-span-6 bg-white rounded-3xl shadow-card p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between mb-6 gap-4">
                    <div>
                      <div className="flex items-center space-x-3">
                        <h2 className="text-2xl font-semibold text-primary-900 mb-1">{batteryData.id}</h2>
                        <span className={`px-2.5 py-0.5 rounded-md text-xs font-medium ${batteryData.maxTempC >= 48 ? 'bg-rose-100 text-rose-800' : 'bg-primary-100 text-primary-800'}`}>
                          {batteryData.maxTempC >= 48 ? 'Thermal Anomaly' : 'Standard Operations'}
                        </span>
                      </div>
                      <p className="text-primary-500">{batteryData.manufacturer}</p>
                    </div>
                    <div className={`px-4 py-2 rounded-xl text-xs font-semibold border flex items-center space-x-1.5 ${decisionBadgeConfig.badge}`}>
                      <BadgeIcon className="w-3.5 h-3.5" />
                      <span>{decisionBadgeConfig.label}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm text-primary-500 mb-1">Chemistry</p>
                      <p className="text-base font-medium text-primary-900">{batteryData.chemistry}</p>
                    </div>
                    <div>
                      <p className="text-sm text-primary-500 mb-1">Owner</p>
                      <p className="text-base font-medium text-primary-900">{batteryData.owner}</p>
                    </div>
                    <div>
                      <p className="text-sm text-primary-500 mb-1">Vehicle</p>
                      <p className="text-base font-medium text-primary-900">{batteryData.vehicle}</p>
                    </div>
                    <div>
                      <p className="text-sm text-primary-500 mb-1">Age</p>
                      <p className="text-base font-medium text-primary-900">{batteryData.age}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-primary-100 flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-primary-700">
                    <AlertCircle className="w-4 h-4 text-primary-500" />
                    <span className="text-sm font-medium">{batteryData.warranty}</span>
                  </div>
                  <div className="text-xs text-primary-400">
                    Location: <span className="font-medium text-primary-700">{batteryData.location}</span>
                  </div>
                </div>
              </div>

              {/* Health Card */}
              <div className="lg:col-span-3 bg-white rounded-3xl shadow-card p-6 flex flex-col items-center justify-between">
                <div className="w-full flex items-center justify-between">
                  <p className="text-xs font-semibold text-primary-500 uppercase tracking-wider">Health Status</p>
                  <span className="text-xs font-medium text-primary-400">{batteryData.chemistry}</span>
                </div>
                <div className="relative w-32 h-32 my-3">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      fill="none"
                      stroke="#f3f4f6"
                      strokeWidth="8"
                    />
                    <motion.circle
                      cx="64"
                      cy="64"
                      r="56"
                      fill="none"
                      stroke={batteryData.soh >= 80 ? '#16a34a' : batteryData.soh >= 60 ? '#0284c7' : '#dc2626'}
                      strokeWidth="8"
                      strokeLinecap="round"
                      initial={{ strokeDashoffset: 352 }}
                      animate={{ strokeDashoffset: 352 - (352 * batteryData.soh) / 100 }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      style={{ strokeDasharray: 352 }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-primary-900">{batteryData.soh}%</span>
                    <span className="text-[10px] text-primary-400 font-medium">SoH</span>
                  </div>
                </div>
                <p className="text-xs text-primary-500 text-center leading-relaxed">
                  {batteryData.cycles.toLocaleString()} cycles • {batteryData.soh >= 80 ? 'Healthy Pack' : batteryData.soh >= 60 ? 'Degraded Pack' : 'Critical Pack'}
                </p>
              </div>

              {/* CircularTag Card */}
              <div className="lg:col-span-3 bg-white rounded-3xl shadow-card p-6 flex flex-col items-center justify-between text-center border border-primary-100">
                <div className="w-full">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-1.5">
                      <QrCode className="w-4 h-4 text-primary-900" />
                      <h3 className="text-sm font-semibold text-primary-900">CircularTag</h3>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-100 text-primary-800 uppercase tracking-wider">
                      Physical ID
                    </span>
                  </div>

                  <div className="flex flex-col items-center py-1">
                    <div
                      id="circulartag-qr"
                      className="p-2.5 bg-white rounded-2xl border border-primary-200 shadow-sm inline-block"
                    >
                      <QRCodeSVG
                        value={qrUrl}
                        size={120}
                        level="M"
                        includeMargin={false}
                      />
                    </div>
                    <p className="font-mono text-sm font-bold text-primary-900 tracking-wider mt-2.5">
                      {batteryData.id}
                    </p>
                    <p className="text-[11px] text-primary-500 font-medium mt-0.5">
                      QR tag (NFC planned for Phase 2)
                    </p>
                  </div>
                </div>

                <div className="w-full pt-3 border-t border-primary-100 space-y-1.5">
                  <button
                    onClick={handlePrintTag}
                    className="w-full py-2 px-3 bg-primary-900 hover:bg-primary-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-smooth shadow-sm"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print tag</span>
                  </button>
                  <Link
                    href="/scan"
                    className="w-full py-1.5 px-3 bg-primary-50 hover:bg-primary-100 text-primary-700 rounded-xl text-xs font-medium flex items-center justify-center space-x-1.5 transition-smooth"
                  >
                    <Scan className="w-3 h-3 text-primary-600" />
                    <span>Scan Tag Scanner</span>
                  </Link>
                </div>
              </div>
            </motion.div>

            {/* AI Decision Engine Output Banner */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="bg-white rounded-3xl shadow-card p-8 mb-8 border border-primary-100"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-primary-100 gap-4">
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-primary-400">
                      Live Decision Engine Evaluation
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-primary-900">
                    Lifecycle Triage: <span className="text-primary-800">{evaluation.decision}</span>
                  </h3>
                </div>
                <div className="flex items-center space-x-6 text-right">
                  <div>
                    <p className="text-xs text-primary-400">Computed Certainty</p>
                    <p className="text-2xl font-bold text-primary-900">{evaluation.certainty}%</p>
                    <span className="text-[10px] text-primary-400 block font-normal">
                      SoH [{evaluation.sohInterval[0]}%–{evaluation.sohInterval[1]}%]
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-primary-400">Estimated RUL</p>
                    <p className="text-2xl font-bold text-primary-900">
                      {evaluation.estimatedRulMonths > 0
                        ? `${evaluation.estimatedRulMonths} mo`
                        : '0 mo'}
                    </p>
                    <span className="text-[10px] text-primary-400 block font-normal">
                      range {evaluation.rulRangeMonths[0]}–{evaluation.rulRangeMonths[1]} mo (demo estimate)
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <p className="text-xs font-semibold text-primary-500 uppercase tracking-wider mb-3">
                  Explainable Rules Rationale:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {evaluation.reasons.map((reason, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-primary-50 text-xs text-primary-800 flex items-start space-x-2.5 border border-primary-100"
                    >
                      <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{reason}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-primary-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-primary-500 uppercase tracking-wider mb-1">
                    Technical/Safety Route vs. Economic Best Route (Placeholder Assumptions)
                  </p>
                  <p className="text-sm text-primary-800">
                    Technical/Safety: <strong>{evaluation.decision}</strong> • Economic Best:{' '}
                    <strong>{economics.economicBestRoute}</strong>
                  </p>
                  {economics.differsFromTechnical && (
                    <p className="text-xs text-amber-800 mt-1">
                      {economics.explanation}
                    </p>
                  )}
                </div>
                <Link
                  href="/economics"
                  className="text-xs font-semibold text-primary-900 underline whitespace-nowrap"
                >
                  Open Economics Sensitivity &rarr;
                </Link>
              </div>
            </motion.div>

            {/* Additional Info */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Temperature History */}
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-3xl shadow-card p-8"
              >
                <div className="flex items-center space-x-2 mb-6">
                  <Activity className="w-5 h-5 text-primary-600" />
                  <h3 className="text-lg font-semibold text-primary-900">Thermal Telemetry</h3>
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-primary-500">Current</span>
                    <span className={`text-base font-medium ${batteryData.temperature.current >= 48 ? 'text-rose-600 font-bold' : 'text-primary-900'}`}>
                      {batteryData.temperature.current}°C
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-primary-500">Average</span>
                    <span className="text-base font-medium text-primary-900">{batteryData.temperature.average}°C</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-primary-500">Maximum Recorded</span>
                    <span className={`text-base font-semibold ${batteryData.temperature.max >= 48 ? 'text-rose-600 font-bold' : 'text-primary-900'}`}>
                      {batteryData.temperature.max}°C {batteryData.temperature.max >= 48 && '(Safety Breach)'}
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Charging Cycles */}
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="bg-white rounded-3xl shadow-card p-8"
              >
                <div className="flex items-center space-x-2 mb-6">
                  <TrendingUp className="w-5 h-5 text-primary-600" />
                  <h3 className="text-lg font-semibold text-primary-900">Charging Cycles</h3>
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-primary-500">Total Cycles</span>
                    <span className="text-base font-medium text-primary-900">{batteryData.cycles.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-primary-500">Estimated RUL</span>
                    <span className="text-base font-medium text-primary-900">
                      {evaluation.estimatedRulMonths > 0 ? `${(evaluation.estimatedRulMonths / 12).toFixed(1)} years` : '0 years'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-primary-500">Voltage Anomaly Flag</span>
                    <span className={`text-sm font-semibold ${batteryData.voltageAnomaly ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {batteryData.voltageAnomaly ? 'Detected (Requires Triage)' : 'Normal (< 25mV delta)'}
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Charging Optimization */}
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-white rounded-3xl shadow-card p-8"
              >
                <div className="flex items-center space-x-2 mb-6">
                  <Zap className="w-5 h-5 text-primary-600" />
                  <h3 className="text-lg font-semibold text-primary-900">Smart Charging</h3>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-primary-500 mb-2">Current Habit</p>
                    <div className="px-3 py-2 rounded-lg bg-primary-50">
                      <p className="text-sm font-medium text-primary-900">100% nightly</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-primary-500 mb-2">AI Recommendation</p>
                    <div className="px-3 py-2 rounded-lg bg-success-50 border border-success-200">
                      <p className="text-sm font-medium text-success-900">20-80% daily</p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-primary-100">
                    <p className="text-xs text-primary-500 mb-1">Life Extension</p>
                    <p className="text-xl font-semibold text-success-700">+18% <span className="text-xs text-primary-400 font-normal">(illustrative estimate)</span></p>
                  </div>
                  <div>
                    <p className="text-xs text-primary-500 mb-1">Savings</p>
                    <p className="text-xl font-semibold text-success-700">₹28,000 <span className="text-xs text-primary-400 font-normal">(illustrative estimate)</span></p>
                  </div>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default function PassportPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-primary-50"><Navbar /></div>}>
      <PassportContent />
    </Suspense>
  )
}
