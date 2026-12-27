'use client'

import { useState } from 'react'
import { Info } from 'lucide-react'

export default function InfoTooltip({
  label,
  text,
}: {
  label: string
  text: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <span className="relative inline-flex items-center ml-1">
      <button
        type="button"
        aria-label={`About ${label}`}
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        onBlur={() => setOpen(false)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="text-neutral-400 hover:text-[#F28C1E] focus:text-[#F28C1E] focus:outline-none rounded-full p-0.5"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 rounded-xl bg-[#141414] text-neutral-100 text-[11px] leading-snug border border-white/15 shadow-lifted z-50 pointer-events-none"
        >
          <strong className="text-[#F28C1E] block mb-0.5">{label}</strong>
          {text}
        </span>
      )}
    </span>
  )
}
