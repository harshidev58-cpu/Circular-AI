'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { Activity, Battery, ShoppingCart, Truck, FileCheck, CheckCircle } from 'lucide-react'
import Navbar from '@/components/Navbar'
import IllustrativeConceptBanner from '@/components/IllustrativeConceptBanner'

const steps = [
  { id: 1, title: 'Incoming Battery', subtitle: 'IND-EVB-2045 detected', icon: Battery, status: 'active' },
  { id: 2, title: 'AI Analysis', subtitle: 'Health: 76% (simulated) • Thermal Risk: Low', icon: Activity, status: 'pending' },
  { id: 3, title: 'Decision', subtitle: 'Deploy to Solar Storage', icon: CheckCircle, status: 'pending' },
  { id: 4, title: 'Marketplace Match', subtitle: 'Delhi Solar Grid', icon: ShoppingCart, status: 'pending' },
  { id: 5, title: 'Pickup Scheduled', subtitle: 'Route optimized • 12km', icon: Truck, status: 'pending' },
  { id: 6, title: 'Government Updated', subtitle: 'National registry synced', icon: FileCheck, status: 'pending' },
  { id: 7, title: 'Circular Economy Completed', subtitle: 'Battery lifecycle extended', icon: CheckCircle, status: 'pending' },
]

export default function CommandCenterPage() {
  const [activeStep, setActiveStep] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  
  const runSequence = () => {
    setIsRunning(true)
    setActiveStep(0)
  }

  useEffect(() => {
    if (isRunning && activeStep < steps.length - 1) {
      const timer = setTimeout(() => {
        setActiveStep(prev => prev + 1)
      }, 3500)
      return () => clearTimeout(timer)
    } else if (activeStep === steps.length - 1) {
      setIsRunning(false)
    }
  }, [activeStep, isRunning])

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />
      <IllustrativeConceptBanner pageTitle="AI Command Center" />
      
      <main className="max-w-5xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-semibold text-primary-900 mb-2">AI Command Center</h1>
            <p className="text-primary-500">Autonomous lifecycle management in action</p>
          </div>
          
          {!isRunning && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={runSequence}
              className="px-6 py-3 bg-primary-900 text-white rounded-xl font-medium shadow-card"
            >
              Start Demo
            </motion.button>
          )}
        </motion.div>

        {/* Timeline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-3xl shadow-card p-8"
        >
          <div className="relative">
            {/* Vertical Line */}
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-primary-100" />
            
            {/* Animated Progress Line */}
            <motion.div
              className="absolute left-6 top-0 w-0.5 bg-primary-900"
              initial={{ height: 0 }}
              animate={{ height: isRunning ? `${(activeStep / (steps.length - 1)) * 100}%` : 0 }}
              transition={{ duration: 0.5 }}
            />

            {/* Steps */}
            <div className="space-y-8 relative">
              {steps.map((step, index) => {
                const Icon = step.icon
                const isActive = index === activeStep && isRunning
                const isCompleted = index < activeStep
                
                return (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-start space-x-6 relative"
                  >
                    {/* Icon */}
                    <motion.div
                      animate={{
                        scale: isActive ? [1, 1.2, 1] : 1,
                        backgroundColor: isCompleted || isActive ? '#111827' : '#f3f4f6',
                      }}
                      transition={{ duration: 0.5 }}
                      className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                        isCompleted || isActive ? 'bg-primary-900' : 'bg-primary-100'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${isCompleted || isActive ? 'text-white' : 'text-primary-400'}`} />
                      
                      {isActive && (
                        <motion.div
                          className="absolute inset-0 rounded-full bg-primary-900 opacity-30"
                          animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0, 0.3] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                      )}
                    </motion.div>

                    {/* Content */}
                    <div className="flex-1 pt-1">
                      <motion.div
                        animate={{
                          opacity: isActive || isCompleted ? 1 : 0.5,
                        }}
                      >
                        <h3 className={`text-lg font-semibold mb-1 ${
                          isActive ? 'text-primary-900' : isCompleted ? 'text-primary-700' : 'text-primary-500'
                        }`}>
                          {step.title}
                        </h3>
                        <p className="text-sm text-primary-500">{step.subtitle}</p>
                        
                        {isActive && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-3 px-4 py-2 bg-primary-900 text-white rounded-xl text-sm inline-block"
                          >
                            Processing...
                          </motion.div>
                        )}
                        
                        {isCompleted && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="mt-3 px-4 py-2 bg-success-50 text-success-700 rounded-xl text-sm inline-block font-medium"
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
        </motion.div>

        {/* Summary Card */}
        {activeStep === steps.length - 1 && isRunning && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 bg-success-50 border-2 border-success-200 rounded-3xl p-8 text-center"
          >
            <CheckCircle className="w-12 h-12 text-success-700 mx-auto mb-4" />
            <h3 className="text-2xl font-semibold text-success-900 mb-2">Lifecycle Complete</h3>
            <p className="text-success-700">
              Battery IND-EVB-2045 successfully transitioned to second-life deployment.<br />
              Estimated value: ₹31,250 (illustrative estimate) • CO₂ saved: 847 kg (illustrative estimate) • Circular economy impact: High
            </p>
          </motion.div>
        )}
      </main>
    </div>
  )
}
