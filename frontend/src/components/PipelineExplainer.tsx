import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  FileText,
  Cpu,
  Sparkles,
  RefreshCw,
  Activity,
  Compass,
  FileCheck,
  Target,
  ShieldCheck,
  GitBranch,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

interface NarrativeBeat {
  id: string;
  stepNumber: string;
  title: string;
  badge: string;
  summary: string;
  stages: {
    name: string;
    code: string;
    icon: React.ReactNode;
  }[];
  accent: string;
}

const NARRATIVE_BEATS: NarrativeBeat[] = [
  {
    id: 'beat_1',
    stepNumber: '01',
    title: 'Input Telemetry & Calibrated Scoring',
    badge: 'Inference',
    summary: 'Strict schema validation of 12 applicant inputs followed by Platt-calibrated XGBoost inference against threshold τ = 0.3508.',
    stages: [
      { name: 'Input Intake', code: 'Pydantic/Zod Schema', icon: <FileText className="w-3.5 h-3.5 text-cyan-400" /> },
      { name: 'Calibrated Inference', code: 'Platt Sigmoid XGBoost', icon: <Cpu className="w-3.5 h-3.5 text-blue-400" /> },
    ],
    accent: 'border-cyan-500/30 hover:border-cyan-500/60',
  },
  {
    id: 'beat_2',
    stepNumber: '02',
    title: 'Attribution & Local Robustness',
    badge: 'Explainability & Stability',
    summary: 'Decomposes model log-odds via Tree SHAP, then subjects continuous inputs to ±3% Gaussian perturbation to test attribution stability.',
    stages: [
      { name: 'Tree SHAP', code: 'Margin-Space Explainer', icon: <Sparkles className="w-3.5 h-3.5 text-purple-400" /> },
      { name: 'Perturbation', code: '±3% Noise Simulator', icon: <RefreshCw className="w-3.5 h-3.5 text-indigo-400" /> },
      { name: 'Stability Scoring', code: 'Pred + Exp Invariance', icon: <Activity className="w-3.5 h-3.5 text-teal-400" /> },
    ],
    accent: 'border-purple-500/30 hover:border-purple-500/60',
  },
  {
    id: 'beat_3',
    stepNumber: '03',
    title: 'Context, Drift & Boundary Proximity',
    badge: 'Governance Checks',
    summary: 'Evaluates macro distribution shift via KS testing, checks domain data bounds, and measures margin clearance from the ambiguity buffer.',
    stages: [
      { name: 'Macro Drift', code: 'KS Distribution Shift', icon: <Compass className="w-3.5 h-3.5 text-amber-400" /> },
      { name: 'Data Integrity', code: 'Domain Bounds Gate', icon: <FileCheck className="w-3.5 h-3.5 text-rose-400" /> },
      { name: 'Boundary Clearance', code: '|P - τ| Ambiguity Margin', icon: <Target className="w-3.5 h-3.5 text-emerald-400" /> },
    ],
    accent: 'border-amber-500/30 hover:border-amber-500/60',
  },
  {
    id: 'beat_4',
    stepNumber: '04',
    title: 'Composite Reliability & Safety Routing',
    badge: 'Operational Decision',
    summary: 'Synthesizes 5 complementary dimensions into a composite trust index, then evaluates 7 strict precedence gates before routing.',
    stages: [
      { name: 'Reliability Synthesis', code: '5-Dimension Engine', icon: <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" /> },
      { name: '7-Gate Safety Router', code: 'Policy Override Matrix', icon: <GitBranch className="w-3.5 h-3.5 text-rose-400" /> },
      { name: 'Operational Route', code: 'Automated vs Human Queue', icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> },
    ],
    accent: 'border-emerald-500/30 hover:border-emerald-500/60',
  },
];

export const PipelineExplainer: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const [activeMobileBeat, setActiveMobileBeat] = useState(0);

  return (
    <section className="py-6 max-w-5xl mx-auto px-4">
      {/* Header */}
      <div className="text-center max-w-xl mx-auto mb-6">
        <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-3 py-1 rounded-full">
          Research Architecture
        </span>
        <h2 className="text-lg sm:text-xl font-bold text-white mt-2 tracking-tight">
          How Credit Ledger Evaluates Risk
        </h2>
        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
          Four consolidated narrative beats transforming raw inputs into a reliability-verified operational decision.
        </p>
      </div>

      {/* MOBILE COMPACT STEPPER (Hidden on sm screens and above) */}
      <div className="sm:hidden space-y-3">
        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
          {NARRATIVE_BEATS.map((beat, idx) => (
            <button
              key={beat.id}
              type="button"
              onClick={() => setActiveMobileBeat(idx)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                activeMobileBeat === idx
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Beat {beat.stepNumber}
            </button>
          ))}
        </div>

        {/* Selected Beat Card */}
        {(() => {
          const beat = NARRATIVE_BEATS[activeMobileBeat];
          return (
            <div className={`p-4 rounded-xl bg-slate-900/70 border ${beat.accent} shadow-md space-y-3`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-cyan-400 font-bold">
                  BEAT {beat.stepNumber}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                  {beat.badge}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-white">{beat.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{beat.summary}</p>
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-1.5">
                {beat.stages.map((stg) => (
                  <span
                    key={stg.name}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/80 border border-slate-800 text-[10px] text-slate-300 font-mono"
                  >
                    {stg.icon}
                    <span>{stg.name}</span>
                  </span>
                ))}
              </div>
            </div>
          );
        })()}
      </div>

      {/* DESKTOP 4-BEAT CONSOLIDATED GRID (Hidden on mobile) */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {NARRATIVE_BEATS.map((beat, idx) => (
          <motion.div
            key={beat.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : idx * 0.06 }}
            className={`p-4 rounded-xl bg-slate-900/60 border ${beat.accent} hover:bg-slate-900/90 transition-all flex flex-col justify-between shadow-md`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-bold text-cyan-400">
                  BEAT {beat.stepNumber}
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                  {beat.badge}
                </span>
              </div>
              <h3 className="text-xs font-semibold text-slate-100 leading-tight mb-2">
                {beat.title}
              </h3>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                {beat.summary}
              </p>
            </div>

            <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
              {beat.stages.map((stg) => (
                <div key={stg.name} className="flex items-center justify-between text-[10px] font-mono">
                  <span className="flex items-center gap-1.5 text-slate-300 truncate">
                    {stg.icon}
                    <span className="truncate">{stg.name}</span>
                  </span>
                  <span className="text-slate-500 text-[9px] truncate max-w-[90px]">{stg.code}</span>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};
