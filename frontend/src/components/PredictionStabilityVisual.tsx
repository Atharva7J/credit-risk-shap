import React from 'react';
import { motion } from 'motion/react';
import { ShieldCheck, Activity, Cpu, AlertTriangle, HelpCircle } from 'lucide-react';
import type { PredictionResponse } from '../types/prediction';

interface PredictionStabilityVisualProps {
  prediction: PredictionResponse;
}

export const PredictionStabilityVisual: React.FC<PredictionStabilityVisualProps> = ({ prediction }) => {
  const pStability = prediction.prediction_stability;
  const eStability = prediction.explanation_stability;

  // Stability band evaluation based on standard thresholds
  const getBand = (score: number) => {
    if (score >= 0.85) return { label: 'High Robustness', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' };
    if (score >= 0.70) return { label: 'Moderate Robustness', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' };
    return { label: 'Fragile / Unstable', color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/30' };
  };

  const pBand = getBand(pStability);
  const eBand = eStability !== null ? getBand(eStability) : null;

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 bg-slate-900/60 backdrop-blur-xl relative overflow-hidden">
      {/* Background Accent */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white tracking-wide">
                Perturbation Stability Analysis
              </h3>
              <p className="text-xs text-slate-400">
                Resistance to controlled ±3% input noise with coupled ratio recomputation
              </p>
            </div>
          </div>
        </div>

        {/* Global Stability Badge */}
        <div className={`self-start sm:self-auto px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${pBand.bg} ${pBand.color} ${pBand.border}`}>
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{pBand.label}</span>
          <span className="font-mono ml-1 font-bold">{(pStability * 100).toFixed(1)}%</span>
        </div>
      </div>

      {/* Dual Dimension Stability Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6">
        {/* Prediction Probability Stability Card */}
        <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>Prediction Stability (S_pred)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Output probability consistency under local perturbations
              </p>
            </div>
            <div className="text-right">
              <span className="font-mono text-xl font-bold text-white">
                {(pStability * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Animated Gauge Bar */}
          <div className="mt-4">
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, pStability * 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className={`h-full rounded-full ${
                  pStability >= 0.85
                    ? 'bg-gradient-to-r from-cyan-500 to-emerald-400'
                    : pStability >= 0.70
                    ? 'bg-gradient-to-r from-amber-500 to-amber-300'
                    : 'bg-gradient-to-r from-rose-500 to-rose-400'
                }`}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 mt-1.5">
              <span>0% (Fragile)</span>
              <span>70% (Baseline)</span>
              <span>100% (Invariant)</span>
            </div>
          </div>
        </div>

        {/* Explanation Stability Card */}
        <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Cpu className="w-3.5 h-3.5 text-purple-400" />
                <span>Explanation Stability (S_exp)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                SHAP attribution alignment (cosine + Spearman rank correlation)
              </p>
            </div>
            <div className="text-right">
              {eStability !== null ? (
                <span className="font-mono text-xl font-bold text-white">
                  {(eStability * 100).toFixed(1)}%
                </span>
              ) : (
                <span className="text-xs font-mono text-slate-500 italic">Not evaluated</span>
              )}
            </div>
          </div>

          {/* Animated Gauge Bar */}
          <div className="mt-4">
            {eStability !== null ? (
              <>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, eStability * 100)}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-400"
                  />
                </div>
                <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 mt-1.5">
                  <span>Cosine: 60% w</span>
                  <span>Spearman: 40% w</span>
                  <span>{eBand?.label}</span>
                </div>
              </>
            ) : (
              <div className="h-8 flex items-center justify-center bg-slate-900/50 rounded border border-dashed border-slate-800 text-[11px] text-slate-500">
                Explanation stability uncalculated for single record
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stability Context & Diagnostics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
        <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
            Input Noise Standard
          </div>
          <div className="mt-1 font-mono text-sm text-slate-200">
            ±3.0% Continuous
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Coupled LTI ratio recalculated
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
            Threshold Margin
          </div>
          <div className="mt-1 font-mono text-sm text-slate-200">
            Δ = {(prediction.distance_from_threshold * 100).toFixed(2)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {prediction.distance_from_threshold < 0.05 ? (
              <span className="text-amber-400 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> Within ±5% buffer
              </span>
            ) : (
              <span className="text-emerald-400">Safe margin from threshold</span>
            )}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
            Evaluation Verdict
          </div>
          <div className="mt-1 font-mono text-sm text-slate-200">
            {pStability >= 0.85 ? 'Deterministic' : 'Boundary Sensitive'}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {pStability >= 0.85 ? 'Prediction invariant to minor noise' : 'Sensitivity detected near cutoff'}
          </div>
        </div>
      </div>

      {/* Technical Methodology Callout */}
      <div className="mt-4 p-3 rounded-xl bg-slate-950/30 border border-slate-800/60 flex items-start gap-2.5">
        <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-400 leading-relaxed">
          <strong className="text-slate-300">Empirical Stability Protocol:</strong> Rather than relying solely on point probabilities, our perturbation engine applies micro-perturbations to continuous features to confirm that the model’s prediction does not arbitrarily flip or deviate wildly under minor measurement tolerances.
        </p>
      </div>
    </div>
  );
};
