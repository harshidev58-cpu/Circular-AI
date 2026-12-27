'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Battery, ChevronDown, Menu, Volume2, VolumeX, X } from 'lucide-react'
import { useLanguage } from '@/components/LanguageContext'

const coreNavItems = [
  { href: '/demo', label: 'Demo' },
  { href: '/scan', label: 'Scan' },
  { href: '/passport', label: 'Passport' },
  { href: '/intelligence', label: 'Reasoning' },
  { href: '/validation', label: 'Evidence' },
  { href: '/about', label: 'About' },
]

const conceptNavItems = [
  { href: '/economics', label: 'Economics' },
  { href: '/analysis', label: 'Analysis' },
  { href: '/roadmap', label: 'Roadmap' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/journey', label: 'Journey' },
  { href: '/battery-journey', label: 'Battery Journey' },
  { href: '/energy', label: 'Energy' },
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/logistics', label: 'Logistics' },
  { href: '/government', label: 'Government' },
  { href: '/command', label: 'Command' },
  { href: '/mission', label: 'Mission' },
]

export default function Navbar() {
  const pathname = usePathname()
  const { lang, setLang, muted, toggleMuted } = useLanguage()
  const [conceptOpen, setConceptOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const isConceptRoute = conceptNavItems.some((item) => item.href === pathname)

  return (
    <nav className="bg-[#1B1B1B]/95 border-b border-white/10 sticky top-7 z-40 backdrop-blur-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-14">
          <Link href="/" className="flex items-center space-x-2.5 group flex-shrink-0">
            <div className="w-8 h-8 bg-[#F28C1E] rounded-lg flex items-center justify-center group-hover:scale-105 transition-smooth">
              <Battery className="w-4 h-4 text-[#1B1B1B]" strokeWidth={2.5} />
            </div>
            <span className="font-heading text-base font-extrabold text-white tracking-tight">
              Circular<span className="text-[#F28C1E]">AI</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-1">
            {coreNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-smooth whitespace-nowrap ${
                  pathname === item.href
                    ? 'bg-[#F28C1E] text-[#1B1B1B] font-bold'
                    : 'text-neutral-300 hover:text-white hover:bg-[#2B2B2B]'
                }`}
              >
                {item.label}
              </Link>
            ))}

            {/* Concept pages dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setConceptOpen((prev) => !prev)}
                onBlur={() => setTimeout(() => setConceptOpen(false), 150)}
                className={`inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-smooth whitespace-nowrap ${
                  isConceptRoute
                    ? 'bg-[#2B2B2B] text-[#F28C1E] border border-[#F28C1E]/40'
                    : 'text-neutral-300 hover:text-white hover:bg-[#2B2B2B]'
                }`}
              >
                <span>Concept pages</span>
                <ChevronDown className="w-4 h-4" />
              </button>

              {conceptOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-[#2B2B2B] rounded-2xl shadow-lifted border border-white/10 py-2 z-50">
                  <div className="px-4 py-1.5 border-b border-white/10">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                      Concept Pages (Not Yet Built)
                    </p>
                  </div>
                  {conceptNavItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setConceptOpen(false)}
                      className={`flex items-center justify-between px-4 py-2 text-xs transition-smooth ${
                        pathname === item.href
                          ? 'bg-[#F28C1E] text-[#1B1B1B] font-bold'
                          : 'text-neutral-200 hover:bg-white/5'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-neutral-300 font-medium">
                        Illustrative
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Language Toggle */}
            <div
              role="group"
              aria-label="Language selector"
              className="ml-2 inline-flex items-center bg-[#2B2B2B] border border-white/10 rounded-lg p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded-md font-semibold transition-smooth ${
                  lang === 'en' ? 'bg-[#F28C1E] text-[#1B1B1B]' : 'text-neutral-300 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`px-2 py-1 rounded-md font-semibold transition-smooth ${
                  lang === 'hi' ? 'bg-[#F28C1E] text-[#1B1B1B]' : 'text-neutral-300 hover:text-white'
                }`}
              >
                हिन्दी
              </button>
            </div>

            {/* Speaker Mute Toggle */}
            <button
              type="button"
              onClick={toggleMuted}
              aria-pressed={muted}
              aria-label={muted ? 'Unmute voice guide' : 'Mute voice guide'}
              title={muted ? 'Voice muted (click to unmute)' : 'Mute voice guide'}
              className={`ml-1.5 p-1.5 rounded-lg border transition-smooth ${
                muted
                  ? 'bg-red-500/20 border-red-400/50 text-red-300'
                  : 'bg-[#2B2B2B] border-white/10 text-neutral-300 hover:text-white'
              }`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="lg:hidden flex items-center space-x-2">
            <button
              type="button"
              onClick={toggleMuted}
              aria-pressed={muted}
              aria-label={muted ? 'Unmute voice guide' : 'Mute voice guide'}
              className={`p-1 rounded-lg border ${
                muted
                  ? 'bg-red-500/20 border-red-400/50 text-red-300'
                  : 'bg-[#2B2B2B] border-white/10 text-neutral-300'
              }`}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <div className="inline-flex items-center bg-[#2B2B2B] border border-white/10 rounded-lg p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded font-semibold ${
                  lang === 'en' ? 'bg-[#F28C1E] text-[#1B1B1B]' : 'text-neutral-300'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`px-2 py-0.5 rounded font-semibold ${
                  lang === 'hi' ? 'bg-[#F28C1E] text-[#1B1B1B]' : 'text-neutral-300'
                }`}
              >
                हिन्दी
              </button>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-lg hover:bg-[#2B2B2B] text-neutral-200"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="lg:hidden pb-4 border-t border-white/10 pt-3 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {coreNavItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                    pathname === item.href
                      ? 'bg-[#F28C1E] text-[#1B1B1B] font-bold'
                      : 'text-neutral-200 bg-[#2B2B2B]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                Concept pages — Illustrative
              </p>
              <div className="flex flex-wrap gap-1.5">
                {conceptNavItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                      pathname === item.href
                        ? 'bg-[#F28C1E] text-[#1B1B1B] font-bold'
                        : 'text-neutral-300 bg-[#2B2B2B]'
                    }`}
                  >
                    {item.label} (Illustrative)
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
