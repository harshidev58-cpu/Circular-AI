'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { Building2, Factory, Radio, School, Zap, MapPin, DollarSign, Battery, TrendingUp, CheckCircle, ArrowLeft } from 'lucide-react'
import Navbar from '@/components/Navbar'
import IllustrativeConceptBanner from '@/components/IllustrativeConceptBanner'
import { getBatteryById } from '@/src/data/batteries'
import { evaluateBattery } from '@/src/lib/decisionEngine'

export default function MarketplacePage() {
  const featuredBattery = getBatteryById('IND-EVB-2045')
  const evaluation = evaluateBattery({
    soh: featuredBattery?.soh ?? 74,
    cycles: featuredBattery?.cycles ?? 1240,
    ageMonths: featuredBattery?.ageMonths ?? 48,
    maxTempC: featuredBattery?.maxTempC ?? 38,
    voltageAnomaly: featuredBattery?.voltageAnomaly ?? false,
    chemistry: featuredBattery?.chemistry ?? 'LFP',
  })
  const rulYears = (evaluation.estimatedRulMonths / 12).toFixed(1)

  const buyers = [
    {
      id: 1,
      name: 'Max Healthcare',
      type: 'Hospital Backup Storage',
      icon: Building2,
      location: 'Saket, Delhi',
      distance: '12 km',
      price: '₹31,250 (illustrative estimate)',
      compatibility: '98%',
      remainingLife: `${rulYears} years (illustrative estimate)`,
      demand: '15 batteries',
      color: 'bg-success-50 text-success-700',
    },
    {
      id: 2,
      name: 'Delhi Solar Grid',
      type: 'Solar Farm Stationary BESS',
      icon: Zap,
      location: 'Dwarka, Delhi',
      distance: '18 km',
      price: '₹29,800 (illustrative estimate)',
      compatibility: '95%',
      remainingLife: '3.2 years (illustrative estimate)',
      demand: '24 batteries',
      color: 'bg-warning-50 text-warning-700',
    },
    {
      id: 3,
      name: 'Bharti Airtel Tower',
      type: 'Telecom Tower UPS',
      icon: Radio,
      location: 'Noida',
      distance: '24 km',
      price: '₹28,500 (illustrative estimate)',
      compatibility: '92%',
      remainingLife: '3.0 years (illustrative estimate)',
      demand: '8 batteries',
      color: 'bg-primary-50 text-primary-700',
    },
    {
      id: 4,
      name: 'DPS International',
      type: 'School Solar Microgrid',
      icon: School,
      location: 'Gurgaon',
      distance: '28 km',
      price: '₹27,200 (illustrative estimate)',
      compatibility: '90%',
      remainingLife: '2.8 years (illustrative estimate)',
      demand: '6 batteries',
      color: 'bg-primary-50 text-primary-700',
    },
    {
      id: 5,
      name: 'Havells Manufacturing',
      type: 'Industrial Storage',
      icon: Factory,
      location: 'Faridabad',
      distance: '35 km',
      price: '₹30,100 (illustrative estimate)',
      compatibility: '94%',
      remainingLife: '3.1 years (illustrative estimate)',
      demand: '32 batteries',
      color: 'bg-success-50 text-success-700',
    },
  ]

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />
      <IllustrativeConceptBanner pageTitle="Circular Marketplace" />
      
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
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-semibold text-primary-900 mb-2">Circular Marketplace</h1>
          <p className="text-primary-500">
            AI-powered second-life deployment matching • Supported by the AI decision layer for the battery lifecycle
          </p>
        </motion.div>

        {/* Best Match Feature */}
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-gradient-to-r from-success-50 to-primary-50 border-2 border-success-200 rounded-3xl p-8 mb-8"
        >
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-success-500 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-primary-900">Best Match • Battery IND-EVB-2045</h2>
              <p className="text-sm text-primary-600">Decision engine recommended second-life solar deployment</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-start space-x-4">
                <div className="w-14 h-14 rounded-xl bg-success-50 flex items-center justify-center">
                  <Zap className="w-7 h-7 text-success-700" />
                </div>
                <div>
                  <h3 className="text-2xl font-semibold text-primary-900">Delhi Metro Solar Storage</h3>
                  <p className="text-base text-primary-500">Renewable Energy Storage</p>
                </div>
              </div>
              <div className="text-right">
                <div className="px-4 py-2 bg-success-500 text-white rounded-xl font-semibold mb-2">
                  98% Match (illustrative)
                </div>
                <p className="text-sm text-primary-500">Compatibility (illustrative)</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-6 mb-6">
              <div>
                <p className="text-xs text-primary-500 mb-1">Distance</p>
                <p className="text-lg font-semibold text-primary-900">14 km <span className="text-xs text-primary-400 font-normal">(illustrative estimate)</span></p>
              </div>
              <div>
                <p className="text-xs text-primary-500 mb-1">Estimated Revenue</p>
                <p className="text-lg font-semibold text-success-700">₹31,200 <span className="text-xs text-primary-400 font-normal">(illustrative estimate)</span></p>
              </div>
              <div>
                <p className="text-xs text-primary-500 mb-1">Carbon Saved</p>
                <p className="text-lg font-semibold text-success-700">287 kg <span className="text-xs text-primary-400 font-normal">(illustrative estimate)</span></p>
              </div>
              <div>
                <p className="text-xs text-primary-500 mb-1">Remaining Life</p>
                <p className="text-lg font-semibold text-primary-900">{rulYears} years <span className="text-xs text-primary-400 font-normal">(illustrative estimate)</span></p>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="w-full py-4 bg-success-500 text-white rounded-xl text-base font-semibold shadow-card hover:shadow-lifted transition-smooth"
            >
              Deploy Automatically
            </motion.button>
          </div>
        </motion.div>

        {/* Stats Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-4 gap-4 mb-8"
        >
          <div className="bg-white rounded-2xl p-5 shadow-soft">
            <p className="text-sm text-primary-500 mb-1">Available Buyers</p>
            <p className="text-2xl font-semibold text-primary-900">247</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-soft">
            <p className="text-sm text-primary-500 mb-1">Active Demand</p>
            <p className="text-2xl font-semibold text-primary-900">8,392</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-soft">
            <p className="text-sm text-primary-500 mb-1">Avg. Match Time</p>
            <p className="text-2xl font-semibold text-primary-900">14 min</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-soft">
            <p className="text-sm text-primary-500 mb-1">Success Rate</p>
            <p className="text-2xl font-semibold text-success-700">96.4% <span className="text-xs text-primary-400 font-normal">(illustrative)</span></p>
          </div>
        </motion.div>

        {/* Buyers Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {buyers.map((buyer, index) => {
            const Icon = buyer.icon
            return (
              <motion.div
                key={buyer.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.05 }}
                whileHover={{ y: -4, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }}
                className="bg-white rounded-3xl shadow-card p-8 cursor-pointer transition-smooth"
              >
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-start space-x-4">
                    <div className={`w-12 h-12 rounded-xl ${buyer.color} flex items-center justify-center flex-shrink-0`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-primary-900">{buyer.name}</h3>
                      <p className="text-sm text-primary-500">{buyer.type}</p>
                    </div>
                  </div>
                  <div className="px-3 py-1 bg-success-50 text-success-700 rounded-lg text-sm font-medium">
                    {buyer.compatibility} match
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-4 h-4 text-primary-400" />
                    <div>
                      <p className="text-xs text-primary-500">Location</p>
                      <p className="text-sm font-medium text-primary-900">{buyer.location}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-4 h-4 text-primary-400" />
                    <div>
                      <p className="text-xs text-primary-500">Distance</p>
                      <p className="text-sm font-medium text-primary-900">{buyer.distance}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <DollarSign className="w-4 h-4 text-primary-400" />
                    <div>
                      <p className="text-xs text-primary-500">Price per unit</p>
                      <p className="text-sm font-medium text-primary-900">{buyer.price}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Battery className="w-4 h-4 text-primary-400" />
                    <div>
                      <p className="text-xs text-primary-500">Expected life</p>
                      <p className="text-sm font-medium text-primary-900">{buyer.remainingLife}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-primary-100">
                  <span className="text-sm text-primary-500">Demand: {buyer.demand}</span>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="px-6 py-2 bg-primary-900 text-white rounded-xl text-sm font-medium shadow-soft hover:shadow-card transition-smooth"
                  >
                    Deploy Battery
                  </motion.button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
