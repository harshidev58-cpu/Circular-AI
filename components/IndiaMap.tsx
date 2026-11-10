'use client'

import { motion } from 'framer-motion'
import { useState } from 'react'

export default function IndiaMap() {
  const [hoveredState, setHoveredState] = useState<string | null>(null)

  const states = [
    { name: 'Delhi', x: 45, y: 30, batteries: 124890, color: 'bg-success-500' },
    { name: 'Maharashtra', x: 40, y: 55, batteries: 387210, color: 'bg-success-500' },
    { name: 'Karnataka', x: 42, y: 70, batteries: 289430, color: 'bg-success-500' },
    { name: 'Tamil Nadu', x: 48, y: 80, batteries: 267890, color: 'bg-warning-500' },
    { name: 'West Bengal', x: 70, y: 40, batteries: 198340, color: 'bg-success-500' },
    { name: 'Gujarat', x: 32, y: 42, batteries: 245670, color: 'bg-success-500' },
    { name: 'Rajasthan', x: 35, y: 35, batteries: 156780, color: 'bg-warning-500' },
    { name: 'Uttar Pradesh', x: 52, y: 32, batteries: 421890, color: 'bg-success-500' },
    { name: 'Madhya Pradesh', x: 47, y: 43, batteries: 178920, color: 'bg-success-500' },
    { name: 'Telangana', x: 48, y: 62, batteries: 198760, color: 'bg-success-500' },
  ]

  return (
    <div className="bg-white rounded-3xl shadow-card p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-primary-900">Battery Distribution</h2>
          <p className="text-sm text-primary-500 mt-1">Real-time national coverage</p>
        </div>
        <div className="flex items-center space-x-6 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-2.5 h-2.5 rounded-full bg-success-500"></div>
            <span className="text-primary-500">Healthy</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2.5 h-2.5 rounded-full bg-warning-500"></div>
            <span className="text-primary-500">Monitor</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2.5 h-2.5 rounded-full bg-critical-500"></div>
            <span className="text-primary-500">Critical</span>
          </div>
        </div>
      </div>

      <div className="relative w-full h-96 bg-primary-50 rounded-2xl overflow-hidden">
        {/* Simplified India Map Background */}
        <svg viewBox="0 0 100 100" className="w-full h-full opacity-20">
          <path
            d="M 30 20 L 35 18 L 40 20 L 45 18 L 50 20 L 55 22 L 60 20 L 65 22 L 70 25 L 72 30 L 75 35 L 75 40 L 73 45 L 70 50 L 68 55 L 65 60 L 60 65 L 55 70 L 50 75 L 48 82 L 45 88 L 42 90 L 38 88 L 35 85 L 32 80 L 30 75 L 28 70 L 25 65 L 23 60 L 22 55 L 20 50 L 20 45 L 22 40 L 25 35 L 28 30 L 30 25 Z"
            fill="currentColor"
            className="text-primary-300"
          />
        </svg>

        {/* Battery Clusters */}
        {states.map((state, index) => (
          <motion.div
            key={state.name}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, delay: index * 0.05 }}
            className="absolute"
            style={{ left: `${state.x}%`, top: `${state.y}%` }}
            onMouseEnter={() => setHoveredState(state.name)}
            onMouseLeave={() => setHoveredState(null)}
          >
            <motion.div
              whileHover={{ scale: 1.5 }}
              className={`w-4 h-4 rounded-full ${state.color} shadow-lifted cursor-pointer`}
            >
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className={`w-full h-full rounded-full ${state.color} opacity-50`}
              />
            </motion.div>

            {hoveredState === state.name && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute left-6 top-0 bg-white rounded-xl shadow-lifted p-3 whitespace-nowrap z-10"
              >
                <p className="text-sm font-semibold text-primary-900">{state.name}</p>
                <p className="text-xs text-primary-600">{state.batteries.toLocaleString()} batteries</p>
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  )
}
