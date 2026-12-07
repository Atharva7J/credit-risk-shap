import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  Scale,
  ChevronDown,
  ChevronUp,
  Target,
  SlidersHorizontal,
} from 'lucide-react';
import type { FactorContribution, PredictionResponse } from '../types/prediction';
import { DecisionBoundaryVisual } from './DecisionBoundaryVisual';

interface DecisionExplanationSectionProps {
  prediction: PredictionResponse;
}

type FilterMode = 'ALL' | 'RISK' | 'PROTECTIVE';

export const DecisionExplanationSection: React.FC<DecisionExplanationSectionProps> = ({
  prediction,
}) => {
  // Collapsed by default as per information architecture spec
  const [isOpen, setIsOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [showAllFactors, setShowAllFactors] = useState(false);

  const topRisk = prediction.top_risk_factors || [];
  const topProtective = prediction.top_protective_factors || [];

  // Filter factors according to active tab
  let factorsToDisplay: FactorContribution[] = [];
  if (filterMode === 'ALL') {
    factorsToDisplay = [...topRisk, ...topProtective];
  } else if (filterMode === 'RISK') {
    factorsToDisplay = [...topRisk];
  } else {
    factorsToDisplay = [...topProtective];
  }

  // Sort by absolute SHAP contribution
  factorsToDisplay.sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value));

  const totalFactorsCount = factorsToDisplay.length;
  const visibleFactors = showAllFactors ? factorsToDisplay : factorsToDisplay.slice(0, 6);

  // Proportional bar scaling
  const allAvailableFactors = [...topRisk, ...topProtective];
  const maxAbsShap = allAvailableFactors.reduce(
    (max, item) => Math.max(max, Math.abs(item.shap_value)),
    0.01
  );

  return (
    <div className="glass-card rounded-2xl border border-slate-800/90 bg-slate-900/60 shadow-xl overflow-hidden">
      {/* Collapsible Accordion Header */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-5 sm:p-6 flex items-center justify-between text-left hover:bg-slate-800/30 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400">
                Step 3 &bull; Explainability
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-slate-400">
                Tree SHAP + Boundary Continuum
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
              Why this decision?
            </h3>
            <p className="text-xs text-slate-400">
              {isOpen
                ? 'Click to collapse local attribution and boundary analysis'
                : 'Click to expand SHAP risk/protective attribution breakdown & boundary continuum'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-purple-400 font-mono hidden sm:inline">
            {isOpen ? 'Collapse' : 'Expand Details'}
          </span>
          <div className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400">
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </button>

      {/* Collapsible Content */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="border-t border-slate-800/80 p-5 sm:p-6 space-y-6 bg-slate-950/30"
          >
            {/* Filter Tabs & Disclaimer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterMode('ALL')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    filterMode === 'ALL'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All Drivers ({allAvailableFactors.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('RISK')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    filterMode === 'RISK'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Risk Drivers (+φ)
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('PROTECTIVE')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    filterMode === 'PROTECTIVE'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Protective (-φ)
                </button>
              </div>

              {totalFactorsCount > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllFactors(!showAllFactors)}
                  className="text-xs text-purple-400 hover:text-purple-300 font-mono transition-colors self-start sm:self-auto cursor-pointer"
                >
                  {showAllFactors ? 'Show Top 6 Summary' : `Show All (${totalFactorsCount})`}
                </button>
              )}
            </div>

            {/* Attribution vs. Causation Methodological Disclaimer */}
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-purple-500/20 text-xs text-slate-300 flex items-start gap-2.5">
              <Scale className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-[11px] leading-relaxed">
                <span className="font-semibold text-purple-300 block">
                  Methodological note: Attribution does not imply causation.
                </span>
                <p className="text-slate-400">
                  Tree SHAP calculates additive Shapley values indicating local margin-space attribution relative
                  to dataset expectations. These scores explain model decisioning mechanics, not real-world counterfactual causality.
                </p>
              </div>
            </div>

            {/* Bidirectional Zero-Axis SHAP Visualizer */}
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-12 text-xs font-mono font-semibold pb-2 border-b border-slate-800/80">
                <div className="col-span-5 text-right text-emerald-400 flex items-center justify-end gap-1.5">
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>Protective Factors (-φ)</span>
                </div>
                <div className="col-span-2 text-center text-slate-500">
                  Zero Axis (0.0)
                </div>
                <div className="col-span-5 text-left text-rose-400 flex items-center justify-start gap-1.5">
                  <span>Risk Drivers (+φ)</span>
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* Factors Row List */}
              <div className="space-y-2">
                {visibleFactors.map((factor, idx) => {
                  const isRisk = factor.shap_value > 0;
                  const barWidth = Math.min(100, Math.max(8, (Math.abs(factor.shap_value) / maxAbsShap) * 100));

                  return (
                    <div
                      key={`${factor.feature}-${idx}`}
                      className="grid grid-cols-12 items-center gap-2 p-2 rounded-xl bg-slate-950/40 border border-slate-800/60 hover:border-slate-700 transition-colors"
                    >
                      {/* Left: Protective Bar */}
                      <div className="col-span-5 flex items-center justify-end gap-2">
                        {!isRisk ? (
                          <>
                            <div className="truncate text-right">
                              <span className="text-xs font-medium text-slate-200 truncate block">
                                {factor.feature}
                              </span>
                              {factor.feature_value !== undefined && factor.feature_value !== null && (
                                <span className="text-[10px] font-mono text-slate-500">
                                  val: {String(factor.feature_value)}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-mono font-bold text-emerald-400 shrink-0">
                              {factor.shap_value.toFixed(4)}
                            </span>
                            <div className="w-20 sm:w-32 bg-slate-900 h-2 rounded-full overflow-hidden flex justify-end">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${barWidth}%` }}
                                transition={{ duration: 0.5, delay: idx * 0.03 }}
                                className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-emerald-300"
                              />
                            </div>
                          </>
                        ) : (
                          <div />
                        )}
                      </div>

                      {/* Center: Zero Axis Divider */}
                      <div className="col-span-2 flex justify-center">
                        <div className="w-0.5 h-6 bg-slate-700/80 rounded" />
                      </div>

                      {/* Right: Risk Bar */}
                      <div className="col-span-5 flex items-center justify-start gap-2">
                        {isRisk ? (
                          <>
                            <div className="w-20 sm:w-32 bg-slate-900 h-2 rounded-full overflow-hidden flex justify-start">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${barWidth}%` }}
                                transition={{ duration: 0.5, delay: idx * 0.03 }}
                                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-rose-400"
                              />
                            </div>
                            <span className="text-xs font-mono font-bold text-rose-400 shrink-0">
                              +{factor.shap_value.toFixed(4)}
                            </span>
                            <div className="truncate text-left">
                              <span className="text-xs font-medium text-slate-200 truncate block">
                                {factor.feature}
                              </span>
                              {factor.feature_value !== undefined && factor.feature_value !== null && (
                                <span className="text-[10px] font-mono text-slate-500">
                                  val: {String(factor.feature_value)}
                                </span>
                              )}
                            </div>
                          </>
                        ) : (
                          <div />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Decision Boundary Continuum Visualizer */}
            <div className="pt-4 border-t border-slate-800/80">
              <DecisionBoundaryVisual prediction={prediction} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
