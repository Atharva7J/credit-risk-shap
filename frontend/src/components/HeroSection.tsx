import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ShieldCheck, Cpu, Target, ArrowDown, GitBranch, Sparkles } from 'lucide-react';

interface HeroSectionProps {
  modelVersion: string;
  activeThreshold: number;
  onStartAssessment: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  modelVersion,
  activeThreshold,
  onStartAssessment,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="relative pt-6 pb-12 sm:pb-16 text-center max-w-4xl mx-auto px-4 overflow-hidden">
      {/* Background Subtle Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Pill Badge */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/70 border border-cyan-800/60 text-cyan-300 text-xs font-mono mb-4 shadow-sm"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
        <span>RELIABILITY-AWARE ADAPTIVE ROUTING &bull; PROTOTYPE v{modelVersion}</span>
      </motion.div>

      {/* Primary Mission Title */}
      <motion.h1
        initial={prefersReducedMotion ? false : { opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
        className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight"
      >
        Explainable Credit Risk with{' '}
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400">
          Multi-Dimensional Reliability
        </span>
      </motion.h1>

      {/* Concise One-Line Research Descriptor */}
      <motion.p
        initial={prefersReducedMotion ? false : { opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
        className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed"
      >
        An adaptive decision-routing system that evaluates prediction stability, SHAP attribution alignment,
        and threshold margin before approving automated credit risk classification.
      </motion.p>

      {/* Key Architectural Anchors */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
        className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs font-mono text-slate-400"
      >
        <div className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-cyan-400" />
          <span>Calibrated Platt XGBoost</span>
        </div>
        <div className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5 text-amber-400" />
          <span>Optimal τ = {activeThreshold.toFixed(4)}</span>
        </div>
        <div className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span>Tree SHAP (Margin Space)</span>
        </div>
        <div className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center gap-1.5">
          <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
          <span>7-Gate Safety Routing</span>
        </div>
      </motion.div>

      {/* Downward Jump CTA */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="mt-8"
      >
        <button
          type="button"
          onClick={onStartAssessment}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-medium border border-slate-800 hover:border-slate-700 transition-all cursor-pointer shadow-md group"
        >
          <span>Begin Guided Assessment</span>
          <ArrowDown className="w-3.5 h-3.5 text-cyan-400 group-hover:translate-y-0.5 transition-transform" />
        </button>
      </motion.div>
    </section>
  );
};
