'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { Sun, Zap, Factory, TrendingDown, Clock, Battery, ArrowLeft } from 'lucide-react'
import Navbar from '@/components/Navbar'
import IllustrativeConceptBanner from '@/components/IllustrativeConceptBanner'

export default function EnergyIntelligencePage() {
  const recommendations = [
    {
      title: 'Production Timing Optimization',
      time: '1:20 PM',
      reason: 'Solar generation forecast is highest',
      savings: { energy: '11% (illustrative estimate)', carbon: '18% (illustrative estimate)' },
      icon: Sun,
    },
    {
      title: 'Fleet Charging Delayed',
      time: '2:00 PM - 4:30 PM',
      reason: 'Renewable peak period identified',
      savings: { energy: '8% (illustrative estimate)', carbon: '14% (illustrative estimate)' },
      icon: Battery,
    },
    {
      title: 'Battery Formation Shifted',
      time: 'Low-carbon window',
      reason: 'Grid carbon intensity below threshold',
      savings: { energy: '6% (illustrative estimate)', carbon: '12% (illustrative estimate)' },
      icon: Factory,
    },
  ]

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />
      <IllustrativeConceptBanner pageTitle="Energy Intelligence" />
      
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Roadmap Module Back Link & Badge */}
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/roadmap"
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-primary-600 hover:text-primary-900 transition-smooth"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Roadmap (Phase 2/3)</span>
          </Link>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            Roadmap Phase 2 Prototype Preview
          </span>
        </div>

        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <h1 className="text-4xl font-semibold text-primary-900 mb-3">Energy Intelligence</h1>
          <p className="text-lg text-primary-500">
            AI-optimized electricity usage across battery lifecycle • Powered by the AI decision layer for the battery lifecycle
          </p>
        </motion.div>

        {/* Key Metrics */}
        <div className="grid grid-cols-4 gap-6 mb-8">
          {[
            { label: 'Energy Cost Saved Today', value: '₹2.4L', note: 'illustrative estimate', icon: TrendingDown },
            { label: 'Carbon Avoided', value: '847 kg', note: 'illustrative estimate', icon: TrendingDown },
            { label: 'Renewable Usage', value: '76%', note: 'illustrative estimate', icon: Sun },
            { label: 'Peak Load Shifted', value: '1,240 kWh', note: 'illustrative estimate', icon: Zap },
          ].map((metric, index) => {
            const Icon = metric.icon
            return (
              <motion.div
                key={metric.label}
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-2xl p-6 shadow-soft"
              >
                <Icon className="w-6 h-6 text-primary-600 mb-3" strokeWidth={1.5} />
                <p className="text-sm text-primary-500 mb-1">{metric.label}</p>
                <p className="text-3xl font-semibold text-primary-900 mb-1">{metric.value}</p>
                <span className="text-[10px] text-primary-400 block font-normal">({metric.note})</span>
              </motion.div>
            )
          })}
        </div>

        {/* AI Recommendations */}
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-3xl shadow-card p-10 mb-8"
        >
          <h2 className="text-2xl font-semibold text-primary-900 mb-8">AI Recommendations</h2>
          
          <div className="space-y-6">
            {recommendations.map((rec, index) => {
              const Icon = rec.icon
              return (
                <motion.div
                  key={rec.title}
                  initial={false}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className="flex items-start space-x-6 p-6 rounded-2xl bg-primary-50"
                >
                  <div className="w-12 h-12 rounded-xl bg-success-500 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-6 h-6 text-white" strokeWidth={2} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-primary-900 mb-2">{rec.title}</h3>
                    <div className="flex items-center space-x-2 mb-3">
                      <Clock className="w-4 h-4 text-primary-500" />
                      <p className="text-sm font-medium text-primary-700">{rec.time}</p>
                    </div>
                    <p className="text-sm text-primary-600 mb-4">{rec.reason}</p>
                    <div className="flex items-center space-x-6">
                      <div>
                        <p className="text-xs text-primary-500">Energy Cost Saving</p>
                        <p className="text-lg font-semibold text-success-700">{rec.savings.energy}</p>
                      </div>
                      <div>
                        <p className="text-xs text-primary-500">Carbon Reduction</p>
                        <p className="text-lg font-semibold text-success-700">{rec.savings.carbon}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </motion.div>

        {/* Forecasts */}
        <div className="grid grid-cols-2 gap-6">
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-white rounded-3xl shadow-card p-8"
          >
            <h3 className="text-lg font-semibold text-primary-900 mb-2">Renewable Availability Forecast</h3>
            <p className="text-xs text-primary-400 mb-6">Grid generation curve (illustrative estimate)</p>
            <div className="space-y-4">
              {[
                { time: '12:00 PM', value: 68, label: 'Current' },
                { time: '1:20 PM', value: 94, label: 'Peak', highlight: true },
                { time: '3:00 PM', value: 82, label: 'High' },
                { time: '5:00 PM', value: 54, label: 'Moderate' },
                { time: '7:00 PM', value: 12, label: 'Low' },
              ].map((slot, i) => (
                <div key={slot.time}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className={slot.highlight ? 'font-semibold text-success-700' : 'text-primary-600'}>
                      {slot.time}
                    </span>
                    <span className={slot.highlight ? 'font-semibold text-success-700' : 'text-primary-900'}>
                      {slot.value}% • {slot.label}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-primary-100 rounded-full overflow-hidden">
                    <motion.div
                      className={slot.highlight ? 'h-full bg-success-500 rounded-full' : 'h-full bg-primary-400 rounded-full'}
                      initial={{ width: 0 }}
                      animate={{ width: `${slot.value}%` }}
                      transition={{ duration: 1, delay: 0.7 + i * 0.1 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="bg-white rounded-3xl shadow-card p-8"
          >
            <h3 className="text-lg font-semibold text-primary-900 mb-2">Carbon Intensity</h3>
            <p className="text-xs text-primary-400 mb-6">Real-time emissions tracking (illustrative estimate)</p>
            <div className="space-y-4">
              {[
                { time: '12:00 PM', value: 420, unit: 'gCO₂/kWh', level: 'Moderate' },
                { time: '1:20 PM', value: 180, unit: 'gCO₂/kWh', level: 'Low', highlight: true },
                { time: '3:00 PM', value: 250, unit: 'gCO₂/kWh', level: 'Low' },
                { time: '5:00 PM', value: 380, unit: 'gCO₂/kWh', level: 'Moderate' },
                { time: '7:00 PM', value: 620, unit: 'gCO₂/kWh', level: 'High' },
              ].map((slot) => (
                <div key={slot.time} className="flex items-center justify-between p-4 rounded-xl bg-primary-50">
                  <div>
                    <p className="text-sm font-medium text-primary-900">{slot.time}</p>
                    <p className="text-xs text-primary-500">{slot.level}</p>
                  </div>
                  <p className={`text-base font-semibold ${slot.highlight ? 'text-success-700' : 'text-primary-700'}`}>
                    {slot.value} {slot.unit}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  )
}
