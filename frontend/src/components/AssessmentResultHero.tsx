import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PredictionResponse } from '../types/prediction';
import {
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Compass,
  ArrowRightCircle,
  UserCheck,
  FileWarning,
  AlertOctagon,
  ShieldCheck,
  Target,
  Sparkles,
  Layers,
} from 'lucide-react';

interface AssessmentResultHeroProps {
  prediction: PredictionResponse;
}

export const AssessmentResultHero: React.FC<AssessmentResultHeroProps> = ({ prediction }) => {
  const prefersReducedMotion = useReducedMotion();
  const prob = prediction.risk_probability;
  const thresh = prediction.active_threshold;
  const probPct = prob * 100;
  const isHighRisk = prediction.risk_classification === 'HIGH_RISK';
  const isWithinBuffer = prediction.distance_from_threshold < 0.05;

  // Resolve Route Visuals & Human-Readable Labels
  const getRouteConfig = () => {
    switch (prediction.route) {
      case 'AUTOMATED_LOW_RISK':
        return {
          title: 'Automated Low-Risk Stream',
          badgeText: 'AUTOMATED APPROVAL STREAM',
          badgeClass: 'bg-emerald-950/90 text-emerald-300 border-emerald-700/80 shadow-emerald-500/10',
          accentBorder: 'border-emerald-500/50',
          accentBg: 'bg-emerald-500/5',
          icon: <CheckCircle2 className="w-6 h-6 text-emerald-400" />,
          summary: 'Fast-track automation approved: Calibrated default probability is below the threshold and all mandatory reliability safety gates passed.',
        };
      case 'AUTOMATED_HIGH_RISK':
        return {
          title: 'Automated High-Risk Stream',
          badgeText: 'AUTOMATED ADVERSE ACTION STREAM',
          badgeClass: 'bg-rose-950/90 text-rose-300 border-rose-700/80 shadow-rose-500/10',
          accentBorder: 'border-rose-500/50',
          accentBg: 'bg-rose-500/5',
          icon: <ShieldAlert className="w-6 h-6 text-rose-400" />,
          summary: 'Automated high-risk route: High default probability with stable model attribution and verified data.',
        };
      case 'HUMAN_REVIEW':
        return {
          title: 'Mandatory Human Underwriter Review',
          badgeText: 'ESCALATED TO HUMAN REVIEW',
          badgeClass: 'bg-blue-950/90 text-blue-300 border-blue-700/80 shadow-blue-500/10',
          accentBorder: 'border-blue-500/50',
          accentBg: 'bg-blue-500/5',
          icon: <UserCheck className="w-6 h-6 text-blue-400" />,
          summary: 'Safety override active: Case requires human manual underwriter review before credit decisioning.',
        };
      case 'DATA_VERIFICATION':
        return {
          title: 'Secondary Data Verification Required',
          badgeText: 'DATA VERIFICATION REQUIRED',
          badgeClass: 'bg-amber-950/90 text-amber-300 border-amber-700/80 shadow-amber-500/10',
          accentBorder: 'border-amber-500/50',
          accentBg: 'bg-amber-500/5',
          icon: <AlertOctagon className="w-6 h-6 text-amber-400" />,
          summary: 'Data quality deficit or anomaly detected. Supporting documentation verification required.',
        };
      case 'INSUFFICIENT_DATA':
      default:
        return {
          title: 'Insufficient Data — Processing Halted',
          badgeText: 'INSUFFICIENT DATA',
          badgeClass: 'bg-slate-900 text-slate-300 border-slate-700',
          accentBorder: 'border-slate-700',
          accentBg: 'bg-slate-900/50',
          icon: <FileWarning className="w-6 h-6 text-slate-400" />,
          summary: 'Critical applicant data is missing or invalid. Automated decision routing cannot proceed safely.',
        };
    }
  };

  const routeConfig = getRouteConfig();

  // SVG Radial Gauge Calculations
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, probPct)) / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* PRIMARY FIRST-PAINT GRID: 4 KEY DECISION PILLARS */}
      {/* Sequential reveal animation: prob (0s) → class (0.08s) → reliability (0.16s) → route (0.24s) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* PILLAR 1: CALIBRATED RISK PROBABILITY & CLASSIFICATION (5 cols) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : 0.0 }}
          className="md:col-span-5 glass-card rounded-2xl p-6 border border-slate-800/90 bg-slate-900/70 shadow-2xl relative overflow-hidden flex flex-col justify-between"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              1. Calibrated Default Risk
            </span>
            <motion.span
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: prefersReducedMotion ? 0 : 0.08 }}
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                isHighRisk
                  ? 'bg-rose-950/80 text-rose-300 border-rose-800/80'
                  : 'bg-emerald-950/80 text-emerald-300 border-emerald-800/80'
              }`}
            >
              {prediction.risk_classification.replace('_', ' ')}
            </motion.span>
          </div>

          <div className="flex items-center justify-around py-4">
            {/* Radial Gauge */}
            <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r={radius} className="stroke-slate-800" strokeWidth="12" fill="none" />
                <motion.circle
                  cx="80"
                  cy="80"
                  r={radius}
                  className={isHighRisk ? 'stroke-rose-500' : 'stroke-emerald-400'}
                  strokeWidth="12"
                  strokeDasharray={circumference}
                  initial={prefersReducedMotion ? { strokeDashoffset } : { strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <motion.span
                  initial={prefersReducedMotion ? false : { scale: 0.85 }}
                  animate={{ scale: 1 }}
                  className="text-3xl font-black font-mono tracking-tight text-white"
                >
                  {probPct.toFixed(1)}%
                </motion.span>
                <span className="text-[10px] font-mono text-slate-400">P(Default)</span>
              </div>
            </div>

            {/* Threshold & Margin Preview */}
            <div className="space-y-2 text-xs font-mono">
              <div>
                <span className="text-slate-500 block text-[10px]">Optimal Threshold (τ)</span>
                <span className="text-amber-400 font-bold text-sm">
                  {(thresh * 100).toFixed(1)}% ({thresh.toFixed(4)})
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Threshold Margin (|P - τ|)</span>
                <span className="text-slate-200 font-bold text-sm">
                  {(prediction.distance_from_threshold * 100).toFixed(1)}%
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-sans">
                {isWithinBuffer ? (
                  <span className="text-amber-400 flex items-center gap-1 font-medium">
                    <AlertTriangle className="w-3 h-3" /> Within ±0.05 buffer
                  </span>
                ) : (
                  <span className="text-emerald-400 font-medium">Clear threshold separation</span>
                )}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Model: Calibrated XGBoost</span>
            <span className="font-mono text-cyan-400">{prediction.model_version}</span>
          </div>
        </motion.div>

        {/* PILLAR 2: OPERATIONAL DECISION ROUTE & COMPOSITE RELIABILITY (7 cols) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : 0.24 }}
          className={`md:col-span-7 glass-card rounded-2xl p-6 border shadow-2xl relative overflow-hidden flex flex-col justify-between transition-all ${routeConfig.accentBorder} ${routeConfig.accentBg}`}
        >
          <div>
            {/* Header Stream Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800/80 gap-2">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 shadow-inner">
                  {routeConfig.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      2. Operational Decision Route
                    </span>
                    <span
                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border shadow-sm ${routeConfig.badgeClass}`}
                    >
                      {routeConfig.badgeText}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-0.5">{routeConfig.title}</h3>
                </div>
              </div>

              {/* Automation Eligibility Status */}
              <div className="self-start sm:self-auto flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-xs font-mono">
                <span className="text-slate-400 text-[11px]">Automation:</span>
                <span
                  className={`font-bold text-[11px] ${
                    prediction.automation_eligible ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                >
                  {prediction.automation_eligible ? 'ELIGIBLE' : 'BLOCKED (Safety Overrides)'}
                </span>
              </div>
            </div>

            {/* Human-Readable Rationale Box */}
            <div className="my-4 p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2">
                <ArrowRightCircle className="w-4 h-4 text-cyan-400 shrink-0" />
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Primary Routing Rationale
                </h4>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans pl-6">
                {prediction.primary_reason}
              </p>
            </div>
          </div>

          {/* Triggered Gates Pills */}
          <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 text-[11px] font-mono">Triggered Safety Gates:</span>
            {prediction.triggered_gates && prediction.triggered_gates.length > 0 ? (
              prediction.triggered_gates.map((gate) => (
                <span
                  key={gate}
                  className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-950/60 text-amber-300 border border-amber-800/60"
                >
                  {gate}
                </span>
              ))
            ) : (
              <span className="text-[11px] font-mono text-emerald-400">None (All safety gates passed)</span>
            )}
          </div>
        </motion.div>
      </div>

      {/* SECONDARY ASSESSMENT METRICS ROW (Animate in after primary reveal) */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : 0.32 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {/* Metric 1: Composite Reliability */}
        <div className="glass-card rounded-xl p-4 border border-slate-800/80 bg-slate-900/60">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              Composite Reliability (R)
            </span>
            <span
              className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                prediction.reliability_level === 'HIGH'
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  : 'bg-amber-950 text-amber-300 border border-amber-800'
              }`}
            >
              {prediction.reliability_level}
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-white mt-1">
            {prediction.reliability_score !== null ? (prediction.reliability_score * 100).toFixed(1) + '%' : 'Unobserved Mode'}
          </div>
          <span className="text-[10px] text-slate-500 font-mono block mt-0.5">
            Coverage: {(prediction.score_coverage * 100).toFixed(0)}% ({prediction.reliability_mode === 'SINGLE_RECORD_PARTIAL' ? '4/5 dims' : '5/5 dims'})
          </span>
        </div>

        {/* Metric 2: Prediction Stability */}
        <div className="glass-card rounded-xl p-4 border border-slate-800/80 bg-slate-900/60">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="font-medium flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              Prediction Stability (S_pred)
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-white mt-1">
            {(prediction.prediction_stability * 100).toFixed(1)}%
          </div>
          <span className="text-[10px] text-slate-500 font-mono block mt-0.5">
            ±3% Input Noise Invariance
          </span>
        </div>

        {/* Metric 3: Boundary Reliability */}
        <div className="glass-card rounded-xl p-4 border border-slate-800/80 bg-slate-900/60">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="font-medium flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-emerald-400" />
              Boundary Reliability
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-white mt-1">
            {(prediction.boundary_reliability * 100).toFixed(1)}%
          </div>
          <span className="text-[10px] text-slate-500 font-mono block mt-0.5">
            Margin: {(prediction.distance_from_threshold * 100).toFixed(1)}% from τ
          </span>
        </div>

        {/* Metric 4: Macro Drift Status (Strictly renders "Unobserved", never 0 or invented) */}
        <div className="glass-card rounded-xl p-4 border border-slate-800/80 bg-slate-900/60">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="font-medium flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              Macro Population Drift
            </span>
          </div>
          <div className="text-base font-bold font-mono text-amber-400 mt-1">
            {prediction.drift_observed && prediction.drift_score !== null
              ? `${(prediction.drift_score * 100).toFixed(1)}%`
              : 'Unobserved'}
          </div>
          <span className="text-[10px] text-slate-500 font-mono block mt-0.5">
            {prediction.drift_observed ? prediction.drift_status : 'Single-Record Evaluation'}
          </span>
        </div>
      </motion.div>
    </div>
  );
};
