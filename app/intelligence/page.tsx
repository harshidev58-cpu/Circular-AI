'use client'

import { useState, useEffect } from 'react'
import {
  AlertTriangle,
  Battery,
  CheckCircle,
  Recycle,
  RotateCw,
  ShieldAlert,
  Sliders,
  Wrench,
} from 'lucide-react'
import Navbar from '@/components/Navbar'
import { simulatedBatteries, getBatteryById, SimulatedBattery } from '@/src/data/batteries'
import {
  COST_CONFIG,
  decisionEngine,
  type DataTier,
} from '@/src/lib/decisionEngine'

export default function IntelligencePage() {
  const [selectedBatteryId, setSelectedBatteryId] = useState('IND-EVB-2045')
  const baseBattery: SimulatedBattery = getBatteryById(selectedBatteryId)

  const [soh, setSoh] = useState<number>(baseBattery.soh)
  const [maxTempC, setMaxTempC] = useState<number>(baseBattery.maxTempC)
  const [safetyFlag, setSafetyFlag] = useState<boolean>(Boolean(baseBattery.safetyFlag))
  const [dataTier, setDataTier] = useState<DataTier>('FULL_BMS')
  const [simulateOod, setSimulateOod] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [currentReasoning, setCurrentReasoning] = useState(0)
  const [showRecommendation, setShowRecommendation] = useState(true)

  const handleSelectBattery = (id: string) => {
    const b = getBatteryById(id)
    setSelectedBatteryId(id)
    setSoh(b.soh)
    setMaxTempC(b.maxTempC)
    setSafetyFlag(Boolean(b.safetyFlag))
    setDataTier('FULL_BMS')
    setSimulateOod(false)
    setIsAnalyzing(false)
    setCurrentReasoning(0)
    setShowRecommendation(true)
  }

  const applySafetyOverridePreset = () => {
    setSoh(92)
    setMaxTempC(52)
    setSafetyFlag(true)
    setDataTier('FULL_BMS')
    setSimulateOod(false)
    setIsAnalyzing(false)
    setShowRecommendation(true)
  }

  const evaluation = decisionEngine({
    ...baseBattery,
    soh,
    maxTempC,
    safetyFlag,
    dataTier,
    outOfDistribution: simulateOod
      ? {
          isOod: true,
          reasons: ['Operating condition falls outside training range'],
        }
      : undefined,
  })

  const reasoningSteps = evaluation.reasons

  useEffect(() => {
    if (isAnalyzing && currentReasoning < reasoningSteps.length) {
      const timer = setTimeout(() => setCurrentReasoning((p) => p + 1), 650)
      return () => clearTimeout(timer)
    } else if (isAnalyzing && currentReasoning >= reasoningSteps.length) {
      setShowRecommendation(true)
      setIsAnalyzing(false)
    }
  }, [isAnalyzing, currentReasoning, reasoningSteps.length])

  const startAnalysis = () => {
    setIsAnalyzing(true)
    setCurrentReasoning(0)
    setShowRecommendation(false)
  }

  const costRatio = COST_CONFIG.C_UNSAFE / COST_CONFIG.C_WASTE
  const costBars = [
    {
      key: 'RECYCLE',
      label: 'RECYCLE (Level 0)',
      cost: evaluation.expectedCostByAction.RECYCLE,
      active: evaluation.decision === 'RECYCLE',
    },
    {
      key: 'SECOND_LIFE_OR_REPAIR',
      label: 'SECOND_LIFE / REPAIR (Level 1)',
      cost: evaluation.expectedCostByAction.SECOND_LIFE_OR_REPAIR,
      active: evaluation.decision === 'SECOND_LIFE' || evaluation.decision === 'REPAIR',
    },
    {
      key: 'CONTINUE_EV',
      label: 'CONTINUE_EV (Level 2)',
      cost: evaluation.expectedCostByAction.CONTINUE_EV,
      active: evaluation.decision === 'CONTINUE_EV',
    },
    {
      key: 'TEST_REQUIRED',
      label: 'TEST_REQUIRED',
      cost: evaluation.expectedCostByAction.TEST_REQUIRED,
      active: evaluation.decision === 'TEST_REQUIRED',
    },
  ]
  const maxCost = Math.max(1, ...costBars.map((b) => b.cost))

  const routeCards = [
    { id: 'REPAIR', title: 'Repair', icon: Wrench },
    { id: 'CONTINUE_EV', title: 'Continue EV', icon: RotateCw },
    { id: 'SECOND_LIFE', title: 'Second Life', icon: Battery },
    { id: 'RECYCLE', title: 'Recycle', icon: Recycle },
    { id: 'TEST_REQUIRED', title: 'Test Required', icon: ShieldAlert },
  ]

  return (
    <div className="min-h-screen bg-[#1B1B1B] text-neutral-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header + Sample Selector */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#F28C1E] mb-1">
              Asymmetric Expected-Cost Engine
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
              Live AI <span className="text-[#F28C1E]">Reasoning</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#2B2B2B] p-1.5 rounded-xl border border-white/10">
            {simulatedBatteries.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => handleSelectBattery(b.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-smooth ${
                  b.id === selectedBatteryId
                    ? 'bg-[#F28C1E] text-[#1B1B1B] font-bold'
                    : 'text-neutral-300 hover:bg-white/5'
                }`}
              >
                {b.id}
              </button>
            ))}
          </div>
        </div>

        {/* Top Row: What-If Panel + Expected-Cost Horizontal Bars */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* (b) What-If Panel + (c) Safety Override Preset */}
          <div className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-[#F28C1E]" />
                <h2 className="text-lg font-extrabold text-white">What-If Simulator</h2>
              </div>
              <button
                type="button"
                onClick={applySafetyOverridePreset}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center space-x-1.5 transition-smooth"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Try the safety override</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-medium text-neutral-200 mb-1">
                  <span>Estimated SoH (%)</span>
                  <span className="font-bold text-[#F28C1E]">{soh}%</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={100}
                  step={1}
                  value={soh}
                  onChange={(e) => setSoh(Number(e.target.value))}
                  className="w-full accent-[#F28C1E]"
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-neutral-200 mb-1">
                  <span>Max Temperature (°C)</span>
                  <span className={`font-bold ${maxTempC >= 48 ? 'text-rose-400' : 'text-white'}`}>
                    {maxTempC} °C
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={65}
                  step={1}
                  value={maxTempC}
                  onChange={(e) => setMaxTempC(Number(e.target.value))}
                  className="w-full accent-[#F28C1E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-neutral-400 mb-1">Data Tier (σ)</label>
                  <select
                    aria-label="Select telemetry data tier"
                    value={dataTier}
                    onChange={(e) => setDataTier(e.target.value as DataTier)}
                    className="w-full bg-[#1B1B1B] border border-white/15 rounded-xl px-3 py-2 text-xs font-semibold text-white"
                  >
                    <option value="FULL_BMS">FULL_BMS (±2 pts)</option>
                    <option value="SERVICE_CHECK">SERVICE_CHECK (±4 pts)</option>
                    <option value="BASIC">BASIC (±8 pts)</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end space-y-2">
                  <label className="flex items-center space-x-2 text-xs text-rose-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={safetyFlag}
                      onChange={(e) => setSafetyFlag(e.target.checked)}
                    />
                    <span>Diagnostic Safety Flag</span>
                  </label>
                  <label className="flex items-center space-x-2 text-xs text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simulateOod}
                      onChange={(e) => setSimulateOod(e.target.checked)}
                    />
                    <span>Out-of-Distribution Input</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-neutral-400">Live Engine Verdict</p>
                <p className="text-xl font-extrabold text-[#F28C1E]">{evaluation.decision}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-neutral-400">Certainty / Interval</p>
                <p className="text-sm font-bold text-white">
                  {evaluation.certainty}% • [{evaluation.sohInterval[0]}%–{evaluation.sohInterval[1]}%]
                </p>
              </div>
            </div>
          </div>

          {/* (a) Horizontal Bars of Expected Cost per Action */}
          <div className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-white mb-1">
                Expected Cost by Action (Minimum Wins)
              </h2>
              <p className="text-xs text-[#F28C1E] font-medium mb-5">
                unsafe reuse costs {costRatio}x a wasted battery (C_UNSAFE={COST_CONFIG.C_UNSAFE}, C_WASTE={COST_CONFIG.C_WASTE}, C_TEST={COST_CONFIG.C_TEST})
              </p>

              <div className="space-y-3.5">
                {costBars.map((bar) => {
                  const pct = Math.min(100, Math.max(4, (bar.cost / maxCost) * 100))
                  return (
                    <div key={bar.key}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className={bar.active ? 'font-bold text-[#F28C1E]' : 'text-neutral-300'}>
                          {bar.label} {bar.active ? '✓ Chosen' : ''}
                        </span>
                        <span className="font-mono text-white font-semibold">
                          {bar.cost.toFixed(2)}
                        </span>
                      </div>
                      <div className="h-3.5 bg-[#1B1B1B] rounded-lg overflow-hidden border border-white/10">
                        <div
                          className={`h-full rounded-lg transition-all duration-300 ${
                            bar.active ? 'bg-[#F28C1E]' : 'bg-neutral-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-neutral-400">
              <span>
                P(&lt;60%)={(evaluation.levelProbabilities.recycle * 100).toFixed(1)}% • P(60–80%)={(evaluation.levelProbabilities.secondLifeOrRepair * 100).toFixed(1)}% • P(&ge;80%)={(evaluation.levelProbabilities.continueEv * 100).toFixed(1)}%
              </span>
              <button
                type="button"
                onClick={startAnalysis}
                className="px-3 py-1.5 bg-[#1B1B1B] hover:bg-neutral-800 border border-white/15 rounded-lg text-white font-semibold"
              >
                Replay Trace
              </button>
            </div>
          </div>
        </div>

        {/* Route Cards + Audit Trace */}
        <div className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-6 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {routeCards.map((rc) => {
              const Icon = rc.icon
              const active = evaluation.decision === rc.id
              return (
                <div
                  key={rc.id}
                  className={`rounded-xl p-4 border text-center transition-smooth ${
                    active
                      ? 'bg-[#F28C1E] text-[#1B1B1B] border-[#F28C1E] font-bold'
                      : 'bg-[#1B1B1B] text-neutral-400 border-white/10 opacity-60'
                  }`}
                >
                  <Icon className="w-5 h-5 mx-auto mb-1.5" />
                  <p className="text-xs font-bold">{rc.title}</p>
                </div>
              )
            })}
          </div>

          <div>
            <h3 className="text-base font-extrabold text-white mb-3">
              Explainable Reasoning Trace
            </h3>
            <div className="space-y-2">
              {(isAnalyzing
                ? reasoningSteps.slice(0, currentReasoning)
                : showRecommendation
                ? reasoningSteps
                : []
              ).map((reason, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[#1B1B1B] border border-white/10 text-xs text-neutral-200 flex items-start space-x-2.5"
                >
                  <CheckCircle className="w-4 h-4 text-[#F28C1E] flex-shrink-0 mt-0.5" />
                  <span>{reason}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
