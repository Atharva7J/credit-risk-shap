import React from 'react';
import { motion } from 'motion/react';
import { Target, AlertTriangle, ShieldCheck } from 'lucide-react';
import type { PredictionResponse } from '../types/prediction';

interface DecisionBoundaryVisualProps {
  prediction: PredictionResponse;
}

export const DecisionBoundaryVisual: React.FC<DecisionBoundaryVisualProps> = ({ prediction }) => {
  const prob = prediction.risk_probability;
  const thresh = prediction.active_threshold;
  const dist = prediction.distance_from_threshold;
  const boundaryRel = prediction.boundary_reliability;

  // Buffer range: +/- 0.05 around threshold
  const bufferMargin = 0.05;
  const bufferLeft = Math.max(0, thresh - bufferMargin);
  const bufferRight = Math.min(1, thresh + bufferMargin);
  const isNearBoundary = dist < bufferMargin;

  // Percentage calculations for SVG/CSS positioning
  const probPct = Math.min(100, Math.max(0, prob * 100));
  const threshPct = Math.min(100, Math.max(0, thresh * 100));
  const bufferLeftPct = bufferLeft * 100;
  const bufferWidthPct = (bufferRight - bufferLeft) * 100;

  return (
    <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800/90 bg-slate-900/60 backdrop-blur-xl shadow-xl relative overflow-hidden space-y-6">
      {/* Background Accent */}
      <div className="absolute top-0 left-1/3 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800/80 gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Target className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-white tracking-wide">
              Decision Boundary Continuum
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            Probability position relative to the calibrated optimal decision threshold (τ)
          </p>
        </div>

        {/* Boundary Buffer Status */}
        <div
          className={`self-start sm:self-auto px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${
            isNearBoundary
              ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 animate-pulse'
              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
          }`}
        >
          {isNearBoundary ? (
            <>
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Boundary Critical (Δ &lt; 0.05)</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sufficient Threshold Clearance</span>
            </>
          )}
        </div>
      </div>

      {/* Continuum Track Visualization */}
      <div className="my-6 px-2">
        <div className="relative h-12 w-full flex items-center">
          {/* Main Axis Track */}
          <div className="absolute w-full h-3 rounded-full bg-slate-800 overflow-hidden">
            {/* Safe / Low Risk Gradient Left */}
            <div
              className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-emerald-600/30 to-emerald-500/20"
              style={{ width: `${threshPct}%` }}
            />
            {/* High Risk Gradient Right */}
            <div
              className="absolute right-0 top-0 bottom-0 bg-gradient-to-l from-rose-600/30 to-rose-500/20"
              style={{ width: `${100 - threshPct}%` }}
            />
          </div>

          {/* Ambiguity / Buffer Zone (± 0.05) */}
          <div
            className="absolute h-7 rounded-md bg-amber-500/20 border-x border-amber-500/40 pointer-events-none"
            style={{
              left: `${bufferLeftPct}%`,
              width: `${bufferWidthPct}%`,
            }}
          >
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-[9px] font-mono text-amber-300/80 font-bold uppercase tracking-wider hidden sm:inline">
                ±0.05 Buffer
              </span>
            </div>
          </div>

          {/* Active Threshold Line (τ) */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-amber-400 z-10 shadow-[0_0_10px_rgba(251,191,36,0.6)]"
            style={{ left: `${threshPct}%` }}
          >
            <div className="absolute -top-7 -translate-x-1/2 bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold px-2 py-0.5 rounded shadow-lg whitespace-nowrap">
              τ = {thresh.toFixed(4)}
            </div>
          </div>

          {/* Animated Applicant Probability Marker */}
          <motion.div
            initial={{ left: '0%' }}
            animate={{ left: `${probPct}%` }}
            transition={{ duration: 1.0, type: 'spring', stiffness: 60, damping: 15 }}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20"
          >
            <div className="relative group cursor-pointer">
              {/* Outer ring */}
              <div
                className={`w-6 h-6 rounded-full border-2 ${
                  prob >= thresh
                    ? 'border-rose-400 bg-rose-500/30 shadow-[0_0_12px_rgba(244,63,94,0.7)]'
                    : 'border-emerald-400 bg-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.7)]'
                } flex items-center justify-center`}
              >
                <div
                  className={`w-2.5 h-2.5 rounded-full ${
                    prob >= thresh ? 'bg-rose-400' : 'bg-emerald-400'
                  }`}
                />
              </div>

              {/* Floating Value Indicator */}
              <div
                className={`absolute -bottom-7 -translate-x-1/2 left-1/2 text-[10px] font-mono font-bold px-2 py-0.5 rounded whitespace-nowrap border ${
                  prob >= thresh
                    ? 'bg-rose-950/90 text-rose-300 border-rose-500/40'
                    : 'bg-emerald-950/90 text-emerald-300 border-emerald-500/40'
                }`}
              >
                P = {(prob * 100).toFixed(2)}%
              </div>
            </div>
          </motion.div>
        </div>

        {/* Axis Ticks & Labels */}
        <div className="flex justify-between items-center text-[11px] font-mono text-slate-500 mt-7 pt-1">
          <span>0.0 (Min Risk)</span>
          <div className="flex items-center gap-2">
            <span className="text-emerald-400 font-semibold">&larr; Low Risk Zone</span>
            <span className="text-slate-600">|</span>
            <span className="text-rose-400 font-semibold">High Risk Zone &rarr;</span>
          </div>
          <span>1.0 (Max Risk)</span>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800/80">
        <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800">
          <div className="text-[10px] uppercase font-semibold text-slate-500">
            Active Threshold (τ)
          </div>
          <div className="font-mono text-base font-bold text-amber-400 mt-1">
            {thresh.toFixed(4)}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Val F1-Optimized</div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800">
          <div className="text-[10px] uppercase font-semibold text-slate-500">
            Risk Probability (P)
          </div>
          <div
            className={`font-mono text-base font-bold mt-1 ${
              prob >= thresh ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {(prob * 100).toFixed(2)}%
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Calibrated Platt Scale</div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800">
          <div className="text-[10px] uppercase font-semibold text-slate-500">
            Distance (|P - τ|)
          </div>
          <div className="font-mono text-base font-bold text-slate-200 mt-1">
            {(dist * 100).toFixed(2)}%
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            {isNearBoundary ? 'Within critical ±5%' : 'Clear separation'}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800">
          <div className="text-[10px] uppercase font-semibold text-slate-500">
            Boundary Reliability
          </div>
          <div className="font-mono text-base font-bold text-cyan-400 mt-1">
            {(boundaryRel * 100).toFixed(1)}%
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Confidence margin</div>
        </div>
      </div>
    </div>
  );
};
