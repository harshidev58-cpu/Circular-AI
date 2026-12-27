'use client'

import { useRouter } from 'next/navigation'
import { Battery, ArrowRight, ShieldCheck } from 'lucide-react'
import Navbar from '@/components/Navbar'
import { getBatteryById } from '@/src/data/batteries'
import { decisionEngine } from '@/src/lib/decisionEngine'

export default function HomePage() {
  const router = useRouter()
  const battery = getBatteryById('IND-EVB-2045')
  const evaluation = decisionEngine(battery)

  return (
    <div className="min-h-screen bg-[#1B1B1B] text-neutral-100 flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-2xl bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-8 md:p-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#F28C1E]/15 border border-[#F28C1E]/30 mb-6">
            <Battery className="w-9 h-9 text-[#F28C1E]" strokeWidth={1.75} />
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white mb-4 tracking-tight">
            Circular<span className="text-[#F28C1E]">AI</span> India
          </h1>

          <p className="text-sm sm:text-base text-neutral-300 max-w-xl mx-auto mb-8 leading-relaxed">
            Safety-first, uncertainty-aware decision layer for EV battery triage: <strong className="text-white">CONTINUE_EV</strong>, <strong className="text-white">REPAIR</strong>, <strong className="text-white">SECOND_LIFE</strong>, <strong className="text-white">RECYCLE</strong>, or <strong className="text-white">TEST_REQUIRED</strong>.
          </p>

          <div className="bg-[#1B1B1B] rounded-2xl border border-white/10 p-5 mb-8 text-left grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-neutral-400">Sample Pack</p>
              <p className="text-sm font-semibold text-white mt-0.5">{battery.id}</p>
            </div>
            <div>
              <p className="text-neutral-400">Measured SoH (sample)</p>
              <p className="text-sm font-semibold text-white mt-0.5">{battery.soh}% • {battery.chemistry}</p>
            </div>
            <div>
              <p className="text-neutral-400">Engine Verdict</p>
              <p className="text-sm font-semibold text-[#F28C1E] mt-0.5">
                {evaluation.decision} ({evaluation.certainty}%)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push('/demo')}
              className="px-8 py-3.5 bg-[#F28C1E] hover:bg-[#e07d12] text-[#1B1B1B] rounded-xl text-base font-bold shadow-card transition-smooth inline-flex items-center space-x-2"
            >
              <span>Start demo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => router.push('/validation')}
              className="px-6 py-3.5 bg-[#1B1B1B] hover:bg-neutral-800 text-neutral-100 border border-white/15 rounded-xl text-sm font-semibold transition-smooth inline-flex items-center space-x-2"
            >
              <ShieldCheck className="w-4 h-4 text-[#F28C1E]" />
              <span>View NASA Evidence</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
