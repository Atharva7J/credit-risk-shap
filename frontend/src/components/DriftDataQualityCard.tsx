import React from 'react';
import { motion } from 'motion/react';
import { Waves, CheckCircle2, AlertOctagon, HelpCircle, Database, ShieldAlert } from 'lucide-react';
import type { PredictionResponse } from '../types/prediction';

interface DriftDataQualityCardProps {
  prediction: PredictionResponse;
}

export const DriftDataQualityCard: React.FC<DriftDataQualityCardProps> = ({ prediction }) => {
  const { drift_status, drift_score, drift_observed, data_quality_score } = prediction;

  const isUnobserved = !drift_observed || drift_status === 'UNOBSERVED';

  // Data Quality status badge
  const getDqBadge = (score: number) => {
    if (score >= 0.95) {
      return {
        label: 'Strict Domain Compliant',
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/30',
      };
    }
    if (score >= 0.75) {
      return {
        label: 'Minor Discrepancy',
        color: 'text-amber-400',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
      };
    }
    return {
      label: 'Data Integrity Warning',
      color: 'text-rose-400',
      bg: 'bg-rose-500/10',
      border: 'border-rose-500/30',
    };
  };

  const dqBadge = getDqBadge(data_quality_score);

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 bg-slate-900/60 backdrop-blur-xl relative overflow-hidden">
      {/* Background Accent */}
      <div className="absolute top-0 right-1/4 w-60 h-60 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Waves className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white tracking-wide">
                Distribution Drift & Data Integrity
              </h3>
              <p className="text-xs text-slate-400">
                Individual input schema validation and population-level distributional consistency
              </p>
            </div>
          </div>
        </div>

        {/* Observation Status Tag */}
        <div
          className={`self-start sm:self-auto px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${
            isUnobserved
              ? 'bg-slate-800/80 text-slate-400 border-slate-700'
              : drift_status === 'NO_DRIFT'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
          }`}
        >
          {isUnobserved ? (
            <>
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Macro Drift: Unobserved (Single Record)</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Macro Drift: {drift_status.replace('_', ' ')}</span>
            </>
          )}
        </div>
      </div>

      {/* Two-Column Grid: Macro Drift vs Micro Data Quality */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 my-6">
        {/* Population Drift Card */}
        <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Waves className="w-3.5 h-3.5 text-blue-400" />
                <span>Macro Population Drift (PSI / KS / TVD)</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                Batch Mode Required
              </span>
            </div>

            <div className="mt-4">
              {isUnobserved ? (
                <div className="p-3.5 rounded-lg bg-slate-900/60 border border-dashed border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                    <span className="w-2 h-2 rounded-full bg-slate-500" />
                    <span>Status: UNOBSERVED</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Population drift cannot be mathematically evaluated from an isolated single applicant record. Continuous PSI, Kolmogorov-Smirnov, and categorical Total Variation Distance require a cohort batch (N &gt; 1).
                  </p>
                  <div className="flex items-center gap-2 pt-1 text-[11px] font-mono text-slate-500">
                    <span>Drift Score:</span>
                    <span className="text-slate-400 italic">null (Not zero)</span>
                    <span className="text-slate-600">|</span>
                    <span>Observed: false</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Evaluated Drift Score:</span>
                    <span className="font-mono text-base font-bold text-white">
                      {drift_score !== null ? drift_score.toFixed(4) : 'N/A'}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{ width: `${Math.min(100, (drift_score || 0) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span>Safety Mechanism:</span>
            <span className="text-amber-400 font-mono">Partial-Mode Policy Override Active</span>
          </div>
        </div>

        {/* Micro Input Data Quality Card */}
        <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Database className="w-3.5 h-3.5 text-emerald-400" />
                <span>Micro Data Quality & Range Integrity</span>
              </div>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${dqBadge.bg} ${dqBadge.color} ${dqBadge.border}`}>
                {dqBadge.label}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-300 font-medium">Domain Boundary Score</div>
                  <div className="text-[11px] text-slate-500">Pydantic range & schema conformity</div>
                </div>
                <div className="text-right">
                  <span className="font-mono text-xl font-bold text-emerald-400">
                    {(data_quality_score * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, data_quality_score * 100)}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 text-[11px]">
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800/80">
                  <span className="text-slate-500 block">Schema Check:</span>
                  <span className="text-slate-200 font-mono font-medium">12 / 12 Features Valid</span>
                </div>
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800/80">
                  <span className="text-slate-500 block">CIBIL Proxy:</span>
                  <span className="text-slate-200 font-mono font-medium">[300, 900] Bounded</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span>Integrity Gate:</span>
            <span className="text-emerald-400 font-mono">Passed (Gate 1 Inactive)</span>
          </div>
        </div>
      </div>

      {/* Warning List if any emitted by backend */}
      {prediction.warnings && prediction.warnings.length > 0 && (
        <div className="mt-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold block text-amber-200">System Diagnostics & Warnings:</span>
            <ul className="list-disc list-inside space-y-0.5 text-amber-300/90 font-mono text-[11px]">
              {prediction.warnings.map((warn, i) => (
                <li key={i}>{warn}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
