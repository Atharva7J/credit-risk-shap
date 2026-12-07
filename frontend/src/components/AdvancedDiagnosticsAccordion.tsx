import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Layers,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Activity,
  Compass,
  Target,
  FileCode2,
  FileCheck,
  Sparkles,
  Info,
} from 'lucide-react';
import type { PredictionResponse } from '../types/prediction';
import { ReliabilityDashboard } from './ReliabilityDashboard';
import { PredictionStabilityVisual } from './PredictionStabilityVisual';
import { DriftDataQualityCard } from './DriftDataQualityCard';
import { ModelInfoFooter } from './ModelInfoFooter';

interface AdvancedDiagnosticsAccordionProps {
  prediction: PredictionResponse;
}

export const AdvancedDiagnosticsAccordion: React.FC<AdvancedDiagnosticsAccordionProps> = ({
  prediction,
}) => {
  // Collapsed by default as per information architecture specification
  const [isAccordionOpen, setIsAccordionOpen] = useState(false);
  const [activeChipId, setActiveChipId] = useState<string | null>('composite');

  const driftDisplay =
    prediction.drift_observed && prediction.drift_score !== null
      ? `${(prediction.drift_score * 100).toFixed(1)}% (${prediction.drift_status})`
      : 'Unobserved';

  const dimensionChips = [
    {
      id: 'composite',
      title: 'Composite Reliability',
      metric: prediction.reliability_score !== null ? `${(prediction.reliability_score * 100).toFixed(1)}%` : 'Partial',
      sublabel: `Level: ${prediction.reliability_level} (${(prediction.score_coverage * 100).toFixed(0)}% coverage)`,
      icon: <ShieldCheck className="w-4 h-4 text-indigo-400" />,
      color: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-200',
      activeColor: 'ring-2 ring-indigo-500 bg-indigo-950/70 border-indigo-500',
    },
    {
      id: 'stability',
      title: '1. Prediction Stability',
      metric: `${(prediction.prediction_stability * 100).toFixed(1)}%`,
      sublabel: '±3% input noise invariance',
      icon: <Activity className="w-4 h-4 text-cyan-400" />,
      color: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200',
      activeColor: 'ring-2 ring-cyan-500 bg-cyan-950/70 border-cyan-500',
    },
    {
      id: 'explanation_stability',
      title: '2. Explanation Stability',
      metric:
        prediction.explanation_stability !== null && prediction.explanation_stability !== undefined
          ? `${(prediction.explanation_stability * 100).toFixed(1)}%`
          : 'N/A',
      sublabel: 'SHAP rank-order consistency',
      icon: <Sparkles className="w-4 h-4 text-purple-400" />,
      color: 'border-purple-500/40 bg-purple-500/10 text-purple-200',
      activeColor: 'ring-2 ring-purple-500 bg-purple-950/70 border-purple-500',
    },
    {
      id: 'drift',
      title: '3. Population Drift',
      metric: driftDisplay,
      sublabel: prediction.drift_observed ? 'Observed in batch' : 'Single-record unobserved',
      icon: <Compass className="w-4 h-4 text-amber-400" />,
      color: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
      activeColor: 'ring-2 ring-amber-500 bg-amber-950/70 border-amber-500',
    },
    {
      id: 'data_quality',
      title: '4. Data Quality',
      metric: `${(prediction.data_quality_score * 100).toFixed(1)}%`,
      sublabel: 'Schema & bounds integrity',
      icon: <FileCheck className="w-4 h-4 text-teal-400" />,
      color: 'border-teal-500/40 bg-teal-500/10 text-teal-200',
      activeColor: 'ring-2 ring-teal-500 bg-teal-950/70 border-teal-500',
    },
    {
      id: 'boundary',
      title: '5. Boundary Sensitivity',
      metric: `${(prediction.boundary_reliability * 100).toFixed(1)}%`,
      sublabel: `Dist: ${(prediction.distance_from_threshold * 100).toFixed(1)}% from τ`,
      icon: <Target className="w-4 h-4 text-emerald-400" />,
      color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
      activeColor: 'ring-2 ring-emerald-500 bg-emerald-950/70 border-emerald-500',
    },
    {
      id: 'methodology',
      title: 'Governance & Lineage',
      metric: prediction.model_version,
      sublabel: 'Calibrated Platt XGBoost',
      icon: <FileCode2 className="w-4 h-4 text-slate-400" />,
      color: 'border-slate-700 bg-slate-800/40 text-slate-300',
      activeColor: 'ring-2 ring-slate-400 bg-slate-900 border-slate-400',
    },
  ];

  return (
    <div className="glass-card rounded-2xl border border-slate-800/90 bg-slate-900/60 shadow-xl overflow-hidden">
      {/* Accordion Root Header Button (Collapsed by default) */}
      <button
        type="button"
        onClick={() => setIsAccordionOpen(!isAccordionOpen)}
        className="w-full p-5 sm:p-6 flex items-center justify-between text-left hover:bg-slate-800/30 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                Step 4 &bull; Diagnostics
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-slate-400">
                5 Dimension Chips + Governance Lineage
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
              Advanced Reliability & Diagnostics
            </h3>
            <p className="text-xs text-slate-400">
              {isAccordionOpen
                ? 'Click to collapse diagnostic breakdown'
                : 'Click to expand 5-dimension reliability chips, perturbation stability, drift, and model governance'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-cyan-400 font-mono hidden sm:inline">
            {isAccordionOpen ? 'Collapse' : 'Expand Diagnostics'}
          </span>
          <div className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400">
            {isAccordionOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </button>

      {/* Accordion Body */}
      <AnimatePresence>
        {isAccordionOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="border-t border-slate-800/80 p-5 sm:p-6 space-y-6 bg-slate-950/30"
          >
            {/* Context Note */}
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-[11px] leading-relaxed">
                <span className="font-semibold text-cyan-300 block">
                  Complementary Reliability Dimensions:
                </span>
                <p className="text-slate-400">
                  Select any dimension chip below to inspect its detailed mathematical calculations,
                  perturbation noise probes, distribution tests, or model lineage metadata.
                </p>
              </div>
            </div>

            {/* 5 DIMENSION CHIPS HORIZONTAL GRID */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
              {dimensionChips.map((chip) => {
                const isActive = activeChipId === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setActiveChipId(chip.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isActive
                        ? chip.activeColor + ' shadow-lg'
                        : 'bg-slate-950/60 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        {chip.icon}
                        {isActive && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />}
                      </div>
                      <span className="text-[11px] font-semibold text-slate-200 block truncate">
                        {chip.title}
                      </span>
                    </div>
                    <div className="mt-2">
                      <span className="text-sm font-mono font-bold text-white block">
                        {chip.metric}
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono block truncate">
                        {chip.sublabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* EXPANDED TECHNICAL DETAIL VIEW FOR SELECTED CHIP */}
            <div className="pt-2">
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/70 border border-slate-800/90 shadow-inner">
                {activeChipId === 'composite' && (
                  <div className="space-y-4">
                    <ReliabilityDashboard prediction={prediction} />
                  </div>
                )}

                {(activeChipId === 'stability' || activeChipId === 'explanation_stability') && (
                  <div className="space-y-4">
                    <PredictionStabilityVisual prediction={prediction} />
                  </div>
                )}

                {(activeChipId === 'drift' || activeChipId === 'data_quality') && (
                  <div className="space-y-4">
                    <DriftDataQualityCard prediction={prediction} />
                  </div>
                )}

                {activeChipId === 'boundary' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                        <div>
                          <h4 className="text-sm font-semibold text-slate-100">
                            Decision Boundary Clearance Summary
                          </h4>
                          <p className="text-xs text-slate-400">
                            Evaluates probability separation from the active classification threshold
                          </p>
                        </div>
                        <span
                          className={`self-start sm:self-auto text-xs font-mono px-2.5 py-1 rounded-full border ${
                            prediction.distance_from_threshold < 0.05
                              ? 'bg-amber-950/80 text-amber-300 border-amber-800'
                              : 'bg-emerald-950/80 text-emerald-300 border-emerald-800'
                          }`}
                        >
                          {prediction.distance_from_threshold < 0.05
                            ? 'Critical Proximity (Δ < 0.05)'
                            : 'Sufficient Clearance'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono pt-1">
                        <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
                          <span className="text-[10px] text-slate-500 block">Boundary Reliability</span>
                          <span className="text-emerald-400 font-bold text-sm">
                            {(prediction.boundary_reliability * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
                          <span className="text-[10px] text-slate-500 block">Active Threshold (τ)</span>
                          <span className="text-amber-400 font-bold text-sm">
                            {prediction.active_threshold.toFixed(6)}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
                          <span className="text-[10px] text-slate-500 block">Distance (|P - τ|)</span>
                          <span className="text-white font-bold text-sm">
                            {(prediction.distance_from_threshold * 100).toFixed(2)}%
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
                          <span className="text-[10px] text-slate-500 block">Ambiguity Margin</span>
                          <span className="text-slate-300 font-bold text-sm">±0.05 Buffer</span>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-400 font-sans leading-relaxed pt-1">
                        Notice: The full interactive continuum graphic (with approval/default zones and buffer bands) is maintained as a single source of truth inside the <strong className="text-purple-300 font-medium">Why This Decision?</strong> section above.
                      </p>
                    </div>
                  </div>
                )}

                {activeChipId === 'methodology' && (
                  <div className="space-y-4">
                    <ModelInfoFooter prediction={prediction} />
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
