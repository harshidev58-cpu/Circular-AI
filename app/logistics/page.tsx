'use client'

import { motion } from 'framer-motion'
import { useState } from 'react'
import Link from 'next/link'
import { Truck, MapPin, Clock, TrendingDown, Route, Package, ArrowLeft } from 'lucide-react'
import Navbar from '@/components/Navbar'
import IllustrativeConceptBanner from '@/components/IllustrativeConceptBanner'

export default function LogisticsPage() {
  const [selectedRoute, setSelectedRoute] = useState<number | null>(1)

  const routes = [
    {
      id: 1,
      name: 'Delhi Metro Route',
      pickups: 12,
      distance: '47 km (illustrative estimate)',
      fuelSaved: '12.3 L (illustrative estimate)',
      time: '3.2 hours (illustrative estimate)',
      status: 'active',
      stops: ['Dwarka', 'Rajouri Garden', 'Connaught Place', 'Noida'],
    },
    {
      id: 2,
      name: 'NCR Collection',
      pickups: 8,
      distance: '68 km (illustrative estimate)',
      fuelSaved: '18.7 L (illustrative estimate)',
      time: '4.5 hours (illustrative estimate)',
      status: 'scheduled',
      stops: ['Gurgaon', 'Faridabad', 'Greater Noida'],
    },
    {
      id: 3,
      name: 'South Delhi Circuit',
      pickups: 15,
      distance: '38 km (illustrative estimate)',
      fuelSaved: '9.8 L (illustrative estimate)',
      time: '2.8 hours (illustrative estimate)',
      status: 'completed',
      stops: ['Saket', 'Nehru Place', 'Okhla', 'Kalkaji'],
    },
  ]

  const stats = [
    { label: 'Active Routes', value: '23', note: 'illustrative estimate', icon: Route },
    { label: 'Scheduled Pickups', value: '147', note: 'illustrative estimate', icon: Package },
    { label: 'Distance Optimized', value: '2,340 km', note: 'illustrative estimate', icon: TrendingDown },
    { label: 'Fuel Saved Today', value: '487 L', note: 'illustrative estimate', icon: TrendingDown },
  ]

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />
      <IllustrativeConceptBanner pageTitle="Reverse Logistics" />
      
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
          <h1 className="text-3xl font-semibold text-primary-900 mb-2">Reverse Logistics</h1>
          <p className="text-primary-500">
            AI-optimized collection routes across India • Supported by the AI decision layer for the battery lifecycle
          </p>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-4 gap-5 mb-8"
        >
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <div key={stat.label} className="bg-white rounded-2xl p-6 shadow-soft">
                <Icon className="w-5 h-5 text-primary-600 mb-3" />
                <p className="text-sm text-primary-500 mb-1">{stat.label}</p>
                <p className="text-2xl font-semibold text-primary-900 mb-1">{stat.value}</p>
                <span className="text-[10px] text-primary-400 block font-normal">({stat.note})</span>
              </div>
            )
          })}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Route List */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-1 space-y-4"
          >
            {routes.map((route, index) => (
              <motion.div
                key={route.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + index * 0.05 }}
                onClick={() => setSelectedRoute(route.id)}
                className={`bg-white rounded-2xl p-6 shadow-card cursor-pointer transition-smooth ${
                  selectedRoute === route.id ? 'ring-2 ring-primary-900' : 'hover:shadow-lifted'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-primary-900">{route.name}</h3>
                  <span
                    className={`px-2 py-1 rounded-lg text-xs font-medium ${
                      route.status === 'active'
                        ? 'bg-success-50 text-success-700'
                        : route.status === 'scheduled'
                        ? 'bg-warning-50 text-warning-700'
                        : 'bg-primary-50 text-primary-600'
                    }`}
                  >
                    {route.status}
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-primary-500">Pickups</span>
                    <span className="font-medium text-primary-900">{route.pickups}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-primary-500">Distance</span>
                    <span className="font-medium text-primary-900">{route.distance}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-primary-500">Fuel Saved</span>
                    <span className="font-medium text-success-700">{route.fuelSaved}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-primary-500">Est. Time</span>
                    <span className="font-medium text-primary-900">{route.time}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Map */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-2"
          >
            <div className="bg-white rounded-3xl shadow-card p-8 h-full">
              <h2 className="text-xl font-semibold text-primary-900 mb-6">Route Visualization</h2>
              
              <div className="relative w-full h-96 bg-primary-50 rounded-2xl overflow-hidden">
                {/* Simplified Map */}
                <svg viewBox="0 0 100 100" className="w-full h-full opacity-20">
                  <path
                    d="M 30 20 L 35 18 L 40 20 L 45 18 L 50 20 L 55 22 L 60 20 L 65 22 L 70 25 L 72 30 L 75 35 L 75 40 L 73 45 L 70 50 L 68 55 L 65 60 L 60 65 L 55 70 L 50 75 L 48 82 L 45 88 L 42 90 L 38 88 L 35 85 L 32 80 L 30 75 L 28 70 L 25 65 L 23 60 L 22 55 L 20 50 L 20 45 L 22 40 L 25 35 L 28 30 L 30 25 Z"
                    fill="currentColor"
                    className="text-primary-300"
                  />
                </svg>

                {selectedRoute && (
                  <>
                    {/* Animated Route Line */}
                    <motion.svg
                      className="absolute inset-0 w-full h-full"
                      viewBox="0 0 100 100"
                    >
                      <motion.path
                        d="M 35 30 Q 40 35, 45 40 T 55 50 T 65 55"
                        stroke="#111827"
                        strokeWidth="0.5"
                        fill="none"
                        strokeDasharray="2 2"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 2, ease: 'easeInOut' }}
                      />
                    </motion.svg>

                    {/* Animated Truck */}
                    <motion.div
                      className="absolute"
                      initial={{ left: '35%', top: '30%' }}
                      animate={{ left: '65%', top: '55%' }}
                      transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                    >
                      <Truck className="w-6 h-6 text-primary-900" />
                    </motion.div>

                    {/* Pickup Points */}
                    {[{ x: 35, y: 30 }, { x: 45, y: 40 }, { x: 55, y: 50 }, { x: 65, y: 55 }].map((point, i) => (
                      <motion.div
                        key={i}
                        className="absolute w-3 h-3"
                        style={{ left: `${point.x}%`, top: `${point.y}%` }}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: i * 0.2 }}
                      >
                        <div className="w-full h-full bg-primary-900 rounded-full" />
                        <motion.div
                          className="absolute inset-0 bg-primary-900 rounded-full opacity-50"
                          animate={{ scale: [1, 1.5, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                      </motion.div>
                    ))}
                  </>
                )}
              </div>

              {selectedRoute && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 p-4 bg-primary-50 rounded-xl"
                >
                  <p className="text-sm text-primary-500 mb-2">Route Stops</p>
                  <div className="flex flex-wrap gap-2">
                    {routes.find(r => r.id === selectedRoute)?.stops.map((stop, i) => (
                      <span key={i} className="px-3 py-1 bg-white rounded-lg text-sm text-primary-900">
                        {stop}
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  )
}
