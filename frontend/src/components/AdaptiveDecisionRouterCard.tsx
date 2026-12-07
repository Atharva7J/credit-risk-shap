import React from 'react';
import { RouteState, PredictionResponse } from '../types/prediction';
import { CheckCircle2, AlertOctagon, UserCheck, ShieldAlert, FileWarning, ArrowRightCircle } from 'lucide-react';

interface AdaptiveDecisionRouterCardProps {
  prediction?: PredictionResponse;
  route?: RouteState;
  automationEligible?: boolean;
  primaryReason?: string;
  triggeredGates?: string[];
}

export const AdaptiveDecisionRouterCard: React.FC<AdaptiveDecisionRouterCardProps> = ({
  prediction,
  route,
  automationEligible,
  primaryReason,
  triggeredGates,
}) => {
  const actualRoute = prediction?.route ?? route ?? 'HUMAN_REVIEW';
  const actualAutoEligible = prediction?.automation_eligible ?? automationEligible ?? false;
  const actualPrimaryReason = prediction?.primary_reason ?? primaryReason ?? '';
  const actualTriggeredGates = prediction?.triggered_gates ?? triggeredGates ?? [];

  // Resolve Route Visuals
  const getRouteConfig = () => {
    switch (actualRoute) {
      case 'AUTOMATED_LOW_RISK':
        return {
          title: 'Automated Low-Risk Stream',
          badgeText: 'AUTOMATED APPROVAL STREAM',
          badgeClass: 'bg-emerald-950/90 text-emerald-300 border-emerald-700/80 shadow-emerald-500/10',
          accentBorder: 'border-emerald-500/50',
          icon: <CheckCircle2 className="w-6 h-6 text-emerald-400" />,
          summary: 'Fast-track automation eligible: Low default probability and all 5 reliability safety gates confirmed.',
        };
      case 'AUTOMATED_HIGH_RISK':
        return {
          title: 'Automated High-Risk Stream',
          badgeText: 'AUTOMATED ADVERSE ACTION STREAM',
          badgeClass: 'bg-rose-950/90 text-rose-300 border-rose-700/80 shadow-rose-500/10',
          accentBorder: 'border-rose-500/50',
          icon: <ShieldAlert className="w-6 h-6 text-rose-400" />,
          summary: 'Automated high-risk route: High default probability with stable model attribution and verified data.',
        };
      case 'HUMAN_REVIEW':
        return {
          title: 'Mandatory Human Underwriter Review',
          badgeText: 'ESCALATED TO HUMAN REVIEW',
          badgeClass: 'bg-blue-950/90 text-blue-300 border-blue-700/80 shadow-blue-500/10',
          accentBorder: 'border-blue-500/50',
          icon: <UserCheck className="w-6 h-6 text-blue-400" />,
          summary: 'Safety override active: Case requires human manual underwriter adjudication.',
        };
      case 'DATA_VERIFICATION':
        return {
          title: 'Secondary Data Verification Required',
          badgeText: 'DATA VERIFICATION REQUIRED',
          badgeClass: 'bg-amber-950/90 text-amber-300 border-amber-700/80 shadow-amber-500/10',
          accentBorder: 'border-amber-500/50',
          icon: <AlertOctagon className="w-6 h-6 text-amber-400" />,
          summary: 'Input data quality deficit or statistical anomaly detected. Documentation verification required.',
        };
      case 'INSUFFICIENT_DATA':
      default:
        return {
          title: 'Insufficient Data — Processing Halted',
          badgeText: 'INSUFFICIENT DATA',
          badgeClass: 'bg-slate-900 text-slate-300 border-slate-700',
          accentBorder: 'border-slate-700',
          icon: <FileWarning className="w-6 h-6 text-slate-400" />,
          summary: 'Critical applicant data is missing or invalid. Automated decision routing cannot proceed safely.',
        };
    }
  };

  const config = getRouteConfig();

  return (
    <div
      className={`glass-panel rounded-2xl p-6 border shadow-xl relative overflow-hidden transition-all duration-300 ${config.accentBorder}`}
    >
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-slate-800 gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 shadow-inner">
            {config.icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
                Operational Route Stream
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border shadow-sm ${config.badgeClass}`}
              >
                {config.badgeText}
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-100 mt-0.5">{config.title}</h3>
          </div>
        </div>

        {/* Automation Eligibility Status */}
        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 font-mono">Automation Eligible:</span>
          <span
            className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
              actualAutoEligible
                ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
          >
            {actualAutoEligible ? 'TRUE' : 'FALSE (Gated)'}
          </span>
        </div>
      </div>

      {/* Primary Routing Reason Box */}
      <div className="bg-slate-900/90 rounded-xl p-4 border border-slate-800/90 space-y-2">
        <div className="flex items-center gap-2">
          <ArrowRightCircle className="w-4 h-4 text-cyan-400 flex-shrink-0" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Routing Rationale (Machine-Readable Decision Explanation)
          </h4>
        </div>
        <p className="text-sm text-slate-200 leading-relaxed font-sans pl-6">
          {actualPrimaryReason}
        </p>
      </div>

      {/* Triggered Safety Gates */}
      {actualTriggeredGates && actualTriggeredGates.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-800/60">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 font-mono">Triggered Safety Gates:</span>
            {actualTriggeredGates.map((gate) => (
              <span
                key={gate}
                className="text-[11px] font-mono px-2.5 py-0.5 rounded-md bg-amber-950/50 text-amber-300 border border-amber-800/60"
              >
                {gate}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Regulatory Prototype Disclaimer */}
      <p className="mt-4 text-[10px] text-slate-400 italic">
        Governance Note: The Adaptive Decision Router is a prototype decision-support mechanism. It triages requests between automated and underwriter queues; it does not issue legally binding credit contracts.
      </p>
    </div>
  );
};
