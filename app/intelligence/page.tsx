'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { Battery, CheckCircle, AlertTriangle, RotateCw, Recycle, Wrench, ShieldAlert } from 'lucide-react'
import Navbar from '@/components/Navbar'
import { simulatedBatteries, getBatteryById, SimulatedBattery } from '@/src/data/batteries'
import { decisionEngine, DataTier } from '@/src/lib/decisionEngine'

export default function IntelligencePage() {
  const [selectedBatteryId, setSelectedBatteryId] = useState('IND-EVB-2045')
  const [dataTier, setDataTier] = useState<DataTier>('FULL_BMS')
  const [simulateOod, setSimulateOod] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [currentReasoning, setCurrentReasoning] = useState(0)
  const [showRecommendation, setShowRecommendation] = useState(false)

  const battery: SimulatedBattery = getBatteryById(selectedBatteryId)
  const evaluation = decisionEngine({
    ...battery,
    dataTier,
    outOfDistribution: simulateOod
      ? {
          isOod: true,
          reasons: [
            'Operating condition (e.g., 4 °C / 4A load) falls outside training range',
          ],
        }
      : undefined,
  })

  // Dynamic reasoning steps derived purely from the decision engine's output
  const reasoningSteps = evaluation.reasons.map((text) => {
    const isAlert =
      text.toLowerCase().includes('critical') ||
      text.toLowerCase().includes('hazard') ||
      text.toLowerCase().includes('fault') ||
      text.toLowerCase().includes('breach') ||
      text.toLowerCase().includes('prohibited')
    return {
      text,
      icon: isAlert ? AlertTriangle : CheckCircle,
      isAlert,
    }
  })

  const startAnalysis = () => {
    setIsAnalyzing(true)
    setCurrentReasoning(0)
    setShowRecommendation(false)
  }

  // Handle switching batteries
  const handleSelectBattery = (id: string) => {
    setSelectedBatteryId(id)
    setIsAnalyzing(false)
    setCurrentReasoning(0)
    setShowRecommendation(false)
  }

  useEffect(() => {
    if (isAnalyzing && currentReasoning < reasoningSteps.length) {
      const stepDuration = 900
      const timer = setTimeout(() => {
        setCurrentReasoning((prev) => prev + 1)
      }, stepDuration)
      return () => clearTimeout(timer)
    } else if (currentReasoning === reasoningSteps.length && isAnalyzing) {
      const timer = setTimeout(() => {
        setShowRecommendation(true)
        setIsAnalyzing(false)
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [isAnalyzing, currentReasoning, reasoningSteps.length])

  // Map engine decision to card highlighted
  const isMatch = (id: string) => {
    switch (id) {
      case 'repair':
        return evaluation.decision === 'REPAIR'
      case 'reuse':
        return evaluation.decision === 'CONTINUE_EV'
      case 'second-life':
        return evaluation.decision === 'SECOND_LIFE'
      case 'recycle':
        return evaluation.decision === 'RECYCLE'
      case 'test-required':
        return evaluation.decision === 'TEST_REQUIRED'
      default:
        return false
    }
  }

  const recommendations = [
    {
      id: 'repair',
      title: 'Repair',
      icon: Wrench,
      highlight: isMatch('repair') && showRecommendation,
      opacity: showRecommendation ? (isMatch('repair') ? 1 : 0.3) : 1,
    },
    {
      id: 'reuse',
      title: 'Continue EV',
      icon: RotateCw,
      highlight: isMatch('reuse') && showRecommendation,
      opacity: showRecommendation ? (isMatch('reuse') ? 1 : 0.3) : 1,
    },
    {
      id: 'second-life',
      title: 'Second Life',
      icon: Battery,
      highlight: isMatch('second-life') && showRecommendation,
      opacity: showRecommendation ? (isMatch('second-life') ? 1 : 0.3) : 1,
    },
    {
      id: 'recycle',
      title: 'Recycle',
      icon: Recycle,
      highlight: isMatch('recycle') && showRecommendation,
      opacity: showRecommendation ? (isMatch('recycle') ? 1 : 0.3) : 1,
    },
    {
      id: 'test-required',
      title: 'Test Required',
      icon: ShieldAlert,
      highlight: isMatch('test-required') && showRecommendation,
      opacity: showRecommendation ? (isMatch('test-required') ? 1 : 0.3) : 1,
    },
  ]

  const getDecisionHeadline = () => {
    switch (evaluation.decision) {
      case 'CONTINUE_EV':
        return 'Why Continue EV?'
      case 'REPAIR':
        return 'Why Repair & Service?'
      case 'SECOND_LIFE':
        return 'Why Second Life?'
      case 'RECYCLE':
        return evaluation.triggeredSafetySignal
          ? `Why Mandatory Recycle (Safety Override: ${evaluation.triggeredSafetySignal})?`
          : 'Why Direct Recycle?'
      case 'TEST_REQUIRED':
        return `Why Physical Test Required (Provisional: ${evaluation.provisionalDecision})?`
    }
  }

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold text-primary-900 mb-1">Live AI Reasoning</h1>
              <p className="text-primary-500">
                Transparent multi-factor rules execution by the AI decision layer for the battery lifecycle
              </p>
            </div>

            {/* Battery Selector */}
            <div className="flex items-center space-x-2 bg-white p-2 rounded-2xl border border-primary-200 shadow-soft overflow-x-auto">
              <span className="text-xs text-primary-400 font-medium px-2 whitespace-nowrap">Select Battery:</span>
              {simulatedBatteries.map((b) => (
                <button
                  key={b.id}
                  onClick={() => handleSelectBattery(b.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-smooth ${
                    b.id === selectedBatteryId
                      ? 'bg-primary-900 text-white shadow-sm'
                      : 'text-primary-700 hover:bg-primary-50'
                  }`}
                >
                  {b.id}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Battery Visualization */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2"
          >
            <div className="bg-white rounded-3xl shadow-card p-10 sticky top-24">
              <div className="text-center">
                <div className="flex items-center justify-center space-x-2 mb-2">
                  <span className="text-sm font-semibold text-primary-900">{battery.id}</span>
                  <span className="text-xs text-primary-400">• {battery.chemistry}</span>
                </div>
                <p className="text-xs text-primary-400 mb-6">{battery.vehicle}</p>
                
                {/* Health Display */}
                <div className="mb-8">
                  <motion.div
                    key={`${battery.id}-${battery.soh}`}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    className={`text-7xl font-semibold mb-2 ${
                      battery.soh >= 80 ? 'text-primary-900' : battery.soh >= 60 ? 'text-primary-800' : 'text-rose-700'
                    }`}
                  >
                    {battery.soh}%
                  </motion.div>
                  <p className="text-sm text-primary-500 font-medium">State of Health (SoH)</p>
                </div>

                {/* Info Cards */}
                <div className="space-y-4 mb-8">
                  <div className="bg-primary-50 rounded-2xl p-5 text-left flex justify-between items-center">
                    <div>
                      <p className="text-xs text-primary-500 mb-0.5">Estimated Remaining Life</p>
                      <p className="text-xl font-semibold text-primary-900">
                        {evaluation.estimatedRulMonths > 0
                          ? `${(evaluation.estimatedRulMonths / 12).toFixed(1)} years`
                          : '0 years (Decommission)'}
                      </p>
                    </div>
                    <span className="text-[10px] text-primary-400 uppercase tracking-wider font-medium">illustrative estimate</span>
                  </div>
                  
                  <div className={`rounded-2xl p-5 text-left flex justify-between items-center ${
                    battery.maxTempC >= 48
                      ? 'bg-rose-50 text-rose-800'
                      : battery.maxTempC >= 40
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-emerald-50 text-emerald-800'
                  }`}>
                    <div>
                      <p className="text-xs mb-0.5 opacity-80">Thermal Telemetry</p>
                      <p className="text-xl font-semibold">
                        {battery.maxTempC >= 48 ? 'Critical Hazard' : battery.maxTempC >= 40 ? 'Moderate' : 'Stable'}
                      </p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white/70">
                      Peak {battery.maxTempC}°C
                    </span>
                  </div>
                  
                  <div className="bg-primary-50 rounded-2xl p-5 text-left flex justify-between items-center">
                    <div>
                      <p className="text-xs text-primary-500 mb-0.5">Computed Certainty</p>
                      <p className="text-2xl font-semibold text-primary-900">
                        {evaluation.certainty}%
                      </p>
                      <p className="text-[11px] text-primary-500">
                        SoH [{evaluation.sohInterval[0]}%–{evaluation.sohInterval[1]}%] (±{evaluation.sohUncertaintyPts} pts)
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-primary-400 mb-1">Data Tier</p>
                      <select
                        aria-label="Select telemetry data tier"
                        value={dataTier}
                        onChange={(e) => {
                          setDataTier(e.target.value as DataTier)
                          setIsAnalyzing(false)
                          setCurrentReasoning(0)
                          setShowRecommendation(false)
                        }}
                        className="text-xs font-semibold bg-white border border-primary-200 rounded-lg px-2 py-1 text-primary-800"
                      >
                        <option value="FULL_BMS">FULL_BMS (±2 pts)</option>
                        <option value="SERVICE_CHECK">SERVICE_CHECK (±4 pts)</option>
                        <option value="BASIC">BASIC (±8 pts)</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center space-x-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 cursor-pointer text-left">
                    <input
                      type="checkbox"
                      checked={simulateOod}
                      onChange={(e) => {
                        setSimulateOod(e.target.checked)
                        setIsAnalyzing(false)
                        setCurrentReasoning(0)
                        setShowRecommendation(false)
                      }}
                    />
                    <span>Simulate Out-of-Distribution (unseen temp / load) &rarr; force TEST_REQUIRED</span>
                  </label>
                </div>

                {!isAnalyzing && !showRecommendation && (
                  <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={startAnalysis}
                    className="w-full py-4 bg-primary-900 text-white rounded-2xl font-medium shadow-card hover:shadow-lifted transition-smooth"
                  >
                    Start AI Analysis
                  </motion.button>
                )}

                {isAnalyzing && (
                  <div className="py-4 px-6 bg-primary-900 text-white rounded-2xl text-sm font-medium flex items-center justify-center space-x-2">
                    <div className="w-2 h-2 rounded-full bg-white animate-ping"></div>
                    <span>Evaluating Telemetry Rules...</span>
                  </div>
                )}

                {showRecommendation && (
                  <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={startAnalysis}
                    className="w-full py-3.5 bg-white border border-primary-300 text-primary-900 rounded-2xl text-sm font-medium hover:bg-primary-50 transition-smooth"
                  >
                    Re-Run Decision Engine
                  </motion.button>
                )}
              </div>
            </div>
          </motion.div>

          {/* Analysis & Recommendations */}
          <div className="lg:col-span-3 space-y-6">
            {/* AI Reasoning */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-3xl shadow-card p-10"
            >
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-semibold text-primary-900">Explainable AI Reasoning</h2>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-primary-100 text-primary-800">
                  Step-by-Step Proof
                </span>
              </div>
              <p className="text-primary-500 mb-8">
                Execution trace generated in real-time by the pure deterministic rules engine
              </p>
              
              <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                  {reasoningSteps.slice(0, currentReasoning).map((step, index) => {
                    const Icon = step.icon
                    return (
                      <motion.div
                        key={`${selectedBatteryId}-${index}`}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        className={`flex items-start space-x-4 p-5 rounded-2xl border ${
                          step.isAlert
                            ? 'bg-rose-50 border-rose-200 text-rose-900'
                            : 'bg-emerald-50 border-emerald-100 text-emerald-950'
                        }`}
                      >
                        <Icon
                          className={`w-6 h-6 flex-shrink-0 mt-0.5 ${
                            step.isAlert ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                          strokeWidth={2}
                        />
                        <p className="text-sm md:text-base leading-relaxed text-primary-900 font-medium">{step.text}</p>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>

                {currentReasoning === 0 && !showRecommendation && (
                  <div className="text-center py-12 text-primary-400">
                    <Battery className="w-10 h-10 mx-auto mb-3 opacity-40 animate-pulse" />
                    Click &ldquo;Start AI Analysis&rdquo; to execute the decision engine trace...
                  </div>
                )}
              </div>
            </motion.div>

            {/* Recommendations */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-3xl shadow-card p-10"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-semibold text-primary-900 mb-1">Decision Engine Recommendation</h2>
                  <p className="text-xs text-primary-400">Strict safety-first hierarchy: Safety Violation &rarr; SoH &ge; 80 &rarr; 70-80 Repairable &rarr; 60-80 Second Life &rarr; &lt; 60 Recycle</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {recommendations.map((rec) => {
                  const Icon = rec.icon
                  return (
                    <motion.div
                      key={rec.id}
                      animate={{ opacity: rec.opacity }}
                      transition={{ duration: 0.5 }}
                      className={`rounded-2xl p-7 border-2 transition-all duration-500 ${
                        rec.highlight
                          ? 'border-emerald-500 bg-emerald-50 shadow-lifted ring-2 ring-emerald-400/20'
                          : 'border-primary-100 bg-white'
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
                        rec.highlight
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-primary-50 text-primary-600'
                      }`}>
                        <Icon className="w-6 h-6" strokeWidth={2} />
                      </div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-primary-900">{rec.title}</h3>
                        {rec.highlight && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-600 text-white">
                            Selected
                          </span>
                        )}
                      </div>
                    </motion.div>
                  )
                })}
              </div>

              {showRecommendation && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 p-7 bg-primary-50 rounded-2xl border border-primary-200"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-semibold text-primary-900">{getDecisionHeadline()}</h3>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded bg-white text-primary-700 border border-primary-200">
                      Decision: {evaluation.decision}
                    </span>
                  </div>
                  <div className="space-y-2.5 text-sm text-primary-700">
                    {evaluation.reasons.map((reason, idx) => (
                      <p key={idx} className="flex items-start space-x-2">
                        <span className="text-primary-400">•</span>
                        <span>{reason}</span>
                      </p>
                    ))}
                    <div className="mt-4 bg-white rounded-xl p-4 border border-primary-200 overflow-x-auto">
                      <p className="text-xs font-semibold text-primary-500 uppercase tracking-wider mb-2">
                        Asymmetric Expected-Cost Breakdown (Minimum Cost Wins)
                      </p>
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="border-b border-primary-100 text-primary-500">
                            <th className="py-1.5 pr-3">Action</th>
                            <th className="py-1.5 pr-3">True-Level Prob</th>
                            <th className="py-1.5">Expected Cost</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-primary-100">
                          <tr>
                            <td className="py-1.5 pr-3 font-medium">RECYCLE (Level 0)</td>
                            <td className="py-1.5 pr-3">{(evaluation.levelProbabilities.recycle * 100).toFixed(1)}%</td>
                            <td className="py-1.5 font-semibold">{evaluation.expectedCostByAction.RECYCLE.toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 pr-3 font-medium">SECOND_LIFE / REPAIR (Level 1)</td>
                            <td className="py-1.5 pr-3">{(evaluation.levelProbabilities.secondLifeOrRepair * 100).toFixed(1)}%</td>
                            <td className="py-1.5 font-semibold">{evaluation.expectedCostByAction.SECOND_LIFE_OR_REPAIR.toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 pr-3 font-medium">CONTINUE_EV (Level 2)</td>
                            <td className="py-1.5 pr-3">{(evaluation.levelProbabilities.continueEv * 100).toFixed(1)}%</td>
                            <td className="py-1.5 font-semibold">{evaluation.expectedCostByAction.CONTINUE_EV.toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 pr-3 font-medium">TEST_REQUIRED</td>
                            <td className="py-1.5 pr-3">—</td>
                            <td className="py-1.5 font-semibold">{evaluation.expectedCostByAction.TEST_REQUIRED.toFixed(2)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="pt-4 mt-2 border-t border-primary-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-primary-900 font-medium">
                      <span>
                        Estimated RUL:{' '}
                        <strong>
                          {evaluation.estimatedRulMonths} months
                        </strong>{' '}
                        <span className="text-xs text-primary-500 font-normal">
                          (range {evaluation.rulRangeMonths[0]}–{evaluation.rulRangeMonths[1]} mo, demo estimate)
                        </span>
                      </span>
                      <span>
                        Computed Certainty: <strong>{evaluation.certainty}%</strong>
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  )
}
