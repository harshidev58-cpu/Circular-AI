'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  Factory, 
  Truck, 
  Battery, 
  Activity, 
  TrendingDown, 
  Brain, 
  CheckCircle,
  ShoppingCart,
  Sun,
  Clock,
  Recycle,
  Zap,
  RotateCw
} from 'lucide-react'

import { getBatteryById } from '@/src/data/batteries'
import { decisionEngine } from '@/src/lib/decisionEngine'
import IllustrativeConceptBanner from '@/components/IllustrativeConceptBanner'

const battery2045 = getBatteryById('IND-EVB-2045')
const eval2045 = decisionEngine(battery2045)
const rulYears = (eval2045.estimatedRulMonths / 12).toFixed(1)

const journeySteps = [
  { id: 1, title: 'Manufactured', subtitle: `${battery2045.manufacturer} • January 2024`, icon: Factory, duration: 2000 },
  { id: 2, title: 'Installed', subtitle: `${battery2045.owner} • ${battery2045.vehicle}`, icon: Truck, duration: 2000 },
  { id: 3, title: 'Charging', subtitle: `${battery2045.cycles.toLocaleString()} cycles completed • Health optimal`, icon: Battery, duration: 2000 },
  { id: 4, title: 'Health Monitoring', subtitle: 'AI tracking temperature, voltage, capacity', icon: Activity, duration: 2000 },
  { id: 5, title: 'AI Detects Degradation', subtitle: `Health tracking: ${battery2045.soh}% • Within second-life threshold`, icon: TrendingDown, duration: 2000 },
  { id: 6, title: 'AI Begins Analysis', subtitle: 'Evaluating second-life opportunities', icon: Brain, duration: 2000 },
  { id: 7, title: 'Recommendation', subtitle: `Decision Engine Output: ${eval2045.decision}`, icon: CheckCircle, duration: 2000 },
  { id: 8, title: 'Marketplace', subtitle: 'Matched with clean energy storage grid', icon: ShoppingCart, duration: 2000 },
  { id: 9, title: 'Pickup', subtitle: 'Route optimized • 14km • Fuel saved', icon: Truck, duration: 2000 },
  { id: 10, title: 'Solar Deployment', subtitle: 'Powering renewable energy storage', icon: Sun, duration: 2000 },
  { id: 11, title: 'Years Later', subtitle: `${rulYears} additional years of service (Decision Engine estimated RUL)`, icon: Clock, duration: 2000 },
  { id: 12, title: 'Recycling', subtitle: 'End of life • Materials recovery initiated', icon: Recycle, duration: 2000 },
  { id: 13, title: 'Recovered Materials', subtitle: 'Lithium, Cobalt, Nickel extracted', icon: Zap, duration: 2000 },
  { id: 14, title: 'New Battery Manufactured', subtitle: 'Circular journey enables new battery', icon: RotateCw, duration: 2000 },
]

export default function JourneyPage() {
  const [currentStep, setCurrentStep] = useState(0)
  const [isComplete, setIsComplete] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (currentStep < journeySteps.length) {
      const timer = setTimeout(() => {
        setCurrentStep(prev => prev + 1)
      }, journeySteps[currentStep]?.duration || 3000)
      
      return () => clearTimeout(timer)
    } else if (currentStep === journeySteps.length) {
      setIsComplete(true)
    }
  }, [currentStep])

  const handleComplete = () => {
    router.push('/dashboard')
  }

  if (isComplete) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <IllustrativeConceptBanner pageTitle="Circular Journey" />
        <div className="flex-1 flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-3xl"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 1 }}
          >
            <CheckCircle className="w-20 h-20 text-success-600 mx-auto mb-8" strokeWidth={1.5} />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            className="text-6xl font-semibold text-primary-900 mb-6 tracking-tight"
          >
            Circular Journey Complete
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="text-xl text-primary-500 mb-4"
          >
            Every Battery. Every Journey. Intelligently Managed.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9, duration: 0.8 }}
            className="space-y-2 mb-12"
          >
            <p className="text-lg text-primary-900 font-medium">CircularAI India</p>
            <p className="text-base text-primary-400">
              AI decision layer for the battery lifecycle
            </p>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1, duration: 0.6 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleComplete}
            className="px-12 py-4 bg-primary-900 text-white rounded-full text-lg font-medium shadow-card hover:shadow-lifted transition-smooth"
          >
            Explore Platform
          </motion.button>
        </motion.div>
        </div>
      </div>
    )
  }

  const step = journeySteps[currentStep]
  if (!step) return null

  const Icon = step.icon

  return (
    <div className="min-h-screen bg-white flex flex-col overflow-hidden">
      <IllustrativeConceptBanner pageTitle="Circular Journey" />
      <div className="flex-1 flex items-center justify-center px-4">
      <AnimatePresence mode="wait">
        <motion.div
          key={step.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-2xl"
        >
          {/* Icon */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="inline-flex items-center justify-center w-20 h-20 mb-8"
          >
            <Icon className="w-16 h-16 text-primary-900" strokeWidth={1.5} />
          </motion.div>

          {/* Title */}
          <motion.h2
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-5xl font-semibold text-primary-900 mb-4 tracking-tight"
          >
            {step.title}
          </motion.h2>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-xl text-primary-500"
          >
            {step.subtitle}
          </motion.p>

          {/* Progress */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-12"
          >
            <p className="text-sm text-primary-400 mb-4">
              {currentStep + 1} of {journeySteps.length}
            </p>
            <div className="w-64 h-1 bg-primary-100 rounded-full mx-auto overflow-hidden">
              <motion.div
                className="h-full bg-primary-900 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${((currentStep + 1) / journeySteps.length) * 100}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
      </div>
    </div>
  )
}
