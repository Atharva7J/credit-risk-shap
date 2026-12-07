import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ShieldCheck,
  Activity,
  Sparkles,
  Compass,
  FileCheck,
  Target,
  Info,
} from 'lucide-react';

interface DimensionDesignConcept {
  id: string;
  name: string;
  weight: number; // percentage
  category: string;
  rationale: string;
  icon: React.ReactNode;
  color: string;
}

const DIMENSIONS: DimensionDesignConcept[] = [
  {
    id: 'pred_stability',
    name: 'Prediction Stability',
    weight: 25,
    category: 'Local Robustness',
    rationale: 'Penalizes sensitivity where small input noise (±3%) causes high variance in default probability.',
    icon: <Activity className="w-4 h-4 text-cyan-400" />,
    color: 'from-cyan-500 to-blue-500',
  },
  {
    id: 'exp_stability',
    name: 'Explanation Stability',
    weight: 20,
    category: 'Feature Attribution Invariance',
    rationale: 'Ensures the top SHAP risk drivers remain rank-consistent under local data perturbation.',
    icon: <Sparkles className="w-4 h-4 text-purple-400" />,
    color: 'from-purple-500 to-indigo-500',
  },
  {
    id: 'drift',
    name: 'Population Drift Monitor',
    weight: 20,
    category: 'Distribution Shift',
    rationale: 'Evaluates macro distribution consistency against training baseline via Kolmogorov-Smirnov test.',
    icon: <Compass className="w-4 h-4 text-amber-400" />,
    color: 'from-amber-500 to-orange-500',
  },
  {
    id: 'boundary',
    name: 'Decision Boundary Margin',
    weight: 20,
    category: 'Threshold Clearance',
    rationale: 'Rewards predictions that maintain high distance from the critical ambiguity boundary (τ = 0.3508).',
    icon: <Target className="w-4 h-4 text-emerald-400" />,
    color: 'from-emerald-500 to-teal-500',
  },
  {
    id: 'data_quality',
    name: 'Input Data Integrity',
    weight: 15,
    category: 'Data Governance',
    rationale: 'Verifies feature completeness, schema bounds, and domain constraints prior to scoring.',
    icon: <FileCheck className="w-4 h-4 text-rose-400" />,
    color: 'from-rose-500 to-pink-500',
  },
];

export const ReliabilityConceptSection: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="py-10 max-w-5xl mx-auto px-4">
      {/* Educational Notice Header */}
      <div className="text-center max-w-2xl mx-auto mb-8">
        <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-400 bg-indigo-950/60 border border-indigo-800/40 px-3 py-1 rounded-full">
          Governance Design Concept
        </span>
        <h2 className="text-xl sm:text-2xl font-bold text-white mt-3 tracking-tight">
          Composite Reliability Architecture
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
          The research framework synthesizes 5 complementary reliability dimensions into a single
          normalized trust index before routing decisions.
        </p>
        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] font-mono">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>Note: Percentages below reflect baseline engineering design weights (100% total), not live applicant scores.</span>
        </div>
      </div>

      {/* 5-Dimension Weight Visualizations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DIMENSIONS.map((dim) => (
          <motion.div
            key={dim.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 15 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="p-4 sm:p-5 rounded-2xl bg-slate-900/60 border border-slate-800/90 hover:border-slate-700/80 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-slate-950 border border-slate-800">
                    {dim.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">{dim.name}</h3>
                    <span className="text-[10px] text-slate-400">{dim.category}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-mono font-bold text-white">{dim.weight}%</span>
                  <span className="block text-[9px] uppercase tracking-wider text-slate-400">Design Weight</span>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed mt-2 mb-4">
                {dim.rationale}
              </p>
            </div>

            {/* Animated Weight Progress Bar */}
            <div className="space-y-1">
              <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800/60">
                <motion.div
                  initial={prefersReducedMotion ? { width: `${dim.weight}%` } : { width: '0%' }}
                  whileInView={{ width: `${dim.weight}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, ease: 'easeOut', delay: prefersReducedMotion ? 0 : 0.1 }}
                  className={`h-full bg-gradient-to-r ${dim.color} rounded-full`}
                />
              </div>
            </div>
          </motion.div>
        ))}

        {/* Total Summary Block */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 15 }}
          whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-950/40 via-slate-900/60 to-slate-950 border border-indigo-800/30 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-white">Full Dimensional Synthesis</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mt-2">
              In single-record assessment, macro drift is unobserved and automatically handled via partial
              coverage mode (80% coverage) with conservative human-review gating.
            </p>
          </div>
          <div className="pt-4 border-t border-indigo-900/40 mt-4 flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400">Combined Heuristic Mass</span>
            <span className="text-indigo-300 font-bold">100.0% Allocation</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
