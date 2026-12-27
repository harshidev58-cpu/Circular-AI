'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { Cpu, Database, Landmark, CheckCircle, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react'
import Navbar from '@/components/Navbar'
import rawV4 from '@/validation/results_v4.json'

const v4 = rawV4 as Record<string, any>
const v4Ridge = v4.pooled_nested_lobo.ridge

export default function AboutPage() {
  const sections = [
    {
      id: 'logic',
      title: "Decision Logic: Real & Live",
      tag: "Live Execution",
      tagColor: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
      icon: Cpu,
      summary:
        "The decision engine running in this demo is pure, explainable, and executes deterministic rules live on every battery profile.",
      points: [
        "Pure rules engine (src/lib/decisionEngine.ts) evaluates multi-factor battery telemetry in real-time.",
        "Zero-compromise safety rule: Any safety flag (e.g., peak temperature ≥ 48°C — assumption, pending expert review — or thermal runaway hazard) triggers immediate RECYCLE (never reuse).",
        "Asymmetric expected-cost routing: models true SoH ~ Normal(estimate, sigma) and minimizes expected cost across RECYCLE, SECOND_LIFE/REPAIR, CONTINUE_EV, and TEST_REQUIRED (default C_UNSAFE=10, C_WASTE=1, C_TEST=0.5, all assumptions pending expert review).",
        `Full explainability: Every decision produces true-level probabilities, expected cost per action, a demo RUL range, and audit-ready reasoning sentences. Empirical validation on NASA PCoE (base_8 + op_cond: ${v4.dataset.cells} cells, ${v4.dataset.total_cycles.toLocaleString()} cycles) is reported on /validation (SoH MAE ${v4Ridge.soh_mae_pts} pts, ${v4Ridge.unsafe_pct}% unsafe rate [${v4Ridge.unsafe_count}/${v4Ridge.n}], ${v4Ridge.test_required_pct}% TEST_REQUIRED).`,
      ],
    },
    {
      id: 'telemetry',
      title: "Battery Telemetry: Simulated",
      tag: "Synthetic Data",
      tagColor: "bg-[#F28C1E]/15 text-[#F28C1E] border-[#F28C1E]/30",
      icon: Database,
      summary:
        "The telemetry feeds and fleet sensor values shown across this interface are simulated for demonstration purposes.",
      points: [
        "The 6 battery profiles (IND-EVB-2045, IND-EVB-4178, etc.) are synthetic test benchmarks designed to represent Indian EV fleet archetypes (e-buses, commercial fleets, passenger EVs).",
        "Live sensor parameters—such as thermals, cell balancing voltage deltas, and cycle degradation—simulate real-world battery management system (BMS) data feeds.",
        "Physical logistics vehicle dispatching and reverse logistics truck tracking are simulated demonstration workflows.",
        "All projected macroeconomic statistics (such as 2034 retirement forecasts, rupee valuations, job projections, and percentage savings) are illustrative estimates.",
      ],
    },
    {
      id: 'identity',
      title: "Identity Layer: NITI Aayog Initiative",
      tag: "National Context",
      tagColor: "bg-sky-500/15 text-sky-300 border-sky-500/30",
      icon: Landmark,
      summary:
        "The national Digital Battery Passport identity framework is being established by NITI Aayog; CircularAI is the decision layer on top.",
      points: [
        "India's statutory Digital Battery Passport and national registry framework are being architected by NITI Aayog and the Ministry of Heavy Industries.",
        "CircularAI does not attempt to rebuild government registry hardware or statutory identity databases.",
        "CircularAI is the intelligent AI decision layer: we ingest standardized identity and telemetry data to automate critical lifecycle triage, prevent thermal disasters, and match batteries to second-life buyers.",
        "This clear separation of concerns ensures rapid public-private synergy without redundant digital infrastructure.",
      ],
    },
  ]

  return (
    <div className="min-h-screen bg-[#1B1B1B] text-neutral-100">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-3xl mx-auto mb-12"
        >
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#2B2B2B] border border-white/10 text-[#F28C1E] text-xs font-bold uppercase tracking-wider mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Honesty &amp; Architectural Transparency</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white mb-4 tracking-tight">
            What&apos;s <span className="text-[#F28C1E]">Real</span> vs Simulated
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
            CircularAI India is an AI decision layer for the battery lifecycle. Here is a clear, transparent breakdown of what is live code, what is simulated, and where national standards apply.
          </p>
        </motion.div>

        {/* Breakdown Cards */}
        <div className="space-y-6 mb-12">
          {sections.map((section, idx) => {
            const Icon = section.icon
            return (
              <motion.div
                key={section.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * idx, duration: 0.5 }}
                className="bg-[#2B2B2B] rounded-2xl p-6 md:p-8 shadow-card border border-white/10"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-white/10 gap-3 mb-5">
                  <div className="flex items-center space-x-4">
                    <div className="w-11 h-11 rounded-xl bg-[#F28C1E] text-[#1B1B1B] flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl sm:text-2xl font-extrabold text-white">{section.title}</h2>
                      <p className="text-xs text-neutral-400 mt-0.5">CircularAI System Architecture</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold border self-start sm:self-auto ${section.tagColor}`}>
                    {section.tag}
                  </span>
                </div>

                <p className="text-sm sm:text-base text-neutral-200 font-medium mb-5 leading-relaxed">
                  {section.summary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {section.points.map((pt, pIdx) => (
                    <div
                      key={pIdx}
                      className="p-4 rounded-xl bg-[#1B1B1B] text-xs md:text-sm text-neutral-300 flex items-start space-x-3 border border-white/10"
                    >
                      <CheckCircle className="w-4 h-4 text-[#F28C1E] flex-shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{pt}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Interactive Verification CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-[#2B2B2B] rounded-2xl p-8 md:p-10 text-white text-center shadow-card border border-[#F28C1E]/40"
        >
          <h3 className="text-2xl font-extrabold mb-3">Test the Decision Engine in Real-Time</h3>
          <p className="text-neutral-300 max-w-2xl mx-auto mb-7 text-sm leading-relaxed">
            See the pure rules decision engine in action across different State of Health percentages, cell thermal anomalies, and repairable fault scenarios.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/intelligence"
              className="px-7 py-3 bg-[#F28C1E] hover:bg-[#e07d12] text-[#1B1B1B] rounded-xl font-bold text-sm transition-smooth shadow-sm inline-flex items-center space-x-2"
            >
              <span>Explore Live AI Reasoning</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/passport"
              className="px-7 py-3 bg-[#1B1B1B] hover:bg-neutral-800 text-white rounded-xl font-semibold text-sm transition-smooth border border-white/15 inline-flex items-center space-x-2"
            >
              <span>View Battery Passport</span>
            </Link>
          </div>
        </motion.div>
      </main>
    </div>
  )
}
