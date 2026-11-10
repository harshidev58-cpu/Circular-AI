'use client'

import { motion } from 'framer-motion'
import { LucideIcon } from 'lucide-react'

interface KPICardProps {
  label: string
  value: string
  icon: LucideIcon
  trend: string
  color: string
}

export default function KPICard({ label, value, icon: Icon, trend, color }: KPICardProps) {
  const isPositive = trend.startsWith('+')
  const isNegative = trend.startsWith('-')

  return (
    <motion.div
      whileHover={{ y: -2, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }}
      className="bg-white rounded-2xl p-6 shadow-card transition-smooth cursor-pointer"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-xl bg-primary-50 ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span
          className={`text-sm font-medium px-2 py-1 rounded-lg ${
            isPositive
              ? 'text-success-700 bg-success-50'
              : isNegative && label === 'Critical Alerts'
              ? 'text-success-700 bg-success-50'
              : isNegative
              ? 'text-critical-700 bg-critical-50'
              : 'text-primary-600 bg-primary-50'
          }`}
        >
          {trend}
        </span>
      </div>
      <div>
        <p className="text-primary-500 text-sm mb-1">{label}</p>
        <p className="text-3xl font-semibold text-primary-900">{value}</p>
      </div>
    </motion.div>
  )
}
