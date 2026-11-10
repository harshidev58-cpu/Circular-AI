'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Battery, Search, Bell, User } from 'lucide-react'

export default function Navbar() {
  const pathname = usePathname()
  
  const navItems = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/battery-journey', label: 'Battery Journey' },
    { href: '/passport', label: 'Battery Passport' },
    { href: '/scan', label: 'Scan Tag' },
    { href: '/intelligence', label: 'AI Intelligence' },
    { href: '/mission', label: 'Mission Control' },
    { href: '/roadmap', label: 'Roadmap (Phase 2/3)' },
    { href: '/about', label: 'About' },
  ]

  return (
    <motion.nav
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-white border-b border-primary-100 sticky top-0 z-50 backdrop-blur-lg bg-white/80"
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center space-x-3 group">
            <div className="w-8 h-8 bg-primary-900 rounded-lg flex items-center justify-center group-hover:scale-105 transition-smooth">
              <Battery className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-semibold text-primary-900">CircularAI India</span>
          </Link>

          {/* Navigation */}
          <div className="hidden lg:flex items-center space-x-1 overflow-x-auto">
            {navItems.map((item) => (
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
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-3">
            <button className="p-2 rounded-lg hover:bg-primary-50 transition-smooth">
              <Search className="w-5 h-5 text-primary-600" />
            </button>
            <button className="p-2 rounded-lg hover:bg-primary-50 transition-smooth relative">
              <Bell className="w-5 h-5 text-primary-600" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-critical-500 rounded-full"></span>
            </button>
            <button className="p-2 rounded-lg hover:bg-primary-50 transition-smooth">
              <User className="w-5 h-5 text-primary-600" />
            </button>
          </div>
        </div>
      </div>
    </motion.nav>
  )
}
