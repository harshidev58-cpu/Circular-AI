'use client'

import Link from 'next/link'
import {
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  Database,
  FileCheck,
  ShieldAlert,
} from 'lucide-react'
import {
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
    v4.status === 'completed' && v4.pooled_nested_lobo?.ridge && results.metrics

  const v4Ridge = v4.pooled_nested_lobo?.ridge
  const cmEntries = results.decision_agreement?.confusion_matrix || {}
  const cmCols = ['CONTINUE_EV', 'SECOND_LIFE', 'RECYCLE', 'TEST_REQUIRED']

  return (
    <div className="min-h-screen bg-[#1B1B1B] text-neutral-100">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#F28C1E] mb-1">
            Nested-LOBO Public Dataset Evidence
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
            Empirical <span className="text-[#F28C1E]">Validation</span>
          </h1>
          <p className="text-sm text-neutral-300 mt-1 max-w-3xl">
            Leakage-free Nested Leave-One-Battery-Out (LOBO) evaluation on NASA PCoE 18650 LiCoO₂/NCA-class lab cells (<code className="bg-[#2B2B2B] px-1 rounded">validation/results_v4.json</code>).
          </p>
        </div>

        {/* Badge Row */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
            Real: NASA validation
          </span>
          <span className="px-3 py-1 rounded-full bg-[#F28C1E]/15 text-[#F28C1E] border border-[#F28C1E]/30 font-semibold">
            Sample: demo batteries
          </span>
          <span className="px-3 py-1 rounded-full bg-white/10 text-neutral-300 border border-white/15 font-semibold">
            Planned: field data
          </span>
        </div>

        {!isCompleted ? (
          <div className="bg-[#2B2B2B] rounded-2xl p-10 border border-amber-500/40 text-center">
            <AlertTriangle className="w-10 h-10 text-[#F28C1E] mx-auto mb-3" />
            <h2 className="text-xl font-extrabold text-white mb-2">
              Validation pending — run <code>python validation/run_v4.py</code>
            </h2>
          </div>
        ) : (
          <>
            {/* 4 Headline Stat Cards from results_v4.json */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#2B2B2B] rounded-2xl p-5 border border-white/10 shadow-card">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-neutral-400">Cells &amp; Clean Cycles</p>
                  <Database className="w-4 h-4 text-[#F28C1E]" />
                </div>
                <p className="text-2xl font-extrabold text-white">
                  {v4.dataset.cells} cells / {v4.dataset.total_cycles.toLocaleString()}
                </p>
                <p className="text-[11px] text-neutral-400 mt-1">
                  4 NASA PCoE regimes (LFP: pending)
                </p>
              </div>

              <div className="bg-[#2B2B2B] rounded-2xl p-5 border border-white/10 shadow-card">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-neutral-400">SoH MAE (v4 Ridge)</p>
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-2xl font-extrabold text-white">
                  {v4Ridge.soh_mae_pts} pts
                </p>
                <p className="text-[11px] text-neutral-400 mt-1">
                  RMSE: {v4Ridge.soh_rmse_pts} pts • Cal: {v4Ridge.cov80_pct}% / {v4Ridge.cov90_pct}%
                </p>
              </div>

              <div className="bg-[#2B2B2B] rounded-2xl p-5 border border-white/10 shadow-card">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-neutral-400">Unsafe Error Rate</p>
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                </div>
                <p className="text-2xl font-extrabold text-rose-400">
                  {v4Ridge.unsafe_pct}%
                </p>
                <p className="text-[11px] text-neutral-400 mt-1">
                  {v4Ridge.unsafe_count} / {v4Ridge.n.toLocaleString()} cycles (zero not guaranteed)
                </p>
              </div>

              <div className="bg-[#2B2B2B] rounded-2xl p-5 border border-white/10 shadow-card">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-neutral-400">Deferral (TEST_REQUIRED)</p>
                  <FileCheck className="w-4 h-4 text-[#F28C1E]" />
                </div>
                <p className="text-2xl font-extrabold text-[#F28C1E]">
                  {v4Ridge.test_required_pct}%
                </p>
                <p className="text-[11px] text-neutral-400 mt-1">
                  {v4Ridge.test_required_count} / {v4Ridge.n.toLocaleString()} cycles
                </p>
              </div>
            </div>

            {/* Plain-language "What This Means" box */}
            <div className="bg-[#2B2B2B] border border-[#F28C1E]/40 rounded-2xl p-5 shadow-card">
              <h2 className="text-sm font-extrabold text-[#F28C1E] mb-1.5">
                What This Means in Plain Language
              </h2>
              <p className="text-xs text-neutral-200 leading-relaxed">
                When the model knows the battery&apos;s operating temperature and discharge current (and excludes the {v4.dataset.excluded_glitch_cycles} immediate-cutoff glitch cycles), a simple linear Ridge model estimates SoH within <strong>{v4Ridge.soh_mae_pts} percentage points</strong> across all {v4.dataset.cells} cells ({v4.dataset.total_cycles.toLocaleString()} cycles), keeps unsafe routing at <strong>{v4Ridge.unsafe_pct}%</strong> ({v4Ridge.unsafe_count} of {v4Ridge.n.toLocaleString()} cycles), and calibrates uncertainty right on target ({v4Ridge.cov80_pct}% for nominal 80%). Adding voltage spread (<code>v_std</code>) gives MAE {v4.feature_ablation['op_cond + v_std'].soh_mae_pts} and unsafe {v4.feature_ablation['op_cond + v_std'].unsafe_pct}%, whereas noisy NASA impedance (<code>Re, Rct</code>) worsens MAE to {v4.feature_ablation['op_cond + impedance (Re, Rct)'].soh_mae_pts}. When tested on a <em>brand-new temperature or load profile</em> (Leave-One-Condition-Out), error rises to {v4.leave_one_condition_out.overall_no_ood.soh_mae_pts} pts and uncertainty intervals are overconfident ({v4.leave_one_condition_out.overall_no_ood.cov80_pct}% / {v4.leave_one_condition_out.overall_no_ood.cov90_pct}% vs. 80% / 90% nominal); the out-of-distribution (OOD) check fires on {v4.leave_one_condition_out.overall_with_ood.ood_fired_pct}% of cycles to force physical testing.
              </p>
            </div>

            {/* Collapsible Section 1: Where the Improvement Came From + 138-Cycle Disclosure */}
            <details className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-5 group">
              <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-extrabold text-base text-white">
                <span>Where the Improvement Came From &amp; 138-Cycle Exclusion Disclosure</span>
                <ChevronDown className="w-4 h-4 text-[#F28C1E] group-open:rotate-180 transition-transform" />
              </summary>

              <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="overflow-x-auto">
                  <p className="text-xs text-neutral-300 mb-2">
                    Most of the first MAE reduction came from removing the {v4.dataset.excluded_glitch_cycles} artifact cycles, not from model changes.
                  </p>
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-white/10 text-neutral-400 uppercase">
                        <th className="py-2 pr-3">Stage</th>
                        <th className="py-2 pr-3">Cycles</th>
                        <th className="py-2 pr-3">SoH MAE</th>
                        <th className="py-2">Unsafe</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      <tr>
                        <td className="py-2 pr-3">v3 Pooled (all cycles, no op_cond)</td>
                        <td className="py-2 pr-3">{v3.pooled.total_cycles.toLocaleString()}</td>
                        <td className="py-2 pr-3">{v3.pooled.metrics.soh_mae_pts} pts</td>
                        <td className="py-2">{v3.pooled.decision_agreement.unsafe_pct}% ({v3.pooled.decision_agreement.unsafe_count})</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3">v4 base_8 (without {v4.dataset.excluded_glitch_cycles} artifact cycles)</td>
                        <td className="py-2 pr-3">{v4.feature_ablation.base_8.n.toLocaleString()}</td>
                        <td className="py-2 pr-3">{v4.feature_ablation.base_8.soh_mae_pts} pts</td>
                        <td className="py-2">{v4.feature_ablation.base_8.unsafe_pct}% ({v4.feature_ablation.base_8.unsafe_count})</td>
                      </tr>
                      <tr className="bg-white/5 font-bold text-[#F28C1E]">
                        <td className="py-2 pr-3">v4 base_8 + op_cond (ambient temp &amp; current)</td>
                        <td className="py-2 pr-3">{v4Ridge.n.toLocaleString()}</td>
                        <td className="py-2 pr-3">{v4Ridge.soh_mae_pts} pts</td>
                        <td className="py-2">{v4Ridge.unsafe_pct}% ({v4Ridge.unsafe_count})</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="bg-[#1B1B1B] border border-amber-500/30 rounded-xl p-4">
                  <h3 className="text-sm font-extrabold text-amber-300 mb-1.5">
                    Disclosure: {v4.dataset.excluded_glitch_cycles} Excluded Cycles
                  </h3>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Between <code>run_v3</code> ({v3.pooled.total_cycles.toLocaleString()} cycles) and <code>run_v4</code> ({v4.dataset.total_cycles.toLocaleString()} cycles), {v4.dataset.excluded_glitch_cycles} cycles were excluded: cells <code>B0042–B0044</code>, cycles 41–86, where measured capacity dropped to &lt;0.2 Ah under 4 °C / 4 A and then recovered at cycle 87 under 1 A. This exclusion was decided <strong>after seeing the first full run (v3)</strong>. Full per-cycle log: <code className="text-[#F28C1E]">validation/EXCLUSIONS.md</code>.
                  </p>
                </div>
              </div>
            </details>

            {/* Collapsible Section 2: Unseen-Condition (LOCO), Ablation & Temp Norm */}
            <details className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-5 group">
              <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-extrabold text-base text-white">
                <span>Leave-One-Condition-Out (Unseen Conditions), Feature Ablation &amp; Temp Normalization</span>
                <ChevronDown className="w-4 h-4 text-[#F28C1E] group-open:rotate-180 transition-transform" />
              </summary>

              <div className="mt-5 space-y-6">
                <div className="overflow-x-auto">
                  <p className="text-xs text-amber-300 mb-2">
                    LOCO Overall: SoH MAE <strong>{v4.leave_one_condition_out.overall_no_ood.soh_mae_pts} pts</strong>, Calibration <strong>{v4.leave_one_condition_out.overall_no_ood.cov80_pct}% / {v4.leave_one_condition_out.overall_no_ood.cov90_pct}%</strong> (80%/90%), Unsafe <strong>{v4.leave_one_condition_out.overall_with_ood.unsafe_pct}% ({v4.leave_one_condition_out.overall_with_ood.unsafe_count}/{v4.leave_one_condition_out.overall_with_ood.n})</strong> — <strong>uncertainty is overconfident on unseen conditions</strong>.
                  </p>
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-white/10 text-neutral-400 uppercase">
                        <th className="py-2 pr-2">Held-Out Condition</th>
                        <th className="py-2 pr-2">MAE / RMSE</th>
                        <th className="py-2 pr-2">Cov 80% / 90%</th>
                        <th className="py-2 pr-2">OOD Fired</th>
                        <th className="py-2 pr-2">Unsafe</th>
                        <th className="py-2">TEST_REQ (OOD)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {Object.entries(v4.leave_one_condition_out?.per_condition || {}).map(([cond, c]: [string, any]) => (
                        <tr key={cond}>
                          <td className="py-2 pr-2 font-semibold text-white">{cond}</td>
                          <td className="py-2 pr-2">{c.no_ood.soh_mae_pts} / {c.no_ood.soh_rmse_pts}</td>
                          <td className="py-2 pr-2">{c.no_ood.cov80_pct}% / {c.no_ood.cov90_pct}%</td>
                          <td className="py-2 pr-2">{c.with_ood.ood_fired_pct}%</td>
                          <td className="py-2 pr-2">{c.with_ood.unsafe_pct}% ({c.with_ood.unsafe_count})</td>
                          <td className="py-2">{c.no_ood.test_required_pct}% &rarr; {c.with_ood.test_required_pct}%</td>
                        </tr>
                      ))}
                      <tr className="bg-white/5 font-bold text-[#F28C1E]">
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

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="overflow-x-auto">
                    <h3 className="text-sm font-extrabold text-white mb-2">Feature Ablation (Pooled Ridge)</h3>
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-white/10 text-neutral-400 uppercase">
                          <th className="py-2 pr-2">Feature Set</th>
                          <th className="py-2 pr-2">MAE / RMSE</th>
                          <th className="py-2 pr-2">Unsafe</th>
                          <th className="py-2">TEST_REQ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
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
                    <h3 className="text-sm font-extrabold text-white mb-2">Temp-Normalized SoH Comparison</h3>
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-white/10 text-neutral-400 uppercase">
                          <th className="py-2 pr-2">Target</th>
                          <th className="py-2 pr-2">MAE / RMSE</th>
                          <th className="py-2 pr-2">Cov 80%</th>
                          <th className="py-2 pr-2">Unsafe</th>
                          <th className="py-2">TEST_REQ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        <tr>
                          <td className="py-2 pr-2">Without Temp Norm</td>
                          <td className="py-2 pr-2">{v4.soh_normalization_comparison.without_temp_norm.soh_mae_pts} / {v4.soh_normalization_comparison.without_temp_norm.soh_rmse_pts}</td>
                          <td className="py-2 pr-2">{v4.soh_normalization_comparison.without_temp_norm.cov80_pct}%</td>
                          <td className="py-2 pr-2">{v4.soh_normalization_comparison.without_temp_norm.unsafe_pct}% ({v4.soh_normalization_comparison.without_temp_norm.unsafe_count})</td>
                          <td className="py-2">{v4.soh_normalization_comparison.without_temp_norm.test_required_pct}%</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-2">With Temp Norm</td>
                          <td className="py-2 pr-2">{v4.soh_normalization_comparison.with_temp_norm.soh_mae_pts} / {v4.soh_normalization_comparison.with_temp_norm.soh_rmse_pts}</td>
                          <td className="py-2 pr-2">{v4.soh_normalization_comparison.with_temp_norm.cov80_pct}%</td>
                          <td className="py-2 pr-2">{v4.soh_normalization_comparison.with_temp_norm.unsafe_pct}% ({v4.soh_normalization_comparison.with_temp_norm.unsafe_count})</td>
                          <td className="py-2">{v4.soh_normalization_comparison.with_temp_norm.test_required_pct}%</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </details>

            {/* Collapsible Section 3: Progression v1 -> v2 -> v3 & Per-Dataset */}
            <details className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-5 group">
              <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-extrabold text-base text-white">
                <span>Historical Progression (v1 &rarr; v2 &rarr; v3) &amp; Per-Regime Breakdown</span>
                <ChevronDown className="w-4 h-4 text-[#F28C1E] group-open:rotate-180 transition-transform" />
              </summary>

              <div className="mt-5 space-y-6 overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-white/10 text-neutral-400 uppercase">
                      <th className="py-2 pr-4">Metric</th>
                      <th className="py-2 pr-4">v1 (4 cells)</th>
                      <th className="py-2 pr-4">v2 (4 cells)</th>
                      <th className="py-2 pr-4">v3 Pooled (18 cells)</th>
                      <th className="py-2">v3 Bootstrap 95% CI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-2 pr-4 font-medium">SoH MAE / RMSE</td>
                      <td className="py-2 pr-4">{v1.metrics.soh_mae_pts} / {v1.metrics.soh_rmse_pts}</td>
                      <td className="py-2 pr-4">{results.metrics.soh_mae_pts} / {results.metrics.soh_rmse_pts}</td>
                      <td className="py-2 pr-4 font-semibold">{v3.pooled.metrics.soh_mae_pts} / {v3.pooled.metrics.soh_rmse_pts}</td>
                      <td className="py-2">[{v3.pooled.bootstrap_95ci.soh_mae_pts[0]}, {v3.pooled.bootstrap_95ci.soh_mae_pts[1]}]</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 font-medium">Unsafe Rate</td>
                      <td className="py-2 pr-4">{v1.decision_agreement.dangerous_error_pct}% ({v1.decision_agreement.dangerous_error_count}/{v1.dataset.total_discharge_cycles} RECYCLE&rarr;reuse)</td>
                      <td className="py-2 pr-4">{results.decision_agreement.unsafe_pct}% ({results.decision_agreement.unsafe_count}/{results.decision_agreement.n})</td>
                      <td className="py-2 pr-4 font-semibold">{v3.pooled.decision_agreement.unsafe_pct}% ({v3.pooled.decision_agreement.unsafe_count}/{v3.pooled.total_cycles.toLocaleString()})</td>
                      <td className="py-2">[{v3.pooled.bootstrap_95ci.unsafe_pct[0]}%, {v3.pooled.bootstrap_95ci.unsafe_pct[1]}%]</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 font-medium">TEST_REQUIRED</td>
                      <td className="py-2 pr-4">{v1.decision_agreement.test_required_pct}%</td>
                      <td className="py-2 pr-4">{results.decision_agreement.test_required_pct}%</td>
                      <td className="py-2 pr-4 font-semibold">{v3.pooled.decision_agreement.test_required_pct}%</td>
                      <td className="py-2">[{v3.pooled.bootstrap_95ci.test_required_pct[0]}%, {v3.pooled.bootstrap_95ci.test_required_pct[1]}%]</td>
                    </tr>
                  </tbody>
                </table>

                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-white/10 text-neutral-400 uppercase">
                      <th className="py-2 pr-3">v3 Regime</th>
                      <th className="py-2 pr-3">Cells / Cycles</th>
                      <th className="py-2 pr-3">MAE / RMSE</th>
                      <th className="py-2 pr-3">Unsafe</th>
                      <th className="py-2">TEST_REQ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {Object.entries(v3.per_dataset || {}).map(([dsId, ds]: [string, any]) => (
                      <tr key={dsId}>
                        <td className="py-2 pr-3 font-semibold">{dsId}</td>
                        <td className="py-2 pr-3">{ds.n_cells} / {ds.total_cycles}</td>
                        <td className="py-2 pr-3">{ds.metrics.soh_mae_pts} / {ds.metrics.soh_rmse_pts}</td>
                        <td className="py-2 pr-3">{ds.decision_agreement.unsafe_pct}% ({ds.decision_agreement.unsafe_count})</td>
                        <td className="py-2">{ds.decision_agreement.test_required_pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            {/* Collapsible Section 4: Trade-Off Curve, Calibration & Confusion Matrix */}
            <details className="bg-[#2B2B2B] rounded-2xl border border-white/10 shadow-card p-5 group">
              <summary className="cursor-pointer list-none flex items-center justify-between font-heading font-extrabold text-base text-white">
                <span>Trade-Off Curve, Calibration Plot &amp; Confusion Matrix (v2 4-Cell Baseline)</span>
                <ChevronDown className="w-4 h-4 text-[#F28C1E] group-open:rotate-180 transition-transform" />
              </summary>

              <div className="mt-5 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-[#1B1B1B] rounded-xl p-4 border border-white/10">
                    <h3 className="text-sm font-bold text-white mb-2">Risk–Deferral Trade-Off Curve</h3>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={results.tradeoff_curve || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                          <XAxis dataKey="c_unsafe" stroke="#a3a3a3" tick={{ fontSize: 11 }} />
                          <YAxis unit="%" stroke="#a3a3a3" tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="unsafe_pct" name="Unsafe (%)" stroke="#ef4444" strokeWidth={2.5} />
                          <Line type="monotone" dataKey="test_required_pct" name="TEST_REQUIRED (%)" stroke="#F28C1E" strokeWidth={2.5} />
                          <Line type="monotone" dataKey="wasteful_pct" name="Wasteful (%)" stroke="#14b8a6" strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-[#1B1B1B] rounded-xl p-4 border border-white/10">
                    <h3 className="text-sm font-bold text-white mb-2">Interval Calibration (Nominal vs Empirical)</h3>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart>
                          <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                          <XAxis type="number" dataKey="nominal_pct" unit="%" domain={[40, 100]} stroke="#a3a3a3" tick={{ fontSize: 11 }} />
                          <YAxis type="number" dataKey="empirical_pct" unit="%" domain={[40, 100]} stroke="#a3a3a3" tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <ReferenceLine segment={[{ x: 45, y: 45 }, { x: 100, y: 100 }]} stroke="#e5e5e5" strokeDasharray="4 4" />
                          <Scatter name="Calibration" data={results.calibration?.curve || []} fill="#F28C1E" />
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <h3 className="text-sm font-bold text-white mb-2">Confusion Matrix (v2, n={results.decision_agreement.n})</h3>
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-white/10 text-neutral-400 uppercase">
                        <th className="py-2 pr-4">True \ Predicted</th>
                        {cmCols.map((c) => (
                          <th key={c} className="py-2 pr-4">{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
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
              </div>
            </details>

            {/* Limitations Box */}
            <div className="bg-[#2B2B2B] border border-amber-500/40 rounded-2xl p-5">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-[#F28C1E] flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-extrabold text-white mb-1">
                    Validation Limitations &amp; Scope
                  </h3>
                  <ul className="text-xs text-neutral-300 space-y-1 list-disc list-inside">
                    <li>
                      <strong>Non-zero unsafe rate:</strong> {v4Ridge.unsafe_pct}% ({v4Ridge.unsafe_count}/{v4Ridge.n.toLocaleString()} cycles) in v4 pooled; zero unsafe errors are not guaranteed without physical testing.
                    </li>
                    <li>
                      <strong>Lab cells, not Indian field packs:</strong> All {v4.dataset.cells} cells are NASA PCoE 18650 LiCoO₂/NCA-class lab cells (LFP validation is pending; 0 LFP cells on disk).
                    </li>
                    <li>
                      <strong>Thresholds &amp; costs pending expert review:</strong> See <Link href="/about" className="text-[#F28C1E] underline">About</Link> and <code>docs/THRESHOLD_REVIEW.md</code>.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
