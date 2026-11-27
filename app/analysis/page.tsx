'use client'

import { motion } from 'framer-motion'
import { Battery, CheckCircle, AlertTriangle, RotateCw, Recycle, Wrench } from 'lucide-react'
import Navbar from '@/components/Navbar'
import { getBatteryById } from '@/src/data/batteries'
import { decisionEngine } from '@/src/lib/decisionEngine'

export default function AnalysisPage() {
  const battery = getBatteryById('IND-EVB-2045')
  const evaluation = decisionEngine(battery)

  const recommendations = [
    {
      id: 'repair',
      title: 'Repair',
      icon: Wrench,
      recommended: evaluation.decision === 'REPAIR',
      reason: evaluation.decision === 'REPAIR' ? 'Repairable fault detected' : 'Battery requires no module-level repair',
    },
    {
      id: 'reuse',
      title: 'Continue EV',
      icon: RotateCw,
      recommended: evaluation.decision === 'CONTINUE_EV',
      reason: evaluation.decision === 'CONTINUE_EV' ? 'Optimal for continued automotive use' : 'Health below primary automotive threshold',
    },
    {
      id: 'second-life',
      title: 'Second Life',
      icon: Battery,
      recommended: evaluation.decision === 'SECOND_LIFE',
      reason: 'Suitable for stationary solar and grid storage',
      highlight: evaluation.decision === 'SECOND_LIFE',
    },
    {
      id: 'recycle',
      title: 'Recycle',
      icon: Recycle,
      recommended: evaluation.decision === 'RECYCLE',
      reason: evaluation.decision === 'RECYCLE' ? 'Mandatory material recovery protocol' : 'Electrochemical life remains viable',
    },
  ]

  const explainability = [
    { metric: 'Battery health', value: `${battery.soh}%`, status: 'Between 60% and 80% second-life threshold' },
    { metric: 'Thermal history', value: `Stable (${battery.maxTempC}°C max)`, status: 'Within safe operating limits (< 48°C)' },
    { metric: 'Cycle degradation', value: `${battery.cycles.toLocaleString()} cycles`, status: 'Linear degradation pattern' },
    { metric: 'Chemistry compatibility', value: battery.chemistry, status: 'Ideal for stationary BESS and solar applications' },
    { metric: 'Decision Engine Output', value: evaluation.decision, status: `${evaluation.reasons[0]}` },
  ]

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-semibold text-primary-900 mb-2">AI Analysis</h1>
          <p className="text-primary-500">
            Intelligent lifecycle recommendations powered by the AI decision layer for the battery lifecycle
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Battery Visualization */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1"
          >
            <div className="bg-white rounded-3xl shadow-card p-8 sticky top-24">
              <div className="text-center mb-6">
                <p className="text-sm text-primary-500 mb-4">Battery {battery.id}</p>
                
                {/* Health Ring */}
                <div className="relative w-48 h-48 mx-auto mb-6">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="96"
                      cy="96"
                      r="88"
                      fill="none"
                      stroke="#f3f4f6"
                      strokeWidth="12"
                    />
                    <motion.circle
                      cx="96"
                      cy="96"
                      r="88"
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="12"
                      strokeLinecap="round"
                      initial={{ strokeDashoffset: 552 }}
                      animate={{ strokeDashoffset: 552 - (552 * battery.soh) / 100 }}
                      transition={{ duration: 1.5, ease: 'easeOut' }}
                      style={{ strokeDasharray: 552 }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Battery className="w-12 h-12 text-primary-900 mb-2" />
                    <span className="text-4xl font-semibold text-primary-900">{battery.soh}%</span>
                    <span className="text-sm text-primary-500 mt-1">Health</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="bg-primary-50 rounded-xl p-4">
                    <p className="text-xs text-primary-500 mb-1">Estimated Remaining Life</p>
                    <p className="text-2xl font-semibold text-primary-900">
                      {evaluation.estimatedRulMonths} months
                    </p>
                    <span className="text-[10px] text-primary-400 font-normal">
                      Range {evaluation.rulRangeMonths[0]}–{evaluation.rulRangeMonths[1]} mo (demo estimate)
                    </span>
                  </div>
                  
                  <div className="bg-success-50 rounded-xl p-4">
                    <p className="text-xs text-success-600 mb-1">Thermal Telemetry</p>
                    <p className="text-xl font-semibold text-success-700">Stable ({battery.maxTempC}°C)</p>
                  </div>
                  
                  <div className="bg-primary-50 rounded-xl p-4">
                    <p className="text-xs text-primary-500 mb-1">Computed Certainty</p>
                    <p className="text-2xl font-semibold text-primary-900">{evaluation.certainty}%</p>
                    <span className="text-[10px] text-primary-400 font-normal">
                      SoH interval [{evaluation.sohInterval[0]}%–{evaluation.sohInterval[1]}%]
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Recommendations & Explainability */}
          <div className="lg:col-span-2 space-y-6">
            {/* AI Recommendations */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-3xl shadow-card p-8"
            >
              <h2 className="text-xl font-semibold text-primary-900 mb-6">AI Recommendations</h2>
              
              <div className="grid grid-cols-2 gap-4">
                {recommendations.map((rec, index) => {
                  const Icon = rec.icon
                  return (
                    <motion.div
                      key={rec.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.3 + index * 0.05 }}
                      className={`rounded-2xl p-6 border-2 transition-smooth ${
                        rec.highlight
                          ? 'border-success-500 bg-success-50'
                          : rec.recommended
                          ? 'border-primary-200 bg-white hover:border-primary-300'
                          : 'border-primary-100 bg-primary-50 opacity-50'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${
                        rec.highlight
                          ? 'bg-success-500 text-white'
                          : rec.recommended
                          ? 'bg-primary-900 text-white'
                          : 'bg-primary-200 text-primary-500'
                      }`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-lg font-semibold text-primary-900 mb-1">{rec.title}</h3>
                      <p className="text-sm text-primary-500">{rec.reason}</p>
                      {rec.highlight && (
                        <div className="mt-3 px-3 py-1 bg-success-500 text-white text-xs font-medium rounded-lg inline-block">
                          Recommended
                        </div>
                      )}
                    </motion.div>
                  )
                })}
              </div>
            </motion.div>

            {/* Explainability Panel */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white rounded-3xl shadow-card p-8"
            >
              <h2 className="text-xl font-semibold text-primary-900 mb-2">Reasoning</h2>
              <p className="text-primary-500 mb-6">
                Why {evaluation.decision} deployment is recommended by the rules engine
              </p>
              
              <div className="space-y-4">
                {explainability.map((item, index) => (
                  <motion.div
                    key={item.metric}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + index * 0.05 }}
                    className="flex items-start space-x-4 p-4 rounded-xl bg-primary-50"
                  >
                    <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium text-primary-900">{item.metric}</p>
                        <span className="text-sm font-semibold text-primary-700">{item.value}</span>
                      </div>
                      <p className="text-sm text-primary-500">{item.status}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="mt-6 pt-6 border-t border-primary-100 flex items-center justify-between">
                <span className="text-sm text-primary-500">Computed certainty</span>
                <span className="text-2xl font-semibold text-primary-900">{evaluation.certainty}%</span>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  )
}
