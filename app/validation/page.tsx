'use client'

import Link from 'next/link'
import {
  AlertTriangle,
  CheckCircle,
  Database,
  FileCheck,
  ShieldAlert,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts'
import Navbar from '@/components/Navbar'
import rawResults from '@/validation/results.json'

interface PerBatteryMetric {
  battery_id: string
  cycles: number
  soh_min: number
  soh_max: number
  soh_mae_pts: number
  soh_rmse_pts: number
  rul_80_mae_cycles: number
  rul_70_mae_cycles: number
  rul_60_mae_cycles: number
}

interface PlotPoint {
  battery_id: string
  cycle: number
  actual_soh: number
  predicted_soh: number
  error_pts: number
}

interface ValidationResults {
  status: string
  dataset?: {
    name: string
    citation: string
    batteries: string[]
    total_discharge_cycles: number
  }
  split_method?: string
  estimator?: string
  metrics?: {
    soh_mae_pts: number
    soh_rmse_pts: number
    rul_80_mae_cycles: number
    rul_70_mae_cycles: number
    rul_60_mae_cycles: number
    rul_80_rmse_cycles: number
    rul_70_rmse_cycles: number
    rul_60_rmse_cycles: number
  }
  decision_agreement?: {
    uncertainty_used_pts: number
    overall_agreement_pct: number
    decided_agreement_pct: number
    test_required_pct: number
    dangerous_error_pct: number
    dangerous_error_count: number
  }
  per_battery?: PerBatteryMetric[]
  plot_points?: PlotPoint[]
}

const results = rawResults as ValidationResults

export default function ValidationPage() {
  const isCompleted = results.status === 'completed' && results.metrics && results.decision_agreement

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-primary-100 text-primary-800 text-xs font-semibold uppercase tracking-wider mb-3">
            <Database className="w-3.5 h-3.5" />
            <span>Public Dataset Validation</span>
          </div>
          <h1 className="text-3xl font-semibold text-primary-900 mb-2">
            Empirical Validation on Public Battery Aging Data
          </h1>
          <p className="text-primary-600 max-w-3xl text-sm">
            Leakage-free evaluation of SoH estimation, RUL prediction, and safety-gated decision agreement using held-out battery cells.
          </p>
        </div>

        {!isCompleted ? (
          <div className="bg-white rounded-3xl p-10 shadow-card border border-amber-200 text-center">
            <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto mb-3" />
            <h2 className="text-xl font-semibold text-primary-900 mb-2">
              Validation pending — run <code className="bg-primary-100 px-2 py-0.5 rounded text-sm">python validation/run.py</code>
            </h2>
            <p className="text-sm text-primary-600 max-w-xl mx-auto">
              The Python validation pipeline in <code className="bg-primary-100 px-1.5 py-0.5 rounded">validation/run.py</code> writes real held-out metrics to <code className="bg-primary-100 px-1.5 py-0.5 rounded">validation/results.json</code>.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Dataset & Split Summary */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary-400 mb-1">Dataset</p>
                <p className="text-base font-semibold text-primary-900">{results.dataset?.name}</p>
                <p className="text-xs text-primary-500 mt-1">{results.dataset?.citation}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary-400 mb-1">Split Method</p>
                <p className="text-sm font-medium text-primary-900">{results.split_method}</p>
                <p className="text-xs text-primary-500 mt-1">
                  Cells: {results.dataset?.batteries.join(', ')} ({results.dataset?.total_discharge_cycles} discharge cycles)
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary-400 mb-1">Estimator</p>
                <p className="text-sm font-medium text-primary-900">{results.estimator}</p>
              </div>
            </div>

            {/* Top Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <p className="text-xs text-primary-500 mb-1">SoH MAE (Held-Out)</p>
                <p className="text-2xl font-semibold text-primary-900">{results.metrics!.soh_mae_pts} pts</p>
                <p className="text-[11px] text-primary-400 mt-1">RMSE: {results.metrics!.soh_rmse_pts} pts</p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <p className="text-xs text-primary-500 mb-1">RUL MAE (80% / 70% / 60%)</p>
                <p className="text-lg font-semibold text-primary-900">
                  {results.metrics!.rul_80_mae_cycles} / {results.metrics!.rul_70_mae_cycles} / {results.metrics!.rul_60_mae_cycles}
                </p>
                <p className="text-[11px] text-primary-400 mt-1">cycles</p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-primary-500">Decision Agreement</p>
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-semibold text-emerald-700">
                  {results.decision_agreement!.overall_agreement_pct}%
                </p>
                <p className="text-[11px] text-primary-400 mt-1">
                  {results.decision_agreement!.decided_agreement_pct}% when not TEST_REQUIRED
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-primary-500">TEST_REQUIRED Rate</p>
                  <FileCheck className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-2xl font-semibold text-amber-700">
                  {results.decision_agreement!.test_required_pct}%
                </p>
                <p className="text-[11px] text-primary-400 mt-1">
                  Uncertainty: ±{results.decision_agreement!.uncertainty_used_pts} pts
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-primary-500">Dangerous Error Rate</p>
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                </div>
                <p className="text-2xl font-semibold text-rose-700">
                  {results.decision_agreement!.dangerous_error_pct}%
                </p>
                <p className="text-[11px] text-primary-400 mt-1">
                  {results.decision_agreement!.dangerous_error_count} unsafe reuse cases
                </p>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100">
                <h2 className="text-lg font-semibold text-primary-900 mb-1">
                  Predicted vs. Actual SoH (Held-Out Cells)
                </h2>
                <p className="text-xs text-primary-500 mb-4">
                  Each point is a discharge cycle from a battery excluded from training.
                </p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        type="number"
                        dataKey="actual_soh"
                        name="Actual SoH"
                        unit="%"
                        domain={[40, 105]}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        type="number"
                        dataKey="predicted_soh"
                        name="Predicted SoH"
                        unit="%"
                        domain={[40, 105]}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                      <ReferenceLine
                        segment={[
                          { x: 45, y: 45 },
                          { x: 100, y: 100 },
                        ]}
                        stroke="#111827"
                        strokeDasharray="4 4"
                      />
                      <Scatter
                        name="Held-out Cycles"
                        data={results.plot_points || []}
                        fill="#0f766e"
                      />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100">
                <h2 className="text-lg font-semibold text-primary-900 mb-1">
                  SoH Error by Held-Out Battery (MAE &amp; RMSE)
                </h2>
                <p className="text-xs text-primary-500 mb-4">
                  Leave-One-Battery-Out error in percentage points.
                </p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={results.per_battery || []} margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="battery_id" tick={{ fontSize: 12 }} />
                      <YAxis unit=" pts" tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="soh_mae_pts" name="SoH MAE (pts)" fill="#111827" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="soh_rmse_pts" name="SoH RMSE (pts)" fill="#0f766e" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Per-battery table */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 overflow-x-auto">
              <h2 className="text-lg font-semibold text-primary-900 mb-4">Per-Battery Breakdown</h2>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-primary-100 text-xs text-primary-500 uppercase">
                    <th className="py-2 pr-4">Battery ID</th>
                    <th className="py-2 pr-4">Cycles</th>
                    <th className="py-2 pr-4">SoH Range</th>
                    <th className="py-2 pr-4">SoH MAE</th>
                    <th className="py-2 pr-4">SoH RMSE</th>
                    <th className="py-2 pr-4">RUL 80% MAE</th>
                    <th className="py-2 pr-4">RUL 70% MAE</th>
                    <th className="py-2">RUL 60% MAE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-100">
                  {(results.per_battery || []).map((b) => (
                    <tr key={b.battery_id}>
                      <td className="py-2.5 pr-4 font-semibold text-primary-900">{b.battery_id}</td>
                      <td className="py-2.5 pr-4 text-primary-700">{b.cycles}</td>
                      <td className="py-2.5 pr-4 text-primary-700">{b.soh_min}%–{b.soh_max}%</td>
                      <td className="py-2.5 pr-4 text-primary-900">{b.soh_mae_pts} pts</td>
                      <td className="py-2.5 pr-4 text-primary-900">{b.soh_rmse_pts} pts</td>
                      <td className="py-2.5 pr-4 text-primary-700">{b.rul_80_mae_cycles} cyc</td>
                      <td className="py-2.5 pr-4 text-primary-700">{b.rul_70_mae_cycles} cyc</td>
                      <td className="py-2.5 text-primary-700">{b.rul_60_mae_cycles} cyc</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Limitations Box */}
            <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-semibold text-amber-900 mb-1">
                    Validation Limitations &amp; Scope
                  </h3>
                  <ul className="text-sm text-amber-900/90 space-y-1 list-disc list-inside">
                    <li>
                      <strong>Lab cells, not Indian field packs:</strong> NASA PCoE cells are 18650 laboratory cells (~2 Ah) cycled under controlled room-temperature profiles, not multi-cell EV battery packs operating under Indian ambient temperatures and drive cycles.
                    </li>
                    <li>
                      <strong>Thresholds pending expert review:</strong> The 80% / 70% / 60% SoH routing thresholds and 48 °C thermal safety cutoff are assumed values from published second-life guidance and require domain expert validation before field deployment.
                    </li>
                    <li>
                      <strong>Reproducibility:</strong> Full script and citation details are in <code className="bg-amber-100 px-1 rounded">validation/run.py</code> and <code className="bg-amber-100 px-1 rounded">validation/README.md</code>, or inspect <Link href="/about" className="underline font-medium">What&apos;s real vs simulated</Link>.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
