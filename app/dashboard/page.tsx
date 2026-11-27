'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { Battery, AlertTriangle, CheckCircle, RotateCw, Wrench, ShieldAlert, ArrowRight } from 'lucide-react'
import Navbar from '@/components/Navbar'
import IllustrativeConceptBanner from '@/components/IllustrativeConceptBanner'
import { simulatedBatteries } from '@/src/data/batteries'
import { decisionEngine } from '@/src/lib/decisionEngine'

export default function DashboardPage() {
  // Compute every metric dynamically from simulatedBatteries and decisionEngine
  const totalBatteries = simulatedBatteries.length
  const evaluatedBatteries = simulatedBatteries.map((battery) => ({
    battery,
    evaluation: decisionEngine(battery),
  }))

  const safetyAlertsCount = simulatedBatteries.filter(
    (b) => b.maxTempC >= 48 || b.safetyFlag
  ).length

  const decisionsEvaluatedCount = evaluatedBatteries.length

  const outcomeCounts = {
    CONTINUE_EV: evaluatedBatteries.filter((e) => e.evaluation.decision === 'CONTINUE_EV').length,
    REPAIR: evaluatedBatteries.filter((e) => e.evaluation.decision === 'REPAIR').length,
    SECOND_LIFE: evaluatedBatteries.filter((e) => e.evaluation.decision === 'SECOND_LIFE').length,
    RECYCLE: evaluatedBatteries.filter((e) => e.evaluation.decision === 'RECYCLE').length,
  }

  const kpis = [
    { label: 'Total Simulated Batteries', value: String(totalBatteries), icon: Battery, color: 'text-primary-900' },
    { label: 'Decisions Evaluated', value: String(decisionsEvaluatedCount), icon: CheckCircle, color: 'text-primary-900' },
    { label: 'Safety Alerts Flagged', value: String(safetyAlertsCount), icon: AlertTriangle, color: 'text-rose-600' },
    {
      label: 'Outcome Breakdown',
      value: `${outcomeCounts.CONTINUE_EV} EV • ${outcomeCounts.REPAIR} Rep • ${outcomeCounts.SECOND_LIFE} 2nd • ${outcomeCounts.RECYCLE} Rec`,
      icon: RotateCw,
      color: 'text-primary-900',
      isCompact: true,
    },
  ]

  const outcomeBadges = [
    { label: 'CONTINUE_EV', count: outcomeCounts.CONTINUE_EV, bg: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    { label: 'REPAIR', count: outcomeCounts.REPAIR, bg: 'bg-amber-50 text-amber-800 border-amber-200' },
    { label: 'SECOND_LIFE', count: outcomeCounts.SECOND_LIFE, bg: 'bg-teal-50 text-teal-800 border-teal-200' },
    { label: 'RECYCLE', count: outcomeCounts.RECYCLE, bg: 'bg-rose-50 text-rose-800 border-rose-200' },
  ]

  const getDecisionBadge = (decision: string) => {
    switch (decision) {
      case 'CONTINUE_EV':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">CONTINUE_EV</span>
      case 'REPAIR':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">REPAIR</span>
      case 'SECOND_LIFE':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">SECOND_LIFE</span>
      case 'RECYCLE':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">RECYCLE</span>
      case 'TEST_REQUIRED':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">TEST_REQUIRED</span>
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />
      <IllustrativeConceptBanner pageTitle="Platform Dashboard" />
      
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Page Title */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <h1 className="text-4xl font-semibold text-primary-900 mb-2">Dashboard</h1>
          <p className="text-lg text-primary-500">Simulated battery fleet</p>
        </motion.div>

        {/* Computed KPI Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          {kpis.map((kpi, index) => {
            const Icon = kpi.icon
            return (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 + index * 0.05 }}
                className="bg-white rounded-2xl p-6 shadow-soft border border-primary-100 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <Icon className="w-6 h-6 text-primary-600" strokeWidth={1.5} />
                    <span className="text-[10px] uppercase font-bold tracking-wider text-primary-400 bg-primary-50 px-2 py-0.5 rounded">Computed</span>
                  </div>
                  <p className="text-xs text-primary-500 font-medium mb-1">{kpi.label}</p>
                  <p className={`font-semibold ${kpi.isCompact ? 'text-lg text-primary-800' : 'text-3xl text-primary-900'} ${kpi.color}`}>
                    {kpi.value}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </motion.div>

        {/* Outcome Count Breakdown Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8"
        >
          {outcomeBadges.map((badge) => (
            <div
              key={badge.label}
              className={`p-4 rounded-2xl border flex items-center justify-between ${badge.bg}`}
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider">{badge.label}</p>
                <p className="text-xs opacity-75">Triage Count</p>
              </div>
              <span className="text-2xl font-bold">{badge.count}</span>
            </div>
          ))}
        </motion.div>

        {/* Table of Simulated Batteries (Replacing Map) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-white rounded-3xl shadow-card p-8 mb-8 border border-primary-100"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-primary-100 gap-2 mb-6">
            <div>
              <h2 className="text-xl font-semibold text-primary-900">Simulated battery fleet</h2>
              <p className="text-xs text-primary-500 mt-0.5">
                Evaluated in real-time by the pure rules decision engine
              </p>
            </div>
            <span className="text-xs font-semibold text-primary-600 bg-primary-50 px-3 py-1 rounded-full border border-primary-100 self-start sm:self-auto">
              {totalBatteries} Active Simulated Profiles
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-primary-100 text-xs uppercase tracking-wider text-primary-400 font-semibold">
                  <th className="py-3 px-4">Battery ID</th>
                  <th className="py-3 px-4">Chemistry</th>
                  <th className="py-3 px-4">State of Health (SoH)</th>
                  <th className="py-3 px-4">Peak Temp</th>
                  <th className="py-3 px-4">Decision Engine Outcome</th>
                  <th className="py-3 px-4">Rule Confidence</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-50">
                {evaluatedBatteries.map(({ battery, evaluation }) => (
                  <tr key={battery.id} className="hover:bg-primary-50/60 transition-smooth">
                    <td className="py-4 px-4 font-semibold text-primary-900">
                      {battery.id}
                      {battery.safetyFlag && (
                        <span className="ml-2 inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700">
                          Thermal Alert
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-primary-600 font-medium">{battery.chemistry}</td>
                    <td className="py-4 px-4">
                      <span className={`font-semibold ${battery.soh >= 80 ? 'text-emerald-700' : battery.soh >= 60 ? 'text-primary-800' : 'text-rose-700'}`}>
                        {battery.soh}%
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`font-medium ${battery.maxTempC >= 48 ? 'text-rose-600 font-bold' : 'text-primary-700'}`}>
                        {battery.maxTempC}°C
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      {getDecisionBadge(evaluation.decision)}
                    </td>
                    <td className="py-4 px-4 text-primary-700 font-medium">
                      {evaluation.certainty}%
                    </td>
                    <td className="py-4 px-4 text-right">
                      <Link
                        href={`/passport?id=${battery.id}`}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 bg-primary-900 text-white hover:bg-primary-800 rounded-xl text-xs font-medium transition-smooth shadow-sm"
                      >
                        <span>Passport</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </main>
    </div>
  )
}
