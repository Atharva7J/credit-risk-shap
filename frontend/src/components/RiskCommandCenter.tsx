import React from 'react';
import { motion } from 'motion/react';
import type { PredictionResponse } from '../types/prediction';
import { AlertTriangle, CheckCircle, Shield, TrendingDown, TrendingUp, Target } from 'lucide-react';

interface RiskCommandCenterProps {
  prediction: PredictionResponse;
}

export const RiskCommandCenter: React.FC<RiskCommandCenterProps> = ({ prediction }) => {
  const prob = prediction.risk_probability;
  const thresh = prediction.active_threshold;
  const probPct = prob * 100;
  const threshPct = thresh * 100;
  const isHighRisk = prediction.risk_classification === 'HIGH_RISK';
  const isWithinBuffer = prediction.distance_from_threshold < 0.05;

  // SVG Radial Gauge Calculations
  const radius = 75;
  const circumference = 2 * Math.PI * radius;
  // Calculate stroke dashoffset clamped
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, probPct)) / 100) * circumference;

  // Threshold angle on circular arc (0% is top at -90deg, 100% is 360deg)
  const threshAngle = (threshPct / 100) * 360 - 90;
  const threshRad = (threshAngle * Math.PI) / 180;
  const tx1 = 100 + (radius - 12) * Math.cos(threshRad);
  const ty1 = 100 + (radius - 12) * Math.sin(threshRad);
  const tx2 = 100 + (radius + 12) * Math.cos(threshRad);
  const ty2 = 100 + (radius + 12) * Math.sin(threshRad);

  return (
    <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800/90 bg-slate-900/60 backdrop-blur-xl shadow-xl relative overflow-hidden">
      {/* Background Radial Glow */}
      <div
        className={`absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none opacity-20 transition-colors ${
          isHighRisk ? 'bg-rose-500' : 'bg-emerald-500'
        }`}
      />

      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
        {/* Left Column: Radial Probability Gauge */}
        <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6 w-full sm:w-auto">
          {/* Radial Circle */}
          <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
              {/* Background Track */}
              <circle
                cx="100"
                cy="100"
                r={radius}
                className="stroke-slate-800"
                strokeWidth="12"
                fill="none"
              />

              {/* Shaded Threshold Boundary Zone Arc */}
              <circle
                cx="100"
                cy="100"
                r={radius}
                className="stroke-amber-500/20"
                strokeWidth="12"
                strokeDasharray={`${(0.10 * circumference)} ${circumference}`}
                strokeDashoffset={-((Math.max(0, thresh - 0.05)) * circumference)}
                fill="none"
              />

              {/* Animated Progress Ring */}
              <motion.circle
                cx="100"
                cy="100"
                r={radius}
                className={`transition-all duration-1000 ease-out ${
                  isHighRisk ? 'stroke-rose-500' : 'stroke-emerald-400'
                }`}
                strokeWidth="12"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1.0, ease: 'easeOut' }}
                strokeLinecap="round"
                fill="none"
              />

              {/* Active Threshold Tick Marker */}
              <line
                x1={tx1}
                y1={ty1}
                x2={tx2}
                y2={ty2}
                stroke="#fbbf24"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>

            {/* Center Content Display */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-mono tracking-wider uppercase text-slate-400">
                Default Prob
              </span>
              <motion.span
                key={probPct}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-white"
              >
                {probPct.toFixed(1)}%
              </motion.span>
              <span
                className={`text-[9px] font-bold px-2 py-0.5 mt-0.5 rounded-full uppercase tracking-wider border ${
                  isHighRisk
                    ? 'bg-rose-950/80 text-rose-300 border-rose-800/80 shadow-sm shadow-rose-900/30'
                    : 'bg-emerald-950/80 text-emerald-300 border-emerald-800/80 shadow-sm shadow-emerald-900/30'
                }`}
              >
                {isHighRisk ? 'High Risk' : 'Low Risk'}
              </span>
            </div>
          </div>

          {/* Probability Details & Classification State */}
          <div className="space-y-2.5 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              {isHighRisk ? (
                <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30 shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0">
                  <TrendingDown className="w-4 h-4" />
                </div>
              )}
              <div>
                <h4 className="text-sm font-semibold text-slate-100">
                  {isHighRisk ? 'Elevated Default Probability' : 'Sub-Threshold Probability'}
                </h4>
                <p className="text-[11px] text-slate-400">
                  Calibrated 5-fold Platt Sigmoid XGBoost
                </p>
              </div>
            </div>

            {/* Threshold Callout Box */}
            <div className="text-xs font-mono text-slate-300 bg-slate-950/80 rounded-xl p-2.5 border border-slate-800 space-y-1">
              <div className="flex justify-between items-center gap-3">
                <span className="text-slate-400 text-[11px]">Optimal Threshold (τ):</span>
                <span className="text-amber-400 font-semibold text-[11px]">
                  {threshPct.toFixed(1)}% ({thresh.toFixed(4)})
                </span>
              </div>
              <div className="flex justify-between items-center gap-3">
                <span className="text-slate-400 text-[11px]">Threshold Margin (|P - τ|):</span>
                <span className="text-slate-200 font-semibold text-[11px]">
                  {(prediction.distance_from_threshold * 100).toFixed(1)}% ({prediction.distance_from_threshold.toFixed(4)})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Boundary Clearance Card */}
        <div className="w-full sm:w-64 bg-slate-950/70 rounded-xl p-3.5 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-cyan-400" />
              Boundary Reliability
            </span>
            <span className="text-xs font-mono font-bold text-slate-100">
              {(prediction.boundary_reliability * 100).toFixed(1)}%
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(6, prediction.boundary_reliability * 100)}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className={`h-full ${
                prediction.boundary_reliability >= 0.70
                  ? 'bg-emerald-400'
                  : prediction.boundary_reliability >= 0.33
                  ? 'bg-amber-400'
                  : 'bg-rose-500'
              }`}
            />
          </div>

          {isWithinBuffer ? (
            <div className="flex items-start gap-2 bg-amber-950/50 border border-amber-800/60 rounded-lg p-2 text-amber-300 text-[11px] leading-snug">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span>
                <strong>Buffer Alert:</strong> Inside ±0.05 boundary zone. Mandatory underwriter review triggered.
              </span>
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Applicant sits safely outside the critical decision boundary zone (|p - τ| ≥ 0.05).
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
