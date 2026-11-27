'use client'

import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { Battery } from 'lucide-react'

export default function HomePage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-2xl text-center"
      >
        {/* Battery Icon */}
        <motion.div
          initial={false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="inline-flex items-center justify-center w-24 h-24 mb-8"
        >
          <Battery className="w-20 h-20 text-primary-900" strokeWidth={1.5} />
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-5xl font-semibold text-primary-900 mb-4 tracking-tight"
        >
          Meet Battery IND-EVB-2045
        </motion.h1>

        {/* Battery Details */}
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="space-y-3 mb-8"
        >
          <p className="text-lg text-primary-500">
            <span className="text-primary-700 font-medium">Manufactured</span> January 2024
          </p>
          <p className="text-lg text-primary-500">
            <span className="text-primary-700 font-medium">Profile</span> Sample Fleet Operator (Simulated)
          </p>
          <p className="text-lg text-primary-500">
            <span className="text-primary-700 font-medium">Current Health</span> 76% SoH (Simulated)
          </p>
          <p className="text-lg text-primary-500">
            <span className="text-primary-700 font-medium">Recommended Route</span> SECOND_LIFE (Safety-gated)
          </p>
        </motion.div>

        {/* Subtitle */}
        <motion.p
          initial={false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="text-primary-400 text-base mb-12"
        >
          AI is monitoring continuously.
        </motion.p>

        {/* CTA Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <motion.button
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => router.push('/passport')}
            className="px-10 py-4 bg-primary-900 text-white rounded-full text-lg font-medium shadow-card hover:shadow-lifted transition-smooth"
          >
            Open Battery Passport
          </motion.button>
          <motion.button
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => router.push('/intelligence')}
            className="px-8 py-4 bg-primary-100 text-primary-900 rounded-full text-lg font-medium hover:bg-primary-200 transition-smooth"
          >
            Test Decision Engine
          </motion.button>
        </div>

        {/* Footer */}
        <motion.div
          initial={false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 1.2 }}
          className="mt-16"
        >
          <p className="text-sm text-primary-400">
            CircularAI India
          </p>
          <p className="text-xs text-primary-300 mt-1">
            AI decision layer for the battery lifecycle
          </p>
        </motion.div>
      </motion.div>
    </div>
  )
}
