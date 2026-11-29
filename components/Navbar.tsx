'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Battery, ChevronDown, Menu, X } from 'lucide-react'

const coreNavItems = [
  { href: '/', label: 'Home' },
  { href: '/scan', label: 'Scan' },
  { href: '/passport', label: 'Passport' },
  { href: '/intelligence', label: 'Reasoning' },
  { href: '/analysis', label: 'Analysis' },
  { href: '/validation', label: 'Validation' },
  { href: '/economics', label: 'Economics' },
  { href: '/roadmap', label: 'Roadmap' },
  { href: '/about', label: 'About' },
]

const visionNavItems = [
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
  const [visionOpen, setVisionOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const isVisionRoute = visionNavItems.some((item) => item.href === pathname)

  return (
    <nav className="bg-white border-b border-primary-100 sticky top-8 z-40 backdrop-blur-lg bg-white/90">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-3 group flex-shrink-0">
            <div className="w-8 h-8 bg-primary-900 rounded-lg flex items-center justify-center group-hover:scale-105 transition-smooth">
              <Battery className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-semibold text-primary-900">CircularAI India</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-1">
            {coreNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-smooth whitespace-nowrap ${
                  pathname === item.href
                    ? 'bg-primary-900 text-white'
                    : 'text-primary-600 hover:text-primary-900 hover:bg-primary-50'
                }`}
              >
                {item.label}
              </Link>
            ))}

            {/* Vision (not yet built) dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setVisionOpen((prev) => !prev)}
                onBlur={() => setTimeout(() => setVisionOpen(false), 150)}
                className={`inline-flex items-center space-x-1 px-3 py-2 rounded-lg text-sm font-medium transition-smooth whitespace-nowrap ${
                  isVisionRoute
                    ? 'bg-slate-800 text-white'
                    : 'text-primary-600 hover:text-primary-900 hover:bg-primary-50'
                }`}
              >
                <span>Vision (not yet built)</span>
                <ChevronDown className="w-4 h-4" />
              </button>

              {visionOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-lifted border border-primary-100 py-2 z-50">
                  <div className="px-4 py-1.5 border-b border-primary-100">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-400">
                      Illustrative Concepts
                    </p>
                  </div>
                  {visionNavItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setVisionOpen(false)}
                      className={`flex items-center justify-between px-4 py-2 text-sm transition-smooth ${
                        pathname === item.href
                          ? 'bg-primary-900 text-white font-medium'
                          : 'text-primary-700 hover:bg-primary-50'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 font-medium">
                        Concept
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-lg hover:bg-primary-50 text-primary-700"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="lg:hidden pb-4 border-t border-primary-100 pt-3 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {coreNavItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                    pathname === item.href
                      ? 'bg-primary-900 text-white'
                      : 'text-primary-700 bg-primary-50'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-400 mb-1.5">
                Vision (not yet built) — Illustrative concepts
              </p>
              <div className="flex flex-wrap gap-1.5">
                {visionNavItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                      pathname === item.href
                        ? 'bg-slate-800 text-white'
                        : 'text-primary-600 bg-primary-50'
                    }`}
                  >
                    {item.label}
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
