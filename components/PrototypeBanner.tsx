'use client'

import Link from 'next/link'

export default function PrototypeBanner() {
  return (
    <aside
      aria-label="Prototype sample data disclosure"
      className="bg-[#141414] text-neutral-200 py-1 px-3 text-[11px] border-b border-[#F28C1E]/40 sticky top-0 z-50"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#F28C1E] text-[#1B1B1B] text-[10px] font-extrabold tracking-wider uppercase">
          Prototype
        </span>
        <span className="font-semibold text-neutral-200">
          — sample data
        </span>
        <span className="text-neutral-500">•</span>
        <Link
          href="/about"
          className="text-[#F28C1E] hover:underline font-medium inline-flex items-center space-x-1"
        >
          <span>What&apos;s real vs sample</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>
    </aside>
  )
}
