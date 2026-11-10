'use client'

import { motion } from 'framer-motion'
import { CheckCircle, Info, AlertTriangle } from 'lucide-react'

interface TimelineEventProps {
  time: string
  title: string
  description: string
  type: 'success' | 'info' | 'warning'
  isLive?: boolean
}

export default function TimelineEvent({ time, title, description, type, isLive = false }: TimelineEventProps) {
  const icons = {
    success: CheckCircle,
    info: Info,
    warning: AlertTriangle,
  }

  const colors = {
    success: 'text-success-600 bg-success-50',
    info: 'text-primary-600 bg-primary-50',
    warning: 'text-warning-600 bg-warning-50',
  }

  const Icon = icons[type]

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ x: 4 }}
      className={`flex items-start space-x-5 p-5 rounded-2xl hover:bg-primary-50 transition-smooth cursor-pointer border ${
        isLive ? 'border-primary-200 bg-primary-25' : 'border-transparent'
      }`}
    >
      <div className={`p-3 rounded-xl ${colors[type]} flex-shrink-0`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-base font-medium text-primary-900 mb-1">{title}</p>
        <p className="text-sm text-primary-500 mb-2">{description}</p>
        <p className="text-xs text-primary-400">{time}</p>
      </div>
    </motion.div>
  )
}
