'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { 
  Activity, 
  Battery, 
  ShoppingCart, 
  Truck, 
  FileCheck, 
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  X
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { getBatteryById } from '@/src/data/batteries'
import { decisionEngine } from '@/src/lib/decisionEngine'
import IllustrativeConceptBanner from '@/components/IllustrativeConceptBanner'

interface Step {
  id: number
  title: string
  subtitle: string
  icon: LucideIcon
  critical?: boolean
}

const normalBattery = getBatteryById('IND-EVB-2045')
const thermalBattery = getBatteryById('IND-EVB-4178')
const normalDecision = decisionEngine(normalBattery)
const thermalDecision = decisionEngine(thermalBattery)

const normalSteps: Step[] = [
  { id: 1, title: 'Battery Enters System', subtitle: `${normalBattery.id} • Health: ${normalBattery.soh}% • ${normalBattery.chemistry}`, icon: Battery },
  { id: 2, title: 'AI Decision Engine Execution', subtitle: `Cycles: ${normalBattery.cycles} • Peak Temp: ${normalBattery.maxTempC}°C • Safe`, icon: Activity },
  { id: 3, title: `Decision: ${normalDecision.decision}`, subtitle: `Rule confidence: ${normalDecision.confidence}% • Est. RUL: ${(normalDecision.estimatedRulMonths / 12).toFixed(1)} yrs (illustrative estimate)`, icon: CheckCircle },
  { id: 4, title: 'Marketplace Match', subtitle: 'Stationary BESS storage selected', icon: ShoppingCart },
  { id: 5, title: 'Truck Assigned', subtitle: 'Route optimized • 14km (illustrative estimate)', icon: Truck },
  { id: 6, title: 'Government Registry Updated', subtitle: 'Status synced to National Battery Passport', icon: FileCheck },
  { id: 7, title: 'Lifecycle Transition Complete', subtitle: 'Clean energy second-life deployment initialized', icon: CheckCircle },
]

const alertSteps: Step[] = [
  { id: 1, title: 'Thermal Anomaly Detected', subtitle: `${thermalBattery.id} • Temperature: ${thermalBattery.maxTempC}°C (Hazard)`, icon: AlertTriangle, critical: true },
  { id: 2, title: 'AI Decision Engine Execution', subtitle: `Rule triggered: Any safety flag (Temp >= 48°C) -> RECYCLE`, icon: Activity, critical: true },
  { id: 3, title: `Decision: ${thermalDecision.decision} (Safety Override)`, subtitle: `Rule confidence: ${thermalDecision.confidence}% • Mandatory rule: Never reuse`, icon: AlertTriangle, critical: true },
  { id: 4, title: 'Emergency Quarantine Protocol', subtitle: 'Battery immediately locked from vehicle propulsion', icon: AlertTriangle, critical: true },
  { id: 5, title: 'Containment Center Assigned', subtitle: 'Nearest hazmat facility: 8.3km (illustrative estimate)', icon: ShoppingCart },
  { id: 6, title: 'Multi-Agency Notifications', subtitle: 'Fleet operator, OEM & safety regulators alerted', icon: FileCheck },
  { id: 7, title: 'Hazmat Transport Dispatched', subtitle: 'ETA: 22 minutes (illustrative estimate)', icon: Truck },
  { id: 8, title: 'Status Secured for Recycling', subtitle: 'Pack routed to authorized hydrometallurgical recycling', icon: CheckCircle },
]

