'use client'

import Link from 'next/link'

export default function IllustrativeConceptBanner({
  pageTitle,
}: {
  pageTitle?: string
}) {
  return (
    <div
      role="note"
      aria-label="Illustrative concept notice"
      className="bg-slate-900 text-slate-100 border-b border-slate-700 px-4 py-2 text-xs"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30 font-semibold uppercase tracking-wider text-[10px]">
            Illustrative concept
          </span>
          <span className="text-slate-300">
            {pageTitle ? `${pageTitle}: ` : ''}
            Vision module (not yet built). Workflows, forecasts, and figures on this page are illustrative placeholders.
          </span>
        </div>
        <Link
          href="/about"
          className="text-sky-300 hover:text-sky-200 underline font-medium whitespace-nowrap"
        >
          See what&apos;s real vs simulated &rarr;
        </Link>
      </div>
    </div>
  )
}
