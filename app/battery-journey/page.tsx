'use client'

import { motion } from 'framer-motion'
import { 
  Factory, 
  Shield, 
  Tag, 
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
import Navbar from '@/components/Navbar'
import IllustrativeConceptBanner from '@/components/IllustrativeConceptBanner'

import { getBatteryById } from '@/src/data/batteries'
import { decisionEngine } from '@/src/lib/decisionEngine'

const battery2045 = getBatteryById('IND-EVB-2045')
const eval2045 = decisionEngine(battery2045)
const rulYears = (eval2045.estimatedRulMonths / 12).toFixed(1)

const journeySteps = [
  { id: 1, title: 'Manufactured', subtitle: `${battery2045.manufacturer} • Clean Manufacturing Hub`, icon: Factory, status: 'completed' },
  { id: 2, title: 'Quality Inspection', subtitle: 'All parameters within specification', icon: Shield, status: 'completed' },
  { id: 3, title: 'CircularTag™ Activated', subtitle: `Digital identity created • ${battery2045.id}`, icon: Tag, status: 'completed' },
  { id: 4, title: 'Installed in Vehicle', subtitle: `${battery2045.owner} • ${battery2045.vehicle}`, icon: Truck, status: 'completed' },
  { id: 5, title: 'Charging History', subtitle: `${battery2045.cycles.toLocaleString()} cycles • Continuous health logging`, icon: Battery, status: 'completed' },
  { id: 6, title: 'AI Monitoring', subtitle: 'Continuous health tracking active', icon: Activity, status: 'completed' },
  { id: 7, title: 'Health Declines', subtitle: `Capacity at ${battery2045.soh}% • Within second-life threshold`, icon: TrendingDown, status: 'completed' },
  { id: 8, title: 'AI Analysis', subtitle: 'Evaluating lifecycle options', icon: Brain, status: 'completed' },
  { id: 9, title: 'Second-Life Recommendation', subtitle: `Decision Engine Output: ${eval2045.decision}`, icon: CheckCircle, status: 'active' },
  { id: 10, title: 'Marketplace Match', subtitle: 'Stationary Solar Grid • Matched for storage', icon: ShoppingCart, status: 'pending' },
  { id: 11, title: 'Solar Farm Deployment', subtitle: 'Renewable energy storage duty', icon: Sun, status: 'pending' },
  { id: 12, title: 'Extended Life Phase', subtitle: `${rulYears} years extended useful life (Decision Engine estimated RUL)`, icon: Clock, status: 'pending' },
  { id: 13, title: 'Recycling', subtitle: 'End of life • Materials recovery', icon: Recycle, status: 'pending' },
  { id: 14, title: 'Lithium Recovery', subtitle: 'Materials extracted for reuse', icon: Zap, status: 'pending' },
  { id: 15, title: 'New Battery Manufacturing', subtitle: 'Circular materials enable new production', icon: RotateCw, status: 'pending' },
  { id: 16, title: 'Journey Completed', subtitle: 'Full circular lifecycle achieved', icon: CheckCircle, status: 'pending' },
]

export default function BatteryJourneyPage() {
  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />
      <IllustrativeConceptBanner pageTitle="Battery Journey" />
      
      <main className="max-w-4xl mx-auto px-6 py-8">
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <h1 className="text-4xl font-semibold text-primary-900 mb-3">Battery Journey</h1>
          <p className="text-lg text-primary-500">Complete lifecycle of IND-EVB-2045</p>
        </motion.div>

        {/* CircularTag Info */}
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-3xl shadow-card p-8 mb-8"
        >
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-14 h-14 rounded-xl bg-primary-900 flex items-center justify-center">
              <Tag className="w-7 h-7 text-white" strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-primary-900">CircularTag™</h2>
              <p className="text-sm text-primary-500">Smart identity for complete traceability</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-6 text-center">
            <div>
              <p className="text-sm text-primary-500 mb-1">Battery ID</p>
              <p className="text-base font-semibold text-primary-900">IND-EVB-2045</p>
            </div>
            <div>
              <p className="text-sm text-primary-500 mb-1">Tag Type</p>
              <p className="text-base font-semibold text-primary-900">QR + NFC</p>
            </div>
            <div>
              <p className="text-sm text-primary-500 mb-1">Status</p>
              <p className="text-base font-semibold text-success-700">Active</p>
            </div>
          </div>
        </motion.div>

        {/* Journey Timeline */}
        <div className="relative">
          {/* Vertical Line */}
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-primary-200" />

          {/* Steps */}
          <div className="space-y-6">
            {journeySteps.map((step, index) => {
              const Icon = step.icon
              const isCompleted = step.status === 'completed'
              const isActive = step.status === 'active'
              const isPending = step.status === 'pending'

              return (
                <motion.div
                  key={step.id}
                  initial={false}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className="flex items-start space-x-6 relative"
                >
                  {/* Icon */}
                  <div
                    className={`relative z-10 w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                      isActive
                        ? 'bg-primary-900 shadow-card'
                        : isCompleted
                        ? 'bg-success-50'
                        : 'bg-primary-100'
                    }`}
                  >
                    <Icon
                      className={`w-7 h-7 ${
                        isActive
                          ? 'text-white'
                          : isCompleted
                          ? 'text-success-700'
                          : 'text-primary-400'
                      }`}
                      strokeWidth={1.5}
                    />
                    
                    {isActive && (
                      <motion.div
                        className="absolute inset-0 rounded-2xl bg-primary-900 opacity-20"
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 pt-2">
                    <h3
                      className={`text-lg font-semibold mb-1 ${
                        isActive
                          ? 'text-primary-900'
                          : isCompleted
                          ? 'text-primary-700'
                          : 'text-primary-400'
                      }`}
                    >
                      {step.title}
                    </h3>
                    <p
                      className={`text-sm ${
                        isActive || isCompleted ? 'text-primary-500' : 'text-primary-400'
                      }`}
                    >
                      {step.subtitle}
                    </p>

                    {isActive && (
                      <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-3 inline-block px-4 py-1.5 bg-primary-900 text-white rounded-lg text-sm font-medium"
                      >
                        Current Stage
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </main>
    </div>
  )
}
