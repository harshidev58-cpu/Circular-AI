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
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Navbar from '@/components/Navbar'
import rawResults from '@/validation/results.json'
import rawV1 from '@/validation/results_v1.json'
import rawV3 from '@/validation/results_v3.json'
import rawV4 from '@/validation/results_v4.json'

const results = rawResults as Record<string, any>
const v1 = rawV1 as Record<string, any>
const v3 = rawV3 as Record<string, any>
const v4 = rawV4 as Record<string, any>

export default function ValidationPage() {
  const isCompleted =
    results.status === 'completed' && results.metrics && results.decision_agreement

  const cmEntries = results.decision_agreement?.confusion_matrix || {}
  const cmCols = ['CONTINUE_EV', 'SECOND_LIFE', 'RECYCLE', 'TEST_REQUIRED']

  return (
    <div className="min-h-screen bg-primary-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-primary-100 text-primary-800 text-xs font-semibold uppercase tracking-wider mb-3">
            <Database className="w-3.5 h-3.5" />
            <span>Nested-LOBO Public Dataset Validation</span>
          </div>
          <h1 className="text-3xl font-semibold text-primary-900 mb-2">
            Empirical Validation on Public Battery Aging Data
          </h1>
          <p className="text-primary-600 max-w-3xl text-sm">
            Leakage-free Nested Leave-One-Battery-Out (LOBO) evaluation of SoH estimation, heteroscedastic uncertainty calibration, and asymmetric expected-cost routing across {results.dataset?.total_discharge_cycles} cycles ({results.dataset?.batteries?.length} NASA PCoE cells).
          </p>
        </div>

        {!isCompleted ? (
          <div className="bg-white rounded-3xl p-10 shadow-card border border-amber-200 text-center">
            <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto mb-3" />
            <h2 className="text-xl font-semibold text-primary-900 mb-2">
              Validation pending — run <code className="bg-primary-100 px-2 py-0.5 rounded text-sm">python validation/run.py</code>
            </h2>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Provenance */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary-400 mb-1">Dataset</p>
                <p className="text-base font-semibold text-primary-900">{results.dataset?.name}</p>
                <p className="text-xs text-primary-500 mt-1">{results.dataset?.citation}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary-400 mb-1">Split Protocol</p>
                <p className="text-sm font-medium text-primary-900">{results.split_method}</p>
                <p className="text-xs text-primary-500 mt-1">
                  Cells: {results.dataset?.batteries.join(', ')} ({results.dataset?.total_discharge_cycles} cycles)
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary-400 mb-1">Run Provenance</p>
                <p className="text-xs text-primary-700">Commit: <code>{results.git_commit}</code> • Seed: <code>{results.seed}</code></p>
                <p className="text-xs text-primary-500 mt-1">{results.estimator}</p>
              </div>
            </div>

            {/* Top Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <p className="text-xs text-primary-500 mb-1">Smoothed SoH MAE</p>
                <p className="text-2xl font-semibold text-primary-900">{results.metrics.soh_mae_pts} pts</p>
                <p className="text-[11px] text-primary-400 mt-1">RMSE: {results.metrics.soh_rmse_pts} pts (raw MAE: {results.metrics.raw_soh_mae_pts})</p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <p className="text-xs text-primary-500 mb-1">Calibration (80% / 90%)</p>
                <p className="text-2xl font-semibold text-primary-900">
                  {results.calibration?.cov80_pct}% / {results.calibration?.cov90_pct}%
                </p>
                <p className="text-[11px] text-primary-400 mt-1">Empirical vs nominal</p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-primary-500">Decided Agreement</p>
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-semibold text-emerald-700">
                  {results.decision_agreement.decided_agreement_pct}%
                </p>
                <p className="text-[11px] text-primary-400 mt-1">
                  Overall exact: {results.decision_agreement.overall_agreement_pct}%
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-primary-500">TEST_REQUIRED Rate</p>
                  <FileCheck className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-2xl font-semibold text-amber-700">
                  {results.decision_agreement.test_required_pct}%
                </p>
                <p className="text-[11px] text-primary-400 mt-1">
                  {results.decision_agreement.test_required_count} / {results.decision_agreement.n} cycles
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-soft border border-primary-100">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-primary-500">Unsafe Error Rate</p>
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                </div>
                <p className="text-2xl font-semibold text-rose-700">
                  {results.decision_agreement.unsafe_pct}%
                </p>
                <p className="text-[11px] text-primary-400 mt-1">
                  {results.decision_agreement.unsafe_count} / {results.decision_agreement.n} cycles (4 cells)
                </p>
              </div>
            </div>

            {/* Before vs After Table */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 overflow-x-auto">
              <h2 className="text-lg font-semibold text-primary-900 mb-1">
                Progression: v1 (4 cells) &rarr; v2 (4 cells) &rarr; v3 Multi-Regime Pooled (18 cells)
              </h2>
              <p className="text-xs text-primary-500 mb-4">
                Honest comparison including metrics that worsened when pooling 4 °C, 24 °C, and 43 °C regimes without temperature conditioning.
              </p>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-primary-100 text-xs text-primary-500 uppercase">
                    <th className="py-2 pr-4">Metric</th>
                    <th className="py-2 pr-4">v1 (4 cells)</th>
                    <th className="py-2 pr-4">v2 (4 cells)</th>
                    <th className="py-2 pr-4">v3 Pooled (18 cells)</th>
                    <th className="py-2">v3 Bootstrap 95% CI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-100">
                  <tr>
                    <td className="py-2 pr-4 font-medium">SoH MAE / RMSE (pts)</td>
                    <td className="py-2 pr-4">{v1.metrics.soh_mae_pts} / {v1.metrics.soh_rmse_pts}</td>
                    <td className="py-2 pr-4">{results.metrics.soh_mae_pts} / {results.metrics.soh_rmse_pts}</td>
                    <td className="py-2 pr-4 font-semibold">{v3.pooled.metrics.soh_mae_pts} / {v3.pooled.metrics.soh_rmse_pts}</td>
                    <td className="py-2 text-xs text-primary-600">[{v3.pooled.bootstrap_95ci.soh_mae_pts[0]}, {v3.pooled.bootstrap_95ci.soh_mae_pts[1]}] MAE</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-medium">Unsafe Error Rate</td>
                    <td className="py-2 pr-4">{v1.decision_agreement.dangerous_error_pct}% ({v1.decision_agreement.dangerous_error_count} / {v1.dataset.total_discharge_cycles} RECYCLE&rarr;reuse)</td>
                    <td className="py-2 pr-4">{results.decision_agreement.unsafe_pct}% ({results.decision_agreement.unsafe_count} / {results.decision_agreement.n})</td>
                    <td className="py-2 pr-4 font-semibold">{v3.pooled.decision_agreement.unsafe_pct}% ({v3.pooled.decision_agreement.unsafe_count} / {v3.pooled.total_cycles.toLocaleString()})</td>
                    <td className="py-2 text-xs text-primary-600">[{v3.pooled.bootstrap_95ci.unsafe_pct[0]}%, {v3.pooled.bootstrap_95ci.unsafe_pct[1]}%]</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-medium">TEST_REQUIRED Rate</td>
                    <td className="py-2 pr-4">{v1.decision_agreement.test_required_pct}% ({Math.round((v1.decision_agreement.test_required_pct / 100) * v1.dataset.total_discharge_cycles)} / {v1.dataset.total_discharge_cycles})</td>
                    <td className="py-2 pr-4">{results.decision_agreement.test_required_pct}% ({results.decision_agreement.test_required_count} / {results.decision_agreement.n})</td>
                    <td className="py-2 pr-4 font-semibold">{v3.pooled.decision_agreement.test_required_pct}% ({v3.pooled.decision_agreement.test_required_count} / {v3.pooled.total_cycles.toLocaleString()})</td>
                    <td className="py-2 text-xs text-primary-600">[{v3.pooled.bootstrap_95ci.test_required_pct[0]}%, {v3.pooled.bootstrap_95ci.test_required_pct[1]}%]</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-medium">Wasteful Rate</td>
                    <td className="py-2 pr-4 text-primary-500">— (not in v1 JSON; 1.73% in DIAGNOSIS.md)</td>
                    <td className="py-2 pr-4">{results.decision_agreement.wasteful_pct}% ({results.decision_agreement.wasteful_count} / {results.decision_agreement.n})</td>
                    <td className="py-2 pr-4 font-semibold">{v3.pooled.decision_agreement.wasteful_pct}% ({v3.pooled.decision_agreement.wasteful_count} / {v3.pooled.total_cycles.toLocaleString()})</td>
                    <td className="py-2 text-xs text-primary-600">—</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-medium">Decided Agreement</td>
                    <td className="py-2 pr-4">{v1.decision_agreement.decided_agreement_pct}%</td>
                    <td className="py-2 pr-4">{results.decision_agreement.decided_agreement_pct}%</td>
                    <td className="py-2 pr-4 font-semibold">{v3.pooled.decision_agreement.decided_agreement_pct}%</td>
                    <td className="py-2 text-xs text-primary-600">—</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-medium">Calibration (80% / 90%)</td>
                    <td className="py-2 pr-4 text-primary-500">— (not in v1 JSON; const σ ±{v1.decision_agreement.uncertainty_used_pts})</td>
                    <td className="py-2 pr-4">{results.calibration.cov80_pct}% / {results.calibration.cov90_pct}%</td>
                    <td className="py-2 pr-4 font-semibold">{v3.pooled.calibration.cov80_pct}% / {v3.pooled.calibration.cov90_pct}%</td>
                    <td className="py-2 text-xs text-primary-600">Heteroscedastic σ</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Per-Dataset Table (v3) */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 overflow-x-auto">
              <h2 className="text-lg font-semibold text-primary-900 mb-1">
                v3 Per-Dataset / Operating Regime Results (18 Cells, 1,448 Cycles)
              </h2>
              <p className="text-xs text-primary-500 mb-4">
                Each regime has a separate loader and Nested-LOBO run. Chemistry: LiCoO₂/NCA-class 18650 (LFP: pending — 0 cells in validation/data/). Band coverage across 18 cells: ≥80% ({v3.band_coverage_cells.ge_80}), 70–80% ({v3.band_coverage_cells['70_to_80']}), 60–70% ({v3.band_coverage_cells['60_to_70']}), &lt;60% ({v3.band_coverage_cells.lt_60}), Temp ≥48 °C ({v3.band_coverage_cells.safety_temp_ge_48}).
              </p>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-primary-100 text-primary-500 uppercase">
                    <th className="py-2 pr-3">Dataset / Regime</th>
                    <th className="py-2 pr-3">Cells / Cycles</th>
                    <th className="py-2 pr-3">SoH MAE / RMSE</th>
                    <th className="py-2 pr-3">Cov 80% / 90%</th>
                    <th className="py-2 pr-3">Unsafe</th>
                    <th className="py-2 pr-3">TEST_REQ</th>
                    <th className="py-2">Decided Agree</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-100">
                  {Object.entries(v3.per_dataset || {}).map(([dsId, ds]: [string, any]) => (
                    <tr key={dsId}>
                      <td className="py-2 pr-3 font-semibold text-primary-900">{dsId}</td>
                      <td className="py-2 pr-3">{ds.n_cells} / {ds.total_cycles}</td>
                      <td className="py-2 pr-3">{ds.metrics.soh_mae_pts} / {ds.metrics.soh_rmse_pts} pts</td>
                      <td className="py-2 pr-3">{ds.calibration.cov80_pct}% / {ds.calibration.cov90_pct}%</td>
                      <td className="py-2 pr-3">{ds.decision_agreement.unsafe_pct}% ({ds.decision_agreement.unsafe_count})</td>
                      <td className="py-2 pr-3">{ds.decision_agreement.test_required_pct}%</td>
                      <td className="py-2">{ds.decision_agreement.decided_agreement_pct}%</td>
                    </tr>
                  ))}
                  <tr className="bg-primary-50 font-semibold">
                    <td className="py-2 pr-3">POOLED (all 4 regimes)</td>
                    <td className="py-2 pr-3">{v3.pooled.n_cells} / {v3.pooled.total_cycles}</td>
                    <td className="py-2 pr-3">{v3.pooled.metrics.soh_mae_pts} / {v3.pooled.metrics.soh_rmse_pts} pts</td>
                    <td className="py-2 pr-3">{v3.pooled.calibration.cov80_pct}% / {v3.pooled.calibration.cov90_pct}%</td>
                    <td className="py-2 pr-3">{v3.pooled.decision_agreement.unsafe_pct}% ({v3.pooled.decision_agreement.unsafe_count})</td>
                    <td className="py-2 pr-3">{v3.pooled.decision_agreement.test_required_pct}%</td>
                    <td className="py-2">{v3.pooled.decision_agreement.decided_agreement_pct}%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* v4 Operating-Condition Features & Leave-One-Condition-Out */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-primary-900 mb-1">
                  v4: Adding Operating-Condition Features (v3 Pooled vs. v4 Pooled &amp; Leave-One-Condition-Out)
                </h2>
                <p className="text-xs text-primary-500">
                  All 18 cells are NASA PCoE 18650 LiCoO₂/NCA-class lab cells (1,310 clean cycles after removing 138 immediate-cutoff &lt;0.2 Ah glitch cycles in B0042–B0044; see <code className="bg-primary-100 px-1 rounded">validation/DIAGNOSIS_V4.md</code>). No multi-dataset or LFP validation is claimed.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="overflow-x-auto">
                  <h3 className="text-sm font-semibold text-primary-900 mb-2">v3 Pooled vs. v4 Pooled (18 cells)</h3>
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-primary-100 text-primary-500 uppercase">
                        <th className="py-2 pr-3">Metric</th>
                        <th className="py-2 pr-3">v3 Pooled</th>
                        <th className="py-2 pr-3">v4 Ridge</th>
                        <th className="py-2">v4 GBR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary-100">
                      <tr>
                        <td className="py-2 pr-3 font-medium">SoH MAE / RMSE</td>
                        <td className="py-2 pr-3">{v3.pooled.metrics.soh_mae_pts} / {v3.pooled.metrics.soh_rmse_pts}</td>
                        <td className="py-2 pr-3 font-semibold">{v4.pooled_nested_lobo.ridge.soh_mae_pts} / {v4.pooled_nested_lobo.ridge.soh_rmse_pts}</td>
                        <td className="py-2">{v4.pooled_nested_lobo.gradient_boosting.soh_mae_pts} / {v4.pooled_nested_lobo.gradient_boosting.soh_rmse_pts}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-medium">Unsafe Rate</td>
                        <td className="py-2 pr-3">{v3.pooled.decision_agreement.unsafe_pct}% ({v3.pooled.decision_agreement.unsafe_count})</td>
                        <td className="py-2 pr-3 font-semibold text-emerald-700">{v4.pooled_nested_lobo.ridge.unsafe_pct}% ({v4.pooled_nested_lobo.ridge.unsafe_count})</td>
                        <td className="py-2">{v4.pooled_nested_lobo.gradient_boosting.unsafe_pct}% ({v4.pooled_nested_lobo.gradient_boosting.unsafe_count})</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-medium">TEST_REQUIRED</td>
                        <td className="py-2 pr-3">{v3.pooled.decision_agreement.test_required_pct}%</td>
                        <td className="py-2 pr-3 font-semibold">{v4.pooled_nested_lobo.ridge.test_required_pct}%</td>
                        <td className="py-2">{v4.pooled_nested_lobo.gradient_boosting.test_required_pct}%</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-medium">Wasteful Rate</td>
                        <td className="py-2 pr-3">{v3.pooled.decision_agreement.wasteful_pct}% ({v3.pooled.decision_agreement.wasteful_count})</td>
                        <td className="py-2 pr-3 text-amber-700 font-semibold">{v4.pooled_nested_lobo.ridge.wasteful_pct}% ({v4.pooled_nested_lobo.ridge.wasteful_count})</td>
                        <td className="py-2">{v4.pooled_nested_lobo.gradient_boosting.wasteful_pct}% ({v4.pooled_nested_lobo.gradient_boosting.wasteful_count})</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-medium">Cov 80% / 90%</td>
                        <td className="py-2 pr-3">{v3.pooled.calibration.cov80_pct}% / {v3.pooled.calibration.cov90_pct}%</td>
                        <td className="py-2 pr-3 font-semibold">{v4.pooled_nested_lobo.ridge.cov80_pct}% / {v4.pooled_nested_lobo.ridge.cov90_pct}%</td>
                        <td className="py-2">{v4.pooled_nested_lobo.gradient_boosting.cov80_pct}% / {v4.pooled_nested_lobo.gradient_boosting.cov90_pct}%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto">
                  <h3 className="text-sm font-semibold text-primary-900 mb-2">Leave-One-Condition-Out &amp; OOD Firing Rate</h3>
                  <p className="text-[11px] text-amber-800 mb-2">
                    LOCO Overall: SoH MAE <strong>{v4.leave_one_condition_out.overall_no_ood.soh_mae_pts} pts</strong>, Calibration <strong>{v4.leave_one_condition_out.overall_no_ood.cov80_pct}% / {v4.leave_one_condition_out.overall_no_ood.cov90_pct}%</strong> (80%/90%), Unsafe <strong>{v4.leave_one_condition_out.overall_with_ood.unsafe_pct}% ({v4.leave_one_condition_out.overall_with_ood.unsafe_count}/{v4.leave_one_condition_out.overall_with_ood.n})</strong> — <strong>uncertainty is overconfident on unseen conditions</strong>.
                  </p>
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-primary-100 text-primary-500 uppercase">
                        <th className="py-2 pr-2">Held-Out Condition</th>
                        <th className="py-2 pr-2">MAE / RMSE</th>
                        <th className="py-2 pr-2">Cov 80% / 90%</th>
                        <th className="py-2 pr-2">OOD Fired</th>
                        <th className="py-2 pr-2">Unsafe</th>
                        <th className="py-2">TEST_REQ (OOD)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary-100">
                      {Object.entries(v4.leave_one_condition_out?.per_condition || {}).map(([cond, c]: [string, any]) => (
                        <tr key={cond}>
                          <td className="py-2 pr-2 font-semibold">{cond}</td>
                          <td className="py-2 pr-2">{c.no_ood.soh_mae_pts} / {c.no_ood.soh_rmse_pts}</td>
                          <td className="py-2 pr-2">{c.no_ood.cov80_pct}% / {c.no_ood.cov90_pct}%</td>
                          <td className="py-2 pr-2">{c.with_ood.ood_fired_pct}%</td>
                          <td className="py-2 pr-2">{c.with_ood.unsafe_pct}% ({c.with_ood.unsafe_count})</td>
                          <td className="py-2">{c.no_ood.test_required_pct}% &rarr; {c.with_ood.test_required_pct}%</td>
                        </tr>
                      ))}
                      <tr className="bg-primary-50 font-semibold">
                        <td className="py-2 pr-2">LOCO Overall ({v4.leave_one_condition_out.overall_no_ood.n.toLocaleString()} cyc)</td>
                        <td className="py-2 pr-2">{v4.leave_one_condition_out.overall_no_ood.soh_mae_pts} / {v4.leave_one_condition_out.overall_no_ood.soh_rmse_pts}</td>
                        <td className="py-2 pr-2">{v4.leave_one_condition_out.overall_no_ood.cov80_pct}% / {v4.leave_one_condition_out.overall_no_ood.cov90_pct}%</td>
                        <td className="py-2 pr-2">{v4.leave_one_condition_out.overall_with_ood.ood_fired_pct}%</td>
                        <td className="py-2 pr-2">{v4.leave_one_condition_out.overall_with_ood.unsafe_pct}% ({v4.leave_one_condition_out.overall_with_ood.unsafe_count}/{v4.leave_one_condition_out.overall_with_ood.n})</td>
                        <td className="py-2">{v4.leave_one_condition_out.overall_no_ood.test_required_pct}% &rarr; {v4.leave_one_condition_out.overall_with_ood.test_required_pct}%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Where the improvement came from + 138-cycle exclusion disclosure */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="overflow-x-auto">
                  <h3 className="text-sm font-semibold text-primary-900 mb-1">Where the Improvement Came From</h3>
                  <p className="text-[11px] text-primary-600 mb-2">
                    Most of the first MAE reduction came from removing the {v4.dataset.excluded_glitch_cycles} artifact cycles, not from model changes.
                  </p>
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-primary-100 text-primary-500 uppercase">
                        <th className="py-2 pr-3">Stage</th>
                        <th className="py-2 pr-3">Cycles</th>
                        <th className="py-2 pr-3">SoH MAE</th>
                        <th className="py-2">Unsafe</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary-100">
                      <tr>
                        <td className="py-2 pr-3 font-medium">v3 Pooled (all cycles, no op_cond)</td>
                        <td className="py-2 pr-3">{v3.pooled.total_cycles.toLocaleString()}</td>
                        <td className="py-2 pr-3">{v3.pooled.metrics.soh_mae_pts} pts</td>
                        <td className="py-2">{v3.pooled.decision_agreement.unsafe_pct}% ({v3.pooled.decision_agreement.unsafe_count})</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-medium">v4 base_8 (without {v4.dataset.excluded_glitch_cycles} artifact cycles)</td>
                        <td className="py-2 pr-3">{v4.feature_ablation.base_8.n.toLocaleString()}</td>
                        <td className="py-2 pr-3">{v4.feature_ablation.base_8.soh_mae_pts} pts</td>
                        <td className="py-2">{v4.feature_ablation.base_8.unsafe_pct}% ({v4.feature_ablation.base_8.unsafe_count})</td>
                      </tr>
                      <tr className="bg-primary-50 font-semibold">
                        <td className="py-2 pr-3">v4 base_8 + op_cond (ambient temp &amp; current)</td>
                        <td className="py-2 pr-3">{v4.pooled_nested_lobo.ridge.n.toLocaleString()}</td>
                        <td className="py-2 pr-3">{v4.pooled_nested_lobo.ridge.soh_mae_pts} pts</td>
                        <td className="py-2">{v4.pooled_nested_lobo.ridge.unsafe_pct}% ({v4.pooled_nested_lobo.ridge.unsafe_count})</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                  <h3 className="text-sm font-semibold text-amber-900 mb-1.5">
                    Disclosure: {v4.dataset.excluded_glitch_cycles} Excluded Cycles
                  </h3>
                  <p className="text-xs text-amber-900/90 leading-relaxed">
                    Between <code>run_v3</code> ({v3.pooled.total_cycles.toLocaleString()} cycles) and <code>run_v4</code> ({v4.dataset.total_cycles.toLocaleString()} cycles), {v4.dataset.excluded_glitch_cycles} cycles were excluded: cells <code>B0042–B0044</code>, cycles 41–86, where measured capacity dropped to &lt;0.2 Ah under 4 °C / 4 A and then recovered at cycle 87 under 1 A. This exclusion was decided <strong>after seeing the first full run (v3)</strong>. Full per-cycle log: <code className="bg-amber-100 px-1 rounded">validation/EXCLUSIONS.md</code>.
                  </p>
                </div>
              </div>

              {/* Feature Ablation & Temp-Normalized SoH */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="overflow-x-auto">
                  <h3 className="text-sm font-semibold text-primary-900 mb-2">Feature Ablation on Held-Out Cells (Pooled Ridge)</h3>
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-primary-100 text-primary-500 uppercase">
                        <th className="py-2 pr-2">Feature Set</th>
                        <th className="py-2 pr-2">MAE / RMSE</th>
                        <th className="py-2 pr-2">Unsafe</th>
                        <th className="py-2">TEST_REQ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary-100">
                      {Object.entries(v4.feature_ablation || {}).map(([label, m]: [string, any]) => (
                        <tr key={label}>
                          <td className="py-2 pr-2 font-medium">{label}</td>
                          <td className="py-2 pr-2">{m.soh_mae_pts} / {m.soh_rmse_pts}</td>
                          <td className="py-2 pr-2">{m.unsafe_pct}% ({m.unsafe_count})</td>
                          <td className="py-2">{m.test_required_pct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto">
                  <h3 className="text-sm font-semibold text-primary-900 mb-2">Per-Cell Temperature-Normalized SoH Comparison</h3>
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-primary-100 text-primary-500 uppercase">
                        <th className="py-2 pr-2">SoH Target</th>
                        <th className="py-2 pr-2">MAE / RMSE</th>
                        <th className="py-2 pr-2">Cov 80%</th>
                        <th className="py-2 pr-2">Unsafe</th>
                        <th className="py-2">TEST_REQ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary-100">
                      <tr>
                        <td className="py-2 pr-2 font-medium">Without Temp Norm (Cycle-1 baseline)</td>
                        <td className="py-2 pr-2">{v4.soh_normalization_comparison.without_temp_norm.soh_mae_pts} / {v4.soh_normalization_comparison.without_temp_norm.soh_rmse_pts}</td>
                        <td className="py-2 pr-2">{v4.soh_normalization_comparison.without_temp_norm.cov80_pct}%</td>
                        <td className="py-2 pr-2">{v4.soh_normalization_comparison.without_temp_norm.unsafe_pct}% ({v4.soh_normalization_comparison.without_temp_norm.unsafe_count})</td>
                        <td className="py-2">{v4.soh_normalization_comparison.without_temp_norm.test_required_pct}%</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 font-medium">With Temp Norm (Own-temp baseline)</td>
                        <td className="py-2 pr-2">{v4.soh_normalization_comparison.with_temp_norm.soh_mae_pts} / {v4.soh_normalization_comparison.with_temp_norm.soh_rmse_pts}</td>
                        <td className="py-2 pr-2">{v4.soh_normalization_comparison.with_temp_norm.cov80_pct}%</td>
                        <td className="py-2 pr-2">{v4.soh_normalization_comparison.with_temp_norm.unsafe_pct}% ({v4.soh_normalization_comparison.with_temp_norm.unsafe_count})</td>
                        <td className="py-2">{v4.soh_normalization_comparison.with_temp_norm.test_required_pct}%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Plain-language "What This Means" box */}
              <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-sky-900 mb-1.5">What This Means in Plain Language</h3>
                <p className="text-xs text-sky-900/90 leading-relaxed">
                  When the model knows the battery&apos;s operating temperature and discharge current (and excludes the {v4.dataset.excluded_glitch_cycles} immediate-cutoff glitch cycles), a simple linear Ridge model estimates SoH within <strong>{v4.pooled_nested_lobo.ridge.soh_mae_pts} percentage points</strong> across all {v4.dataset.cells} cells ({v4.dataset.total_cycles.toLocaleString()} cycles), keeps unsafe routing at <strong>{v4.pooled_nested_lobo.ridge.unsafe_pct}%</strong> ({v4.pooled_nested_lobo.ridge.unsafe_count} of {v4.pooled_nested_lobo.ridge.n.toLocaleString()} cycles), and calibrates uncertainty right on target ({v4.pooled_nested_lobo.ridge.cov80_pct}% for nominal 80%). Adding voltage spread (<code>v_std</code>) gives MAE {v4.feature_ablation['op_cond + v_std'].soh_mae_pts} and unsafe {v4.feature_ablation['op_cond + v_std'].unsafe_pct}%, whereas noisy NASA impedance (<code>Re, Rct</code>) worsens MAE to {v4.feature_ablation['op_cond + impedance (Re, Rct)'].soh_mae_pts}. When tested on a <em>brand-new temperature or load profile</em> (Leave-One-Condition-Out), error rises to {v4.leave_one_condition_out.overall_no_ood.soh_mae_pts} pts and uncertainty intervals are overconfident ({v4.leave_one_condition_out.overall_no_ood.cov80_pct}% / {v4.leave_one_condition_out.overall_no_ood.cov90_pct}% vs. 80% / 90% nominal); the out-of-distribution (OOD) check fires on {v4.leave_one_condition_out.overall_with_ood.ood_fired_pct}% of cycles to force physical testing.
                </p>
              </div>
            </div>

            {/* Trade-off Curve & Calibration Plot */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100">
                <h2 className="text-lg font-semibold text-primary-900 mb-1">
                  Risk–Deferral Trade-Off Curve (C_UNSAFE Ratio)
                </h2>
                <p className="text-xs text-primary-500 mb-4">
                  Across fixed C_UNSAFE ratios (3, 10, 30, 100) with C_WASTE=1, C_TEST=0.5.
                </p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={results.tradeoff_curve || []} margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="c_unsafe" tick={{ fontSize: 11 }} label={{ value: 'C_UNSAFE', position: 'insideBottom', offset: -10, fontSize: 11 }} />
                      <YAxis unit="%" tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="unsafe_pct" name="Unsafe Rate (%)" stroke="#dc2626" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="test_required_pct" name="TEST_REQUIRED (%)" stroke="#d97706" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="wasteful_pct" name="Wasteful Rate (%)" stroke="#0f766e" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100">
                <h2 className="text-lg font-semibold text-primary-900 mb-1">
                  Heteroscedastic Interval Calibration
                </h2>
                <p className="text-xs text-primary-500 mb-4">
                  Empirical coverage vs. nominal confidence level on held-out batteries.
                </p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis type="number" dataKey="nominal_pct" name="Nominal" unit="%" domain={[40, 100]} tick={{ fontSize: 11 }} />
                      <YAxis type="number" dataKey="empirical_pct" name="Empirical" unit="%" domain={[40, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <ReferenceLine segment={[{ x: 45, y: 45 }, { x: 100, y: 100 }]} stroke="#111827" strokeDasharray="4 4" />
                      <Scatter name="Calibration" data={results.calibration?.curve || []} fill="#0f766e" />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Estimator Comparison & Threshold Sensitivity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 overflow-x-auto">
                <h2 className="text-lg font-semibold text-primary-900 mb-3">Estimator Comparison (Outer LOBO)</h2>
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-primary-100 text-primary-500 uppercase">
                      <th className="py-2 pr-3">Estimator</th>
                      <th className="py-2 pr-3">MAE</th>
                      <th className="py-2 pr-3">RMSE</th>
                      <th className="py-2">B0006 MAE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary-100">
                    {(results.estimator_comparison || []).map((e: any) => (
                      <tr key={e.estimator}>
                        <td className="py-2 pr-3 font-semibold">{e.estimator}</td>
                        <td className="py-2 pr-3">{e.soh_mae_pts} pts</td>
                        <td className="py-2 pr-3">{e.soh_rmse_pts} pts</td>
                        <td className="py-2">{e.per_battery_mae?.B0006} pts</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 overflow-x-auto">
                <h2 className="text-lg font-semibold text-primary-900 mb-1">Threshold Shift Sensitivity (-5 / +5 SoH pts)</h2>
                <p className="text-[11px] text-primary-500 mb-3">
                  Note: ground-truth labels use the same policy thresholds, so this tests estimation quality for the policy, not the policy itself.
                </p>
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-primary-100 text-primary-500 uppercase">
                      <th className="py-2 pr-3">Thresholds</th>
                      <th className="py-2 pr-3">Unsafe</th>
                      <th className="py-2 pr-3">TEST_REQ</th>
                      <th className="py-2 pr-3">Wasteful</th>
                      <th className="py-2">Decided Agree</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary-100">
                    {(results.threshold_sensitivity || []).map((t: any) => (
                      <tr key={t.thresholds}>
                        <td className="py-2 pr-3 font-semibold">{t.thresholds}</td>
                        <td className="py-2 pr-3">{t.unsafe_pct}% ({t.unsafe_count})</td>
                        <td className="py-2 pr-3">{t.test_required_pct}%</td>
                        <td className="py-2 pr-3">{t.wasteful_pct}%</td>
                        <td className="py-2">{t.decided_agreement_pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Per-Battery Table */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 overflow-x-auto">
              <h2 className="text-lg font-semibold text-primary-900 mb-1">
                Per-Battery Breakdown (4 Cells — Small-Sample Spread)
              </h2>
              <p className="text-xs text-primary-500 mb-4">
                With only 4 batteries, per-battery variance is the real error bar.
              </p>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-primary-100 text-primary-500 uppercase">
                    <th className="py-2 pr-3">Battery</th>
                    <th className="py-2 pr-3">Cycles</th>
                    <th className="py-2 pr-3">SoH Range</th>
                    <th className="py-2 pr-3">Tuned W / C</th>
                    <th className="py-2 pr-3">Raw -&gt; Sm MAE</th>
                    <th className="py-2 pr-3">Mean σ</th>
                    <th className="py-2 pr-3">Cov 80% / 90%</th>
                    <th className="py-2 pr-3">Unsafe</th>
                    <th className="py-2">TEST_REQ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-100">
                  {(results.per_battery || []).map((b: any) => (
                    <tr key={b.battery_id}>
                      <td className="py-2.5 pr-3 font-semibold text-primary-900">{b.battery_id}</td>
                      <td className="py-2.5 pr-3">{b.cycles}</td>
                      <td className="py-2.5 pr-3">{b.soh_min}%–{b.soh_max}%</td>
                      <td className="py-2.5 pr-3">W={b.tuned_window}, C={b.tuned_c_unsafe}</td>
                      <td className="py-2.5 pr-3">{b.raw_soh_mae_pts} &rarr; <strong>{b.soh_mae_pts}</strong> pts</td>
                      <td className="py-2.5 pr-3">±{b.mean_sigma_pts}</td>
                      <td className="py-2.5 pr-3">{b.cov80_pct}% / {b.cov90_pct}%</td>
                      <td className="py-2.5 pr-3">{b.unsafe_pct}% ({b.unsafe_count})</td>
                      <td className="py-2.5">{b.test_required_pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Confusion Matrix */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-primary-100 overflow-x-auto">
              <h2 className="text-lg font-semibold text-primary-900 mb-3">Overall Confusion Matrix (v2 Nested-LOBO, n={results.decision_agreement.n})</h2>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-primary-100 text-primary-500 uppercase">
                    <th className="py-2 pr-4">True \ Predicted</th>
                    {cmCols.map((c) => (
                      <th key={c} className="py-2 pr-4">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-100">
                  {Object.keys(cmEntries).map((rowKey) => (
                    <tr key={rowKey}>
                      <td className="py-2 pr-4 font-semibold">{rowKey}</td>
                      {cmCols.map((c) => (
                        <td key={c} className="py-2 pr-4">{cmEntries[rowKey]?.[c] ?? 0}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Limitations */}
            <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-semibold text-amber-900 mb-1">
                    Validation Limitations &amp; Scope
                  </h3>
                  <ul className="text-sm text-amber-900/90 space-y-1 list-disc list-inside">
                    <li>
                      <strong>Non-zero unsafe rate:</strong> The nested-LOBO pipeline achieved {results.decision_agreement.unsafe_pct}% unsafe routing ({results.decision_agreement.unsafe_count} out of {results.decision_agreement.n} cycles across {results.dataset.batteries.length} batteries); zero unsafe errors are not guaranteed without physical testing.
                    </li>
                    <li>
                      <strong>Lab cells, not Indian field packs:</strong> NASA PCoE cells are 18650 laboratory cells (~2 Ah) cycled under controlled room-temperature profiles, not multi-cell EV battery packs operating under Indian ambient temperatures.
                    </li>
                    <li>
                      <strong>Thresholds &amp; cost ratios pending expert review:</strong> The 60% / 80% SoH thresholds, 48 °C cutoff, and asymmetric cost ratios are assumed values pending domain expert review. See <Link href="/about" className="underline font-medium">What&apos;s real vs simulated</Link>.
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
