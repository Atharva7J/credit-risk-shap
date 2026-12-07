import React from 'react';
import { motion } from 'motion/react';
import type { PredictionResponse, ReliabilityLevel } from '../types/prediction';
import {
  ShieldCheck,
  Activity,
  BarChart3,
  Database,
  Compass,
  AlertCircle,
  Info,
  CheckCircle2,
  HelpCircle,
  Layers,
} from 'lucide-react';

interface ReliabilityDashboardProps {
  prediction: PredictionResponse;
}

export const ReliabilityDashboard: React.FC<ReliabilityDashboardProps> = ({ prediction }) => {
  const score = prediction.reliability_score;
  const level = prediction.reliability_level;
  const mode = prediction.reliability_mode;
  const coverage = prediction.score_coverage;

  const getLevelBadge = (lvl: ReliabilityLevel) => {
    switch (lvl) {
      case 'HIGH':
        return 'bg-emerald-950/80 text-emerald-300 border-emerald-700/80 shadow-emerald-900/20';
      case 'MEDIUM':
        return 'bg-amber-950/80 text-amber-300 border-amber-700/80 shadow-amber-900/20';
      case 'LOW':
        return 'bg-rose-950/80 text-rose-300 border-rose-700/80 shadow-rose-900/20';
      case 'INSUFFICIENT_DATA':
      default:
        return 'bg-slate-900 text-slate-400 border-slate-700';
    }
  };

  // Dimensions array for unified rendering
  const dimensions = [
    {
      id: 'pred_stability',
      name: 'Prediction Stability (S_pred)',
      shortName: 'Prediction Stability',
      weight: '25%',
      value: prediction.prediction_stability,
      observed: true,
      icon: <Activity className="w-4 h-4 text-cyan-400" />,
      color: 'from-cyan-500 to-blue-500',
      description: 'Output invariance under ±3% input perturbation with coupled LTI recalculation.',
    },
    {
      id: 'exp_stability',
      name: 'Explanation Stability (S_exp)',
      shortName: 'SHAP Stability',
      weight: '20%',
      value: prediction.explanation_stability,
      observed: prediction.explanation_stability !== null,
      icon: <BarChart3 className="w-4 h-4 text-purple-400" />,
      color: 'from-purple-500 to-indigo-500',
      description: 'Attribution rank correlation (Spearman) and direction alignment (Cosine similarity).',
    },
    {
      id: 'drift',
      name: 'Population Drift (S_drift)',
      shortName: 'Population Drift',
      weight: '20%',
      value: prediction.drift_score !== null ? 1 - prediction.drift_score : null,
      observed: prediction.drift_observed,
      icon: <Compass className="w-4 h-4 text-amber-400" />,
      color: 'from-amber-500 to-orange-500',
      description: 'Distributional consistency vs baseline reference data (PSI / KS / TVD). Requires batch (N ≥ 30).',
    },
    {
      id: 'data_quality',
      name: 'Input Data Quality (S_dq)',
      shortName: 'Data Integrity',
      weight: '15%',
      value: prediction.data_quality_score,
      observed: true,
      icon: <Database className="w-4 h-4 text-emerald-400" />,
      color: 'from-emerald-500 to-teal-500',
      description: 'Pydantic schema bounds, range limits, and logical ratio consistency.',
    },
    {
      id: 'boundary',
      name: 'Boundary Clearance (S_bound)',
      shortName: 'Boundary Margin',
      weight: '20%',
      value: prediction.boundary_reliability,
      observed: true,
      icon: <ShieldCheck className="w-4 h-4 text-blue-400" />,
      color: 'from-blue-500 to-cyan-500',
      description: 'Normalized margin of safety relative to the active decision threshold buffer.',
    },
  ];

  return (
    <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800/90 bg-slate-900/60 backdrop-blur-xl shadow-xl relative overflow-hidden space-y-6">
      {/* Background Subtle Gradient */}
      <div className="absolute top-0 right-1/3 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top Banner: Composite Reliability Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-slate-800/80 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-white tracking-wide">
              Composite Model Reliability Engine
            </h3>
            <span
              className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${getLevelBadge(
                level
              )}`}
            >
              {level} RELIABILITY
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Multi-dimensional governance synthesizing 5 complementary operational axes into a single transparent score
          </p>
        </div>

        {/* Global Score & Assessment Mode Metadata */}
        <div className="flex items-center gap-4 bg-slate-950/80 rounded-xl p-3 border border-slate-800 shadow-inner">
          <div className="text-center sm:text-left">
            <div className="text-[10px] uppercase font-mono text-slate-400">Composite Score R</div>
            <div className="text-2xl font-black font-mono text-indigo-300">
              {score !== null ? (score * 100).toFixed(1) + '%' : 'N/A'}
            </div>
          </div>
          <div className="border-l border-slate-800 pl-4 space-y-0.5">
            <div className="text-[10px] uppercase font-mono text-slate-400">Mode / Coverage</div>
            <div className="text-xs font-mono font-semibold text-slate-200">
              {mode === 'SINGLE_RECORD_PARTIAL' ? 'Single-Record' : 'Batch Full'}
            </div>
            <div className="text-[11px] font-mono text-cyan-400">
              {(coverage * 100).toFixed(0)}% Dimension Coverage
            </div>
          </div>
        </div>
      </div>

      {/* 5 Complementary Dimensions: Coherent Unified System */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400 pb-1">
          <span className="font-semibold uppercase tracking-wider text-slate-300">
            Reliability Dimension Breakdown (Normalized Weights)
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            {dimensions.filter((d) => d.observed).length} / 5 Dimensions Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {dimensions.map((dim) => {
            const isUnobserved = !dim.observed;
            const pct = dim.value !== null && dim.value !== undefined ? dim.value * 100 : null;

            return (
              <div
                key={dim.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between transition-all ${
                  isUnobserved
                    ? 'bg-slate-950/40 border-slate-800/60 opacity-80'
                    : 'bg-slate-950/60 border-slate-800/90 hover:border-slate-700'
                }`}
              >
                <div>
                  {/* Title & Weight */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 truncate">
                      {dim.icon}
                      <span className="truncate">{dim.shortName}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                      {dim.weight}
                    </span>
                  </div>

                  {/* Value */}
                  <div className="my-1.5">
                    {isUnobserved ? (
                      <div className="flex items-center gap-1 text-xs font-mono font-semibold text-amber-400/90">
                        <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
                        <span>UNOBSERVED</span>
                      </div>
                    ) : (
                      <div className="text-xl font-bold font-mono text-white">
                        {pct !== null ? `${pct.toFixed(1)}%` : 'N/A'}
                      </div>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden my-2">
                    {isUnobserved ? (
                      <div className="h-full bg-slate-700 rounded-full w-0" />
                    ) : (
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, pct || 0)}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        className={`h-full rounded-full bg-gradient-to-r ${dim.color}`}
                      />
                    )}
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 leading-normal mt-1">
                  {isUnobserved ? 'Requires batch cohort (N≥30) to evaluate.' : dim.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Partial Mode Transparency Governance Callout */}
      {!prediction.drift_observed && (
        <div className="flex items-start gap-2.5 bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-xs text-slate-300">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-semibold text-slate-200 block">
              Governance Transparency Notice (Single-Record Partial Evaluation):
            </span>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              Single-record inference cannot establish macro population drift (which requires batch distribution statistics). In accordance with policy, drift remains explicitly <strong>UNOBSERVED</strong> with 80% dimension coverage, and automated fast-track routing is gated to mandatory underwriter review.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
