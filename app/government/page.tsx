'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { TrendingUp, Battery, Recycle, MapPin, Award, ArrowLeft } from 'lucide-react'
import Navbar from '@/components/Navbar'
import IllustrativeConceptBanner from '@/components/IllustrativeConceptBanner'

export default function GovernmentPage() {
  const kpis = [
    { label: 'Total Batteries Managed', value: '2.84M', note: 'illustrative estimate', change: '+12.3%', icon: Battery },
    { label: 'Lithium Recovered', value: '847 tons', note: 'illustrative estimate', change: '+18.2%', icon: Recycle },
    { label: 'Collection Coverage', value: '94.7%', note: 'illustrative estimate', change: '+3.1%', icon: MapPin },
    { label: 'Circularity Score', value: '87.2', note: 'illustrative estimate', change: '+5.4%', icon: Award },
  ]

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />
      <IllustrativeConceptBanner pageTitle="Government Intelligence" />
      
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
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 border border-sky-200">
            Roadmap Phase 3 Prototype Preview
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-semibold text-primary-900 mb-2">Government Intelligence</h1>
          <p className="text-primary-500">
            Digital twin forecasting and regulatory intelligence • Built on the AI decision layer for the battery lifecycle
          </p>
        </motion.div>

        {/* Top KPIs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-4 gap-5 mb-8"
        >
          {kpis.map((kpi, index) => {
            const Icon = kpi.icon
            return (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + index * 0.05 }}
                className="bg-white rounded-2xl p-6 shadow-card"
              >
                <Icon className="w-5 h-5 text-primary-600 mb-3" />
                <p className="text-sm text-primary-500 mb-1">{kpi.label}</p>
                <p className="text-2xl font-semibold text-primary-900 mb-1">{kpi.value}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs font-medium text-success-700 bg-success-50 px-2 py-0.5 rounded-lg">
                    {kpi.change}
                  </span>
                  <span className="text-[10px] text-primary-400 font-normal">({kpi.note})</span>
                </div>
              </motion.div>
            )
          })}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Digital Twin Forecast */}
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-3xl shadow-card p-8"
          >
            <h2 className="text-xl font-semibold text-primary-900 mb-1">Digital Twin Forecast</h2>
            <p className="text-sm text-primary-500 mb-6">2034 Infrastructure Planning (illustrative estimate) • Delhi</p>
            
            <div className="mb-6">
              <div className="flex items-baseline space-x-3 mb-2">
                <p className="text-4xl font-semibold text-primary-900">142,000</p>
                <p className="text-base text-primary-500">batteries retiring (illustrative estimate)</p>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div className="p-5 rounded-xl bg-success-50">
                <p className="text-sm font-semibold text-success-900 mb-3">AI Infrastructure Recommendation</p>
                <div className="space-y-2 text-sm text-success-800">
                  <p>• Build 2 Repair Hubs</p>
                  <p>• Build 1 Recycling Hub</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-primary-50">
                  <p className="text-xs text-primary-500 mb-1">Lithium Recovery</p>
                  <p className="text-xl font-semibold text-primary-900">295 tonnes</p>
                  <span className="text-[10px] text-primary-400 block font-normal">(illustrative estimate)</span>
                </div>
                <div className="p-4 rounded-xl bg-primary-50">
                  <p className="text-xs text-primary-500 mb-1">Economic Value</p>
                  <p className="text-xl font-semibold text-primary-900">₹182 Cr</p>
                  <span className="text-[10px] text-primary-400 block font-normal">(illustrative estimate)</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-primary-50">
                <p className="text-xs text-primary-500 mb-1">Projected Green Jobs</p>
                <p className="text-xl font-semibold text-success-700">2,700</p>
                <span className="text-[10px] text-primary-400 block font-normal">(illustrative estimate)</span>
              </div>
            </div>
          </motion.div>

          {/* India Map */}
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="bg-white rounded-3xl shadow-card p-8"
          >
            <h2 className="text-xl font-semibold text-primary-900 mb-1">Battery Distribution</h2>
            <p className="text-sm text-primary-500 mb-6">Real-time national coverage</p>
            <div className="relative w-full h-96 bg-primary-50 rounded-2xl">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <path
                  d="M 30 20 L 35 18 L 40 20 L 45 18 L 50 20 L 55 22 L 60 20 L 65 22 L 70 25 L 72 30 L 75 35 L 75 40 L 73 45 L 70 50 L 68 55 L 65 60 L 60 65 L 55 70 L 50 75 L 48 82 L 45 88 L 42 90 L 38 88 L 35 85 L 32 80 L 30 75 L 28 70 L 25 65 L 23 60 L 22 55 L 20 50 L 20 45 L 22 40 L 25 35 L 28 30 L 30 25 Z"
                  fill="#16a34a"
                  opacity="0.5"
                />
              </svg>
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Forecasts */}
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-3xl shadow-card p-8"
          >
            <h3 className="text-lg font-semibold text-primary-900 mb-1">5-Year Battery Retirement Forecast</h3>
            <p className="text-xs text-primary-400 mb-6">(illustrative estimate)</p>
            <div className="space-y-3">
              {[
                { year: '2026', value: 2.8, max: 5 },
                { year: '2027', value: 3.9, max: 5 },
                { year: '2028', value: 4.7, max: 5 },
                { year: '2029', value: 5.2, max: 6 },
                { year: '2030', value: 6.1, max: 7 },
              ].map((item, i) => (
                <div key={item.year}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-primary-600">{item.year}</span>
                    <span className="font-medium text-primary-900">{item.value}M units (illustrative estimate)</span>
                  </div>
                  <div className="w-full h-2 bg-primary-100 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-primary-900 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${(item.value / item.max) * 100}%` }}
                      transition={{ duration: 1, delay: 0.6 + i * 0.1 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-3xl shadow-card p-8"
          >
            <h3 className="text-lg font-semibold text-primary-900 mb-1">Lithium Recovery Forecast</h3>
            <p className="text-xs text-primary-400 mb-6">(illustrative estimate)</p>
            <div className="space-y-3">
              {[
                { year: '2026', value: 847, max: 2000 },
                { year: '2027', value: 1240, max: 2000 },
                { year: '2028', value: 1580, max: 2000 },
                { year: '2029', value: 1890, max: 2500 },
                { year: '2030', value: 2350, max: 3000 },
              ].map((item, i) => (
                <div key={item.year}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-primary-600">{item.year}</span>
                    <span className="font-medium text-primary-900">{item.value} tons (illustrative estimate)</span>
                  </div>
                  <div className="w-full h-2 bg-success-100 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-success-600 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${(item.value / item.max) * 100}%` }}
                      transition={{ duration: 1, delay: 0.6 + i * 0.1 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  )
}