export default function MissionControlPage() {
  const [activeStep, setActiveStep] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [showAlert, setShowAlert] = useState(false)
  const [alertMode, setAlertMode] = useState(false)
  
  const currentSteps = alertMode ? alertSteps : normalSteps

  const startDemo = () => {
    setIsRunning(true)
    setActiveStep(0)
    setShowAlert(false)
    setAlertMode(false)
  }

  useEffect(() => {
    if (isRunning && activeStep < currentSteps.length - 1) {
      const timer = setTimeout(() => {
        setActiveStep(prev => prev + 1)
        
        // Trigger alert halfway through normal flow
        if (!alertMode && activeStep === 3) {
          setTimeout(() => setShowAlert(true), 500)
        }
      }, 2000)
      return () => clearTimeout(timer)
    } else if (activeStep === currentSteps.length - 1) {
      setTimeout(() => setIsRunning(false), 2000)
    }
  }, [activeStep, isRunning, alertMode, currentSteps.length])

  const handleAlert = () => {
    setShowAlert(false)
    setAlertMode(true)
    setActiveStep(0)
    setIsRunning(true)
  }

  return (
    <div className="min-h-screen bg-primary-900">
      <IllustrativeConceptBanner pageTitle="Mission Control" />
      {/* Header */}
      <div className="border-b border-primary-700">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-white mb-1">Mission Control</h1>
              <p className="text-primary-400">Autonomous Battery Lifecycle Management</p>
            </div>
            
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={startDemo}
              className="px-8 py-3 bg-white text-primary-900 rounded-xl font-medium shadow-card"
            >
              {isRunning ? 'Restart Demo' : 'Start Demo'}
            </motion.button>
          </div>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Timeline */}
        <div className="relative">
          {/* Vertical Line */}
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-primary-700" />
          
          {/* Animated Progress */}
          <motion.div
            className="absolute left-6 top-0 w-0.5 bg-white"
            initial={{ height: 0 }}
            animate={{ height: isRunning ? `${(activeStep / (currentSteps.length - 1)) * 100}%` : 0 }}
            transition={{ duration: 0.5 }}
          />

          {/* Steps */}
          <div className="space-y-8 relative">
            {currentSteps.map((step, index) => {
              const Icon = step.icon
              const isActive = index === activeStep && isRunning
              const isCompleted = index < activeStep
              const isCritical = step.critical
              
              return (
                <motion.div
                  key={`${alertMode}-${step.id}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-start space-x-6 relative"
                >
                  {/* Icon */}
                  <motion.div
                    animate={{
                      scale: isActive ? [1, 1.2, 1] : 1,
                      backgroundColor: isCritical && isActive 
                        ? '#dc2626' 
                        : isCompleted || isActive 
                        ? '#ffffff' 
                        : '#374151',
                    }}
                    transition={{ duration: 0.5 }}
                    className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0`}
                  >
                    <Icon 
                      className={`w-5 h-5 ${
                        isCritical && isActive 
                          ? 'text-white' 
                          : isCompleted || isActive 
                          ? 'text-primary-900' 
                          : 'text-primary-500'
                      }`} 
                      strokeWidth={2}
                    />
                    
                    {isActive && (
                      <motion.div
                        className={`absolute inset-0 rounded-full ${
                          isCritical ? 'bg-critical-500' : 'bg-white'
                        } opacity-30`}
                        animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0, 0.3] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}
                  </motion.div>

                  {/* Content */}
                  <div className="flex-1 pt-1">
                    <motion.div
                      animate={{ opacity: isActive || isCompleted ? 1 : 0.4 }}
                    >
                      <h3 className={`text-lg font-semibold mb-1 ${
                        isCritical && isActive
                          ? 'text-critical-400'
                          : isActive 
                          ? 'text-white' 
                          : isCompleted 
                          ? 'text-primary-300' 
                          : 'text-primary-500'
                      }`}>
                        {step.title}
                      </h3>
                      <p className="text-sm text-primary-400">{step.subtitle}</p>
                      
                      {isActive && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`mt-3 px-4 py-2 rounded-xl text-sm inline-block font-medium ${
                            isCritical 
                              ? 'bg-critical-500 text-white'
                              : 'bg-white text-primary-900'
                          }`}
                        >
                          Processing...
                        </motion.div>
                      )}
                      
                      {isCompleted && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="mt-3 px-4 py-2 bg-success-500/20 text-success-400 rounded-xl text-sm inline-block font-medium"
                        >
                          Completed
                        </motion.div>
                      )}
                    </motion.div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Success State */}
        {!isRunning && activeStep === currentSteps.length - 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-12 border-2 rounded-3xl p-10 text-center ${
              alertMode 
                ? 'bg-success-500/10 border-success-500'
                : 'bg-white/5 border-white/20'
            }`}
          >
            <CheckCircle className={`w-16 h-16 mx-auto mb-6 ${
              alertMode ? 'text-success-400' : 'text-white'
            }`} strokeWidth={1.5} />
            <h3 className="text-3xl font-semibold text-white mb-4">
              {alertMode ? 'Crisis Prevented' : 'Lifecycle Complete'}
            </h3>
            {alertMode ? (
              <>
                <p className="text-lg text-primary-200 mb-6 max-w-2xl mx-auto">
                  Decision Engine executed safety override for {thermalBattery.id}: {thermalBattery.maxTempC}°C exceeds the 48°C safety threshold. Mandatory decision: <strong className="text-white">RECYCLE (never reuse)</strong>.
                </p>
                <div className="grid grid-cols-4 gap-6 mb-8 max-w-3xl mx-auto">
                  <div className="bg-white/10 rounded-xl p-4">
                    <p className="text-sm text-primary-300 mb-1">Detection Time</p>
                    <p className="text-2xl font-semibold text-white">Instant</p>
                  </div>
                  <div className="bg-white/10 rounded-xl p-4">
                    <p className="text-sm text-primary-300 mb-1">Rule confidence</p>
                    <p className="text-2xl font-semibold text-critical-400">{thermalDecision.confidence}%</p>
                  </div>
                  <div className="bg-white/10 rounded-xl p-4">
                    <p className="text-sm text-primary-300 mb-1">Response Time</p>
                    <p className="text-2xl font-semibold text-success-400">12 sec <span className="text-xs text-primary-300 block font-normal">(illustrative estimate)</span></p>
                  </div>
                  <div className="bg-white/10 rounded-xl p-4">
                    <p className="text-sm text-primary-300 mb-1">Hazmat ETA</p>
                    <p className="text-2xl font-semibold text-white">22 min <span className="text-xs text-primary-300 block font-normal">(illustrative estimate)</span></p>
                  </div>
                </div>
                <div className="bg-white/5 rounded-2xl p-6 text-left max-w-3xl mx-auto">
                  <p className="text-base text-primary-200 leading-relaxed">
                    Within seconds, the pure rules Decision Engine evaluated telemetry for {thermalBattery.id}. Because a critical safety flag was detected, the engine enforced the non-negotiable rule: <em>any safety flag &rarr; RECYCLE (never reuse)</em>. The battery was quarantined, nearest authorized containment assigned, and stakeholders notified.
                  </p>
                </div>
              </>
            ) : (
              <p className="text-primary-300 max-w-2xl mx-auto">
                Battery {normalBattery.id} evaluated by Decision Engine &rarr; <strong className="text-white">{normalDecision.decision}</strong> (Rule confidence: {normalDecision.confidence}%, est. RUL: {(normalDecision.estimatedRulMonths / 12).toFixed(1)} yrs <span className="text-xs text-primary-400">illustrative estimate</span>) • Circular economy impact: High
              </p>
            )}
          </motion.div>
        )}

        {/* Mission Statement */}
        {!isRunning && activeStep === currentSteps.length - 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-8 text-center"
          >
            <p className="text-xl text-primary-300 max-w-3xl mx-auto leading-relaxed">
              The goal is not just to recycle batteries.
            </p>
            <p className="text-2xl font-semibold text-white mt-4 mb-8 max-w-3xl mx-auto">
              The goal is to make every battery safer and more valuable throughout its life.
            </p>
            
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={startDemo}
              className="px-10 py-4 bg-white text-primary-900 rounded-xl font-semibold shadow-lifted"
            >
              Watch Again
            </motion.button>
          </motion.div>
        )}
      </main>

      {/* Alert Notification */}
      <AnimatePresence>
        {showAlert && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 right-8 max-w-md z-50"
          >
            <div className="bg-white rounded-2xl shadow-lifted p-6 border-2 border-warning-300">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-warning-100 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-warning-700" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-primary-900">
                      Abnormal Battery Behaviour Detected
                    </h3>
                    <p className="text-sm text-primary-500">Battery IND-EVB-4178</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAlert(false)}
                  className="text-primary-400 hover:text-primary-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mb-4 p-3 bg-warning-50 rounded-lg">
                <p className="text-sm text-warning-900 font-medium mb-1">
                  Temperature: 52°C • Rising rapidly
                </p>
                <p className="text-xs text-warning-700">
                  AI is analyzing potential thermal event
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleAlert}
                className="w-full py-3 bg-primary-900 text-white rounded-xl font-medium"
              >
                View AI Analysis
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
