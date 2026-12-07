import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, TrendingDown, Info, ChevronDown, ChevronUp, Sparkles, Scale, Columns } from 'lucide-react';
import type { FactorContribution } from '../types/prediction';

interface ShapExplanationSectionProps {
  topRiskFactors: FactorContribution[];
  topProtectiveFactors: FactorContribution[];
}

export const ShapExplanationSection: React.FC<ShapExplanationSectionProps> = ({
  topRiskFactors,
  topProtectiveFactors,
}) => {
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [viewMode, setViewMode] = useState<'centered' | 'columns'>('centered');

  // Find max absolute SHAP value across all factors for proportional scaling
  const allFactors = [...topRiskFactors, ...topProtectiveFactors];
  const maxAbsShap = allFactors.reduce(
    (max, item) => Math.max(max, Math.abs(item.shap_value)),
    0.01
  );

  return (
    <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800/90 bg-slate-900/60 backdrop-blur-xl shadow-xl relative overflow-hidden space-y-6">
      {/* Background Subtle Accent */}
      <div className="absolute -bottom-10 -right-10 w-72 h-72 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-slate-800/80 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-white tracking-wide">
              Local Explainability (Tree SHAP Attributions)
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            Log-odds feature attribution decomposing applicant risk relative to training baseline
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('centered')}
            className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
              viewMode === 'centered'
                ? 'bg-purple-600 text-white font-medium shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Centered Zero Axis</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('columns')}
            className={`px-3 py-1 rounded-lg transition-all ${
              viewMode === 'columns'
                ? 'bg-purple-600 text-white font-medium shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Dual Columns</span>
          </button>
        </div>
      </div>

      {/* Attribution Disclaimer Callout */}
      <div>
        <button
          type="button"
          onClick={() => setShowDisclaimer(!showDisclaimer)}
          className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/60 hover:bg-slate-950/80 border border-slate-800/80 transition-colors text-xs text-slate-400"
        >
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-purple-400" />
            <span className="font-medium text-slate-300">
              Methodological Note: Model Attribution vs. Real-World Causation
            </span>
          </div>
          {showDisclaimer ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        <AnimatePresence>
          {showDisclaimer && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 rounded-xl mt-2 bg-slate-950/80 border border-purple-500/20 text-xs text-slate-300 space-y-2">
                <p>
                  <strong className="text-purple-300">SHAP contribution reflects model attribution, not causation:</strong> Tree SHAP calculates Shapley values in margin (log-odds) space from the underlying XGBoost decision trees.
                </p>
                <p className="text-slate-400">
                  A positive SHAP value (+φ) indicates that the feature pushed the model’s prediction toward default relative to the training baseline. A negative SHAP value (-φ) indicates protective contribution. SHAP values identify which features influenced the algorithm’s numerical calculation, but do not imply direct counterfactual causal intervention in the applicant’s real-world credit behavior.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* VIEW 1: Centered Zero-Axis Contribution Plot */}
      {viewMode === 'centered' && (
        <div className="space-y-4 pt-2">
          {/* Header Axis Labels */}
          <div className="grid grid-cols-12 text-xs font-mono font-semibold pb-2 border-b border-slate-800/80">
            <div className="col-span-5 text-right text-emerald-400 flex items-center justify-end gap-1.5">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Protective Attribution (-φ)</span>
            </div>
            <div className="col-span-2 text-center text-slate-500">
              Zero Axis (0.0)
            </div>
            <div className="col-span-5 text-left text-rose-400 flex items-center justify-start gap-1.5">
              <span>Risk Driver (+φ)</span>
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* All factors mapped sorted by absolute magnitude */}
          <div className="space-y-3">
            {allFactors
              .sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value))
              .map((factor, idx) => {
                const isRisk = factor.shap_value > 0;
                const barWidth = Math.min(100, Math.max(8, (Math.abs(factor.shap_value) / maxAbsShap) * 100));

                return (
                  <div
                    key={`${factor.feature}-${idx}`}
                    className="grid grid-cols-12 items-center gap-2 p-2 rounded-xl bg-slate-950/40 border border-slate-800/60 hover:border-slate-700 transition-colors"
                  >
                    {/* Left (Protective Bar) */}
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
                          <div className="w-28 sm:w-40 bg-slate-900 h-2.5 rounded-full overflow-hidden flex justify-end">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${barWidth}%` }}
                              transition={{ duration: 0.6, delay: idx * 0.04 }}
                              className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-emerald-300"
                            />
                          </div>
                        </>
                      ) : (
                        <div />
                      )}
                    </div>

                    {/* Center Zero Divider */}
                    <div className="col-span-2 flex justify-center">
                      <div className="w-0.5 h-6 bg-slate-700/80 rounded" />
                    </div>

                    {/* Right (Risk Bar) */}
                    <div className="col-span-5 flex items-center justify-start gap-2">
                      {isRisk ? (
                        <>
                          <div className="w-28 sm:w-40 bg-slate-900 h-2.5 rounded-full overflow-hidden flex justify-start">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${barWidth}%` }}
                              transition={{ duration: 0.6, delay: idx * 0.04 }}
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
      )}

      {/* VIEW 2: Dual Columns View */}
      {viewMode === 'columns' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          {/* Top Risk Increasing Factors */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-rose-500/20">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-400">
                <TrendingUp className="w-4 h-4" />
                <span>RISK DRIVERS (+φ)</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Pushes toward Default</span>
            </div>

            {topRiskFactors.map((factor, idx) => {
              const barWidth = Math.min(100, Math.max(8, (Math.abs(factor.shap_value) / maxAbsShap) * 100));
              return (
                <div
                  key={`risk-${factor.feature}-${idx}`}
                  className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 hover:border-rose-500/30 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-200 truncate">{factor.feature}</span>
                    <span className="font-mono font-bold text-rose-400 ml-2">
                      +{factor.shap_value.toFixed(4)}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800/60 h-2 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${barWidth}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.05 }}
                      className="h-full rounded-full bg-gradient-to-r from-rose-600 to-rose-400"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Top Protective Factors */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-emerald-500/20">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <TrendingDown className="w-4 h-4" />
                <span>PROTECTIVE DRIVERS (-φ)</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Pushes toward Approval</span>
            </div>

            {topProtectiveFactors.map((factor, idx) => {
              const barWidth = Math.min(100, Math.max(8, (Math.abs(factor.shap_value) / maxAbsShap) * 100));
              return (
                <div
                  key={`prot-${factor.feature}-${idx}`}
                  className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 hover:border-emerald-500/30 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-200 truncate">{factor.feature}</span>
                    <span className="font-mono font-bold text-emerald-400 ml-2">
                      {factor.shap_value.toFixed(4)}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800/60 h-2 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${barWidth}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.05 }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
