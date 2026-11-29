'use client'

import { useState, useMemo } from 'react'
import { AlertTriangle, IndianRupee, Scale, ShieldAlert } from 'lucide-react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Navbar from '@/components/Navbar'
import { ECONOMICS_ASSUMPTIONS, evaluateEconomics } from '@/src/lib/economics'
import { decisionEngine } from '@/src/lib/decisionEngine'

export default function EconomicsPage() {
  const [soh, setSoh] = useState(76)
  const [newPackPricePerKwhInr, setNewPackPricePerKwhInr] = useState(
    ECONOMICS_ASSUMPTIONS.newPackPricePerKwhInr
  )
  const [packCapacityKwh, setPackCapacityKwh] = useState(
    ECONOMICS_ASSUMPTIONS.packCapacityKwh
  )
  const [recyclingRecoveryPerKwhInr, setRecyclingRecoveryPerKwhInr] = useState(
    ECONOMICS_ASSUMPTIONS.recyclingRecoveryPerKwhInr
  )
  const [repairCostInr, setRepairCostInr] = useState(
    ECONOMICS_ASSUMPTIONS.repairCostInr
  )
  const [safetyFlag, setSafetyFlag] = useState(false)

  const input = useMemo(
    () => ({
      soh,
      cycles: 1200,
      ageMonths: 30,
      maxTempC: safetyFlag ? 52 : 38,
      voltageAnomaly: false,
      chemistry: 'NMC 811',
      safetyFlag,
    }),
    [soh, safetyFlag]
  )

  const techEval = useMemo(() => decisionEngine(input), [input])
  const econEval = useMemo(
    () =>
      evaluateEconomics(input, {
        newPackPricePerKwhInr,
        packCapacityKwh,
        recyclingRecoveryPerKwhInr,
        repairCostInr,
      }),
    [input, newPackPricePerKwhInr, packCapacityKwh, recyclingRecoveryPerKwhInr, repairCostInr]
  )

  // Sensitivity sweep across newPackPricePerKwhInr from ₹3,000 to ₹18,000/kWh
  const sensitivityData = useMemo(() => {
    const prices = [3000, 4500, 6000, 7500, 9000, 10500, 12000, 14000, 16000, 18000]
    return prices.map((price) => {
      const res = evaluateEconomics(input, {
        newPackPricePerKwhInr: price,
        packCapacityKwh,
        recyclingRecoveryPerKwhInr,
        repairCostInr,
      })
      const map: Record<string, number> = {}
      for (const v of res.valuations) {
        map[v.route] = v.expectedValueInr
      }
      return {
        price,
        SECOND_LIFE: map.SECOND_LIFE,
        RECYCLE: map.RECYCLE,
        CONTINUE_EV: map.CONTINUE_EV,
        REPAIR: map.REPAIR,
      }
    })
  }, [input, packCapacityKwh, recyclingRecoveryPerKwhInr, repairCostInr])

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold uppercase tracking-wider mb-3">
            <IndianRupee className="w-3.5 h-3.5" />
            <span>Illustrative Assumption Model</span>
          </div>
          <h1 className="text-3xl font-semibold text-primary-900 mb-2">
            Lifecycle Economics &amp; Break-Even Sensitivity
          </h1>
          <p className="text-sm text-primary-600 max-w-3xl">
            Compares expected rupee value per route using editable placeholder assumptions (listed in <code className="bg-primary-100 px-1 rounded">docs/ASSUMPTIONS.md</code>). Technical/safety rules always override economics when a safety hazard is present.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Sliders */}
          <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 space-y-5">
            <h2 className="text-lg font-semibold text-primary-900">Assumption Sliders</h2>

            <div>
              <div className="flex justify-between text-xs font-medium text-primary-700 mb-1">
                <span>New Pack Price (₹/kWh)</span>
                <span>₹{newPackPricePerKwhInr.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={3000}
                max={18000}
                step={500}
                value={newPackPricePerKwhInr}
                onChange={(e) => setNewPackPricePerKwhInr(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-primary-700 mb-1">
                <span>Battery SoH (%)</span>
                <span>{soh}%</span>
              </div>
              <input
                type="range"
                min={45}
                max={95}
                step={1}
                value={soh}
                onChange={(e) => setSoh(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-primary-700 mb-1">
                <span>Pack Capacity (kWh)</span>
                <span>{packCapacityKwh} kWh</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={packCapacityKwh}
                onChange={(e) => setPackCapacityKwh(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-primary-700 mb-1">
                <span>Recycling Recovery (₹/kWh)</span>
                <span>₹{recyclingRecoveryPerKwhInr.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={500}
                max={5000}
                step={100}
                value={recyclingRecoveryPerKwhInr}
                onChange={(e) => setRecyclingRecoveryPerKwhInr(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-primary-700 mb-1">
                <span>Repair Cost (₹)</span>
                <span>₹{repairCostInr.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={10000}
                max={80000}
                step={2500}
                value={repairCostInr}
                onChange={(e) => setRepairCostInr(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <label className="flex items-center space-x-2 text-xs font-medium text-rose-700 pt-2 border-t border-primary-100 cursor-pointer">
              <input
                type="checkbox"
                checked={safetyFlag}
                onChange={(e) => setSafetyFlag(e.target.checked)}
              />
              <span>Simulate Safety Hazard (Temp &ge; 48°C / Safety Flag)</span>
            </label>
          </div>

          {/* Route comparison & break-even */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <p className="text-xs text-primary-500 mb-1">Technical / Safety Route</p>
                <p className="text-xl font-bold text-primary-900">{techEval.decision}</p>
                <p className="text-[11px] text-primary-400 mt-1">
                  Certainty: {techEval.certainty}%
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <p className="text-xs text-primary-500 mb-1">Economic Best Route</p>
                <p className="text-xl font-bold text-emerald-700">{econEval.economicBestRoute}</p>
                <p className="text-[11px] text-primary-400 mt-1">
                  Placeholder price model
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-primary-500">2nd-Life Break-Even</p>
                  <Scale className="w-4 h-4 text-primary-500" />
                </div>
                <p className="text-xl font-bold text-primary-900">
                  {econEval.breakEvenNewPackPricePerKwhInr !== null
                    ? `₹${econEval.breakEvenNewPackPricePerKwhInr.toLocaleString()}/kWh`
                    : 'N/A'}
                </p>
                <p className="text-[11px] text-primary-400 mt-1">
                  Below this, RECYCLE beats SECOND_LIFE
                </p>
              </div>
            </div>

            {econEval.differsFromTechnical && (
              <div
                className={`rounded-2xl p-4 border flex items-start space-x-3 ${
                  econEval.safetyOverrideActive
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {econEval.safetyOverrideActive ? (
                  <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                )}
                <div className="text-xs leading-relaxed">
                  <strong>Final Route: {econEval.finalRecommendedRoute}</strong> — {econEval.explanation}
                </div>
              </div>
            )}

            {/* Sensitivity Chart */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100">
              <h2 className="text-lg font-semibold text-primary-900 mb-1">
                Sensitivity to New Battery Pack Price (₹/kWh)
              </h2>
              <p className="text-xs text-primary-500 mb-4">
                Expected rupee value per route as new pack prices fall (all constants are illustrative placeholders).
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sensitivityData} margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="price"
                      tickFormatter={(v) => `₹${(v / 1000).toFixed(1)}k`}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip
                      formatter={(val: number) => `₹${val.toLocaleString()}`}
                      labelFormatter={(l) => `New Pack: ₹${Number(l).toLocaleString()}/kWh`}
                    />
                    <Legend />
                    {econEval.breakEvenNewPackPricePerKwhInr !== null && (
                      <ReferenceLine
                        x={
                          sensitivityData.reduce((prev, curr) =>
                            Math.abs(curr.price - econEval.breakEvenNewPackPricePerKwhInr!) <
                            Math.abs(prev.price - econEval.breakEvenNewPackPricePerKwhInr!)
                              ? curr
                              : prev
                          ).price
                        }
                        stroke="#dc2626"
                        strokeDasharray="4 4"
                      />
                    )}
                    <Line type="monotone" dataKey="SECOND_LIFE" stroke="#0f766e" strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey="RECYCLE" stroke="#dc2626" strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey="CONTINUE_EV" stroke="#111827" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="REPAIR" stroke="#d97706" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Assumptions & Source / Needs Quote Table */}
        <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 overflow-x-auto">
          <h2 className="text-lg font-semibold text-primary-900 mb-1">
            Economics Assumptions &amp; Quote Status
          </h2>
          <p className="text-xs text-primary-500 mb-4">
            Every constant is a placeholder assumption. Note that Failure Risk Penalty is linked to <code className="bg-primary-100 px-1 rounded">COST_CONFIG.C_UNSAFE</code> (10 &times; ₹25,000 baseline unit = ₹250,000).
          </p>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-primary-100 text-primary-500 uppercase">
                <th className="py-2 pr-4">Parameter</th>
                <th className="py-2 pr-4">Default Value</th>
                <th className="py-2">Source / Needs Quote</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary-100">
              <tr>
                <td className="py-2 pr-4 font-medium">New Pack Price</td>
                <td className="py-2 pr-4">₹{ECONOMICS_ASSUMPTIONS.newPackPricePerKwhInr.toLocaleString()} / kWh</td>
                <td className="py-2 text-amber-800">Placeholder assumption — needs OEM pack quote</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">Second-Life Resale Ratio</td>
                <td className="py-2 pr-4">{(ECONOMICS_ASSUMPTIONS.secondLifePriceRatio * 100).toFixed(0)}% of new/kWh &times; SoH</td>
                <td className="py-2 text-amber-800">Placeholder assumption — needs second-life buyer quote</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">Second-Life Refurbishment Cost</td>
                <td className="py-2 pr-4">₹{ECONOMICS_ASSUMPTIONS.secondLifeRefurbCostInr.toLocaleString()}</td>
                <td className="py-2 text-amber-800">Placeholder assumption — needs refurbisher quote</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">Module / BMS Repair Cost</td>
                <td className="py-2 pr-4">₹{ECONOMICS_ASSUMPTIONS.repairCostInr.toLocaleString()}</td>
                <td className="py-2 text-amber-800">Placeholder assumption — needs service-centre quote</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">Recycling Recovery Value</td>
                <td className="py-2 pr-4">₹{ECONOMICS_ASSUMPTIONS.recyclingRecoveryPerKwhInr.toLocaleString()} / kWh</td>
                <td className="py-2 text-amber-800">Placeholder assumption — needs recycler recovery quote</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">Failure Risk Penalty (unsafe reuse)</td>
                <td className="py-2 pr-4">₹{ECONOMICS_ASSUMPTIONS.failureRiskCostInr.toLocaleString()}</td>
                <td className="py-2 text-amber-800">Linked to C_UNSAFE=10 in decisionEngine.ts; needs insurance/safety quote</td>
              </tr>
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
