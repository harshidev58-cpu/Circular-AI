'use client'

import Link from 'next/link'

export default function PrototypeBanner() {
  return (
    <aside
      aria-label="Prototype simulated data disclosure"
      className="bg-amber-400 text-black py-2 px-4 text-xs font-semibold border-b-2 border-amber-500 sticky top-0 z-50 shadow-sm"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center space-x-2.5">
        <span className="inline-flex items-center px-2 py-0.5 rounded bg-black text-amber-300 text-[11px] font-black tracking-wider uppercase">
          Prototype
        </span>
        <span className="font-extrabold text-black tracking-wide">
          — simulated data
        </span>
        <span className="text-black/70">•</span>
        <Link
          href="/about"
          className="text-black hover:text-black/80 underline decoration-black font-bold transition-smooth inline-flex items-center space-x-1"
        >
          <span>What&apos;s real vs simulated</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>
    </aside>
  )
}
