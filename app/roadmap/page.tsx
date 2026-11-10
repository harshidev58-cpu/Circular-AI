'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { Sun, ShoppingBag, Truck, Building, ArrowRight, Layers, Sparkles } from 'lucide-react'
import Navbar from '@/components/Navbar'

export default function RoadmapPage() {
  const modules = [
    {
      id: 'energy',
      title: 'Energy Intelligence',
      phase: 'Phase 2',
      phaseColor: 'bg-amber-100 text-amber-800 border-amber-200',
      icon: Sun,
      href: '/energy',
      description:
        'AI-optimized charging schedules and grid decarbonization alignment for fleet charging depots and manufacturing plants.',
      features: [
        'Dynamic solar generation peak synchronization',
        'Carbon intensity threshold charging windows',
        'Fleet depot energy cost minimization (illustrative estimate)',
      ],
      timing: 'Phase 2 - after Phase 1 pilot validation',
    },
    {
      id: 'marketplace',
      title: 'Circular Marketplace',
      phase: 'Phase 2',
      phaseColor: 'bg-amber-100 text-amber-800 border-amber-200',
      icon: ShoppingBag,
      href: '/marketplace',
      description:
        'B2B secondary marketplace algorithmically matching retired EV packs with stationary solar grids, hospitals, and telecom tower buyers.',
      features: [
        'Automated health-adjusted pricing valuation (illustrative estimate)',
        'Impedance compatibility matchmaking (90%+ match scoring)',
        'EPR liability transfer & verification protocols',
      ],
      timing: 'Phase 2 - after Phase 1 pilot validation',
    },
    {
      id: 'logistics',
      title: 'Reverse Logistics',
      phase: 'Phase 3',
      phaseColor: 'bg-sky-100 text-sky-800 border-sky-200',
      icon: Truck,
      href: '/logistics',
      description:
        'Dynamic collection routing, hazmat transport tracking, and reverse-logistics dispatch for depleted or damaged battery packs.',
      features: [
        'Optimized multi-stop depot collection circuits',
        'Hazardous materials transport tracking & certified carriers',
        'Fuel and transit time minimization (illustrative estimate)',
      ],
      timing: 'Phase 3 - after Phase 2',
    },
    {
      id: 'government',
      title: 'Government Intelligence',
      phase: 'Phase 3',
      phaseColor: 'bg-sky-100 text-sky-800 border-sky-200',
      icon: Building,
      href: '/government',
      description:
        'Digital twin forecasting and regulatory auditing layer for national infrastructure planning and critical mineral recovery tracking.',
      features: [
        'Macro digital twin retirement forecasts (illustrative estimate)',
        'State-level EPR compliance and circularity scoring',
        'Critical mineral recovery auditing (Lithium, Nickel, Cobalt)',
      ],
      timing: 'Phase 3 - after Phase 2',
    },
  ]

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />

      <main className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-3xl mx-auto mb-12"
        >
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-primary-100 text-primary-800 text-xs font-semibold uppercase tracking-wider mb-4">
            <Layers className="w-3.5 h-3.5" />
            <span>Platform Roadmap • Phase 2 / 3</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold text-primary-900 mb-4 tracking-tight">
            Expansion Roadmap
          </h1>
          <p className="text-lg text-primary-600 leading-relaxed">
            While Phase 1 focuses on the core <strong>AI decision layer for the battery lifecycle</strong> (health monitoring, rules triage, and safety interventions), the following modules expand the ecosystem across energy, marketplace exchange, logistics, and macro governance.
          </p>
        </motion.div>

        {/* Modules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          {modules.map((m, idx) => {
            const Icon = m.icon
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * idx, duration: 0.5 }}
                className="bg-white rounded-3xl p-8 shadow-card border border-primary-100 flex flex-col justify-between hover:border-primary-300 transition-smooth"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-2xl bg-primary-900 text-white flex items-center justify-center">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${m.phaseColor}`}>
                      {m.phase}
                    </span>
                  </div>

                  <h2 className="text-2xl font-semibold text-primary-900 mb-2">{m.title}</h2>
                  <p className="text-sm text-primary-600 mb-6 leading-relaxed">{m.description}</p>

                  <div className="space-y-2.5 mb-6">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary-400">Key Capabilities</p>
                    {m.features.map((feat, fIdx) => (
                      <div key={fIdx} className="text-xs text-primary-700 flex items-start space-x-2">
                        <span className="text-primary-400 mt-0.5">•</span>
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 border-t border-primary-100 flex items-center justify-between">
                  <span className="text-xs font-medium text-primary-400">{m.timing}</span>
                  <Link
                    href={m.href}
                    className="inline-flex items-center space-x-1.5 text-xs font-semibold text-primary-900 hover:text-primary-700 group"
                  >
                    <span>Preview Prototype</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-smooth" />
                  </Link>
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Bottom Banner */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-primary-900 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-1">Live Phase 1 Core Available Now</h3>
              <p className="text-sm text-primary-300">
                Experience the deterministic Decision Engine, Battery Passport, and Mission Control today.
              </p>
            </div>
          </div>
          <Link
            href="/intelligence"
            className="px-6 py-3 bg-white text-primary-900 font-semibold text-xs rounded-xl hover:bg-primary-50 transition-smooth whitespace-nowrap shadow-sm"
          >
            Launch Live AI Reasoning &rarr;
          </Link>
        </motion.div>
      </main>
    </div>
  )
}
