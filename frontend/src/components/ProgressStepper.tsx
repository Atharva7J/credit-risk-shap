import React from 'react';
import { UserCheck, ShieldAlert, Sparkles, ArrowRight } from 'lucide-react';

export type AssessmentStep = 'applicant' | 'assess' | 'understand';

interface ProgressStepperProps {
  currentStep: AssessmentStep;
  hasResult: boolean;
  onStepClick: (step: AssessmentStep) => void;
}

export const ProgressStepper: React.FC<ProgressStepperProps> = ({
  currentStep,
  hasResult,
  onStepClick,
}) => {
  const steps: { id: AssessmentStep; label: string; number: string; icon: React.ReactNode; enabled: boolean }[] = [
    {
      id: 'applicant',
      label: '01 Applicant',
      number: '01',
      icon: <UserCheck className="w-3.5 h-3.5" />,
      enabled: true,
    },
    {
      id: 'assess',
      label: '02 Assess',
      number: '02',
      icon: <ShieldAlert className="w-3.5 h-3.5" />,
      enabled: hasResult,
    },
    {
      id: 'understand',
      label: '03 Understand',
      number: '03',
      icon: <Sparkles className="w-3.5 h-3.5" />,
      enabled: hasResult,
    },
  ];

  return (
    <nav
      aria-label="Assessment Progress"
      className="bg-[#0b101d]/90 backdrop-blur-md border border-slate-800/80 rounded-2xl p-1.5 shadow-lg max-w-2xl mx-auto mb-8"
    >
      <div className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar">
        {steps.map((step, idx) => {
          const isActive = currentStep === step.id;
          const isCompleted = step.enabled && currentStep !== step.id && (idx === 0 || (idx === 1 && hasResult));

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => step.enabled && onStepClick(step.id)}
                disabled={!step.enabled}
                className={`flex-1 flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                    : step.enabled
                    ? 'text-slate-300 hover:text-white hover:bg-slate-800/50 cursor-pointer'
                    : 'text-slate-600 cursor-not-allowed opacity-50'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                    isActive
                      ? 'bg-cyan-500 text-slate-950'
                      : isCompleted
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {step.number}
                </span>
                <span>{step.label}</span>
              </button>

              {idx < steps.length - 1 && (
                <ArrowRight className="w-3 h-3 text-slate-700 shrink-0 hidden sm:block" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </nav>
  );
};
