import React from 'react';
import { ShieldCheck, Info, FileCode2, Binary, Cpu } from 'lucide-react';
import type { PredictionResponse } from '../types/prediction';

interface ModelInfoFooterProps {
  prediction?: PredictionResponse | null;
}

export const ModelInfoFooter: React.FC<ModelInfoFooterProps> = ({ prediction }) => {
  const version = prediction?.model_version || 'XGB-RA-1.0';
  const threshold = prediction?.active_threshold !== undefined ? prediction.active_threshold.toFixed(6) : '0.350758';
  const disclaimer = prediction?.disclaimer || (
    'Prototype decision-support system for research and educational demonstration only. ' +
    'Does not constitute automated legal lending decisions under regulatory frameworks. ' +
    'CIBIL credit scores are synthetically simulated proxies and do not reflect real bureau pulls.'
  );

  return (
    <footer className="mt-12 pt-8 border-t border-slate-800/80 text-xs text-slate-500 space-y-6">
      {/* Governance & Architecture Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60">
          <div className="flex items-center gap-1.5 text-slate-400 font-medium">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>Architecture</span>
          </div>
          <p className="font-mono text-slate-200 mt-1">Calibrated XGBoost (Platt)</p>
          <p className="text-[10px] text-slate-500 mt-0.5">12 Engineered Features</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60">
          <div className="flex items-center gap-1.5 text-slate-400 font-medium">
            <Binary className="w-3.5 h-3.5 text-amber-400" />
            <span>Active Threshold</span>
          </div>
          <p className="font-mono text-slate-200 mt-1">τ = {threshold}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Train-Validation F1 Optimized</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60">
          <div className="flex items-center gap-1.5 text-slate-400 font-medium">
            <FileCode2 className="w-3.5 h-3.5 text-purple-400" />
            <span>Explainability</span>
          </div>
          <p className="font-mono text-slate-200 mt-1">Tree SHAP (Margin Space)</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Log-Odds Feature Attribution</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/60">
          <div className="flex items-center gap-1.5 text-slate-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Safety Routing</span>
          </div>
          <p className="font-mono text-slate-200 mt-1">Two-Tier 7 Safety Gates</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Automated Override Hierarchy</p>
        </div>
      </div>

      {/* Institutional Research & Regulatory Disclaimer */}
      <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-start gap-3">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-slate-400 text-[11px] leading-relaxed">
          <span className="font-semibold text-slate-300 block">
            Academic & Regulatory Compliance Notice (Version {version}):
          </span>
          <p>{disclaimer}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-600 gap-2 pb-6">
        <span>Reliability-Aware Adaptive Decision Routing System &bull; Milestone 10 Production SPA</span>
        <span>FastAPI Static Serving &bull; React &bull; TypeScript &bull; Vite &bull; Tailwind v4</span>
      </div>
    </footer>
  );
};
