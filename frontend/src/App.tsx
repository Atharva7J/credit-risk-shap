import React, { useState, useRef, Suspense } from 'react';
import { QueryClient, QueryClientProvider, useMutation } from '@tanstack/react-query';
import { Toaster, toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  RefreshCw,
  Info,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

import type { ApplicantInput, PredictionResponse } from './types/prediction';
import { SAMPLE_PROFILES, SampleProfile } from './lib/sampleProfiles';
import { predictCreditRisk } from './lib/api';

import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProgressStepper, AssessmentStep } from './components/ProgressStepper';
import { ApplicantWorkspace } from './components/ApplicantWorkspace';
import { AssessmentResultHero } from './components/AssessmentResultHero';
import { DecisionExplanationSection } from './components/DecisionExplanationSection';
import { ModelInfoFooter } from './components/ModelInfoFooter';

// Lazy-loaded explanatory and deep diagnostic sections (below the fold)
const PipelineExplainer = React.lazy(() =>
  import('./components/PipelineExplainer').then((m) => ({ default: m.PipelineExplainer }))
);
const ReliabilityConceptSection = React.lazy(() =>
  import('./components/ReliabilityConceptSection').then((m) => ({ default: m.ReliabilityConceptSection }))
);
const AdvancedDiagnosticsAccordion = React.lazy(() =>
  import('./components/AdvancedDiagnosticsAccordion').then((m) => ({ default: m.AdvancedDiagnosticsAccordion }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export type EvaluationStatus =
  | 'INITIAL'
  | 'LOADING'
  | 'SUCCESS'
  | 'ERROR'
  | 'VALIDATION_ERROR'
  | 'PARTIAL_COVERAGE'
  | 'INSUFFICIENT_DATA';

function DashboardContent() {
  const [applicant, setApplicant] = useState<ApplicantInput>(SAMPLE_PROFILES[0].data);
  const [currentPrediction, setCurrentPrediction] = useState<PredictionResponse | null>(null);
  const [evaluationStatus, setEvaluationStatus] = useState<EvaluationStatus>('INITIAL');
  const [activePresetId, setActivePresetId] = useState<string>(SAMPLE_PROFILES[0].id);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<AssessmentStep>('applicant');

  const applicantRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const understandRef = useRef<HTMLDivElement>(null);

  // Mutation for POST /predict
  const mutation = useMutation({
    mutationFn: (payload: ApplicantInput) => predictCreditRisk(payload),
    onMutate: () => {
      setEvaluationStatus('LOADING');
      setErrorMessage(null);
    },
    onSuccess: (data) => {
      setCurrentPrediction(data);

      if (data.route === 'INSUFFICIENT_DATA') {
        setEvaluationStatus('INSUFFICIENT_DATA');
        setCurrentStep('assess');
      } else if (data.reliability_mode === 'SINGLE_RECORD_PARTIAL' || !data.drift_observed) {
        setEvaluationStatus('PARTIAL_COVERAGE');
        setCurrentStep('assess');
      } else {
        setEvaluationStatus('SUCCESS');
        setCurrentStep('assess');
      }

      toast.success('Risk Evaluation & Safety Routing Complete', {
        description: `Risk: ${data.risk_classification.replace('_', ' ')} (${(data.risk_probability * 100).toFixed(1)}%) • Route: ${data.route}`,
      });

      // Smooth scroll to primary result section
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    },
    onError: (error: any) => {
      console.error('Prediction API Error:', error);
      // BUG FIX B: On error, UNMOUNT ANY PRIOR SUCCESS RESULT — NEVER show error alongside stale result!
      setCurrentPrediction(null);

      const msg = error.message || 'Unable to connect to the FastAPI prediction service.';
      setErrorMessage(msg);

      if (error?.status === 422 || msg.toLowerCase().includes('validation') || msg.toLowerCase().includes('schema')) {
        setEvaluationStatus('VALIDATION_ERROR');
      } else {
        setEvaluationStatus('ERROR');
      }

      toast.error('Evaluation Failed', {
        description: msg,
      });
    },
  });

  const handleSelectPreset = (preset: SampleProfile) => {
    setActivePresetId(preset.id);
    setApplicant(preset.data);
  };

  const handleSubmit = (input: ApplicantInput) => {
    setApplicant(input);
    mutation.mutate(input);
  };

  const handleReset = () => {
    const defaultData = SAMPLE_PROFILES[0].data;
    setActivePresetId(SAMPLE_PROFILES[0].id);
    setApplicant(defaultData);
    setCurrentPrediction(null);
    setEvaluationStatus('INITIAL');
    setErrorMessage(null);
    setCurrentStep('applicant');
    toast.info('Workspace reset to baseline profile');
  };

  const handleStepClick = (step: AssessmentStep) => {
    setCurrentStep(step);
    if (step === 'applicant') {
      applicantRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (step === 'assess') {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (step === 'understand') {
      understandRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleStartAssessment = () => {
    applicantRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isResultVisible =
    (evaluationStatus === 'SUCCESS' ||
      evaluationStatus === 'PARTIAL_COVERAGE' ||
      evaluationStatus === 'INSUFFICIENT_DATA') &&
    currentPrediction !== null;

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 tech-grid-bg antialiased selection:bg-cyan-500/30 selection:text-cyan-200 pb-16">
      <Toaster position="top-right" theme="dark" richColors />

      {/* 1. Global Header */}
      <Header
        modelVersion={currentPrediction?.model_version || 'XGB-RA-1.0'}
        activeThreshold={currentPrediction?.active_threshold ?? 0.350758}
      />

      {/* 2. Hero Section (One-line research mission statement + jump trigger) */}
      <HeroSection
        modelVersion={currentPrediction?.model_version || 'XGB-RA-1.0'}
        activeThreshold={currentPrediction?.active_threshold ?? 0.350758}
        onStartAssessment={handleStartAssessment}
      />

      {/* 3. Narrative Scroll Layer: Research Pipeline Explainer (Scrollytelling text sequence) */}
      <Suspense fallback={<div className="h-48 max-w-4xl mx-auto animate-pulse rounded-2xl bg-slate-900/40 my-6" />}>
        <PipelineExplainer />
      </Suspense>

      {/* 4. Narrative Scroll Layer: Reliability Design Concepts (Animated heuristic design weights) */}
      <Suspense fallback={<div className="h-48 max-w-4xl mx-auto animate-pulse rounded-2xl bg-slate-900/40 my-6" />}>
        <ReliabilityConceptSection />
      </Suspense>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-8">
        {/* 5. Guided Assessment Stepper (01 Applicant, 02 Assess, 03 Understand) */}
        <div className="sticky top-16 z-40">
          <ProgressStepper
            currentStep={currentStep}
            hasResult={isResultVisible}
            onStepClick={handleStepClick}
          />
        </div>

        {/* 6. STEP 01: APPLICANT INTAKE WORKSPACE */}
        <div ref={applicantRef} id="applicant-section" className="space-y-4">
          <ApplicantWorkspace
            applicant={applicant}
            onSubmit={handleSubmit}
            isLoading={mutation.isPending}
            onSelectPreset={handleSelectPreset}
            onReset={handleReset}
            activePresetId={activePresetId}
          />
        </div>

        {/* 7. ERROR / STATE NOTIFICATION BANNERS */}
        {/* A. GENERIC OR NETWORK ERROR STATE */}
        {evaluationStatus === 'ERROR' && errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start gap-3 shadow-lg"
          >
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-rose-200 text-sm">
                Inference Evaluation Failed
              </div>
              <p className="text-slate-300 leading-relaxed">{errorMessage}</p>
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => mutation.mutate(applicant)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-medium transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Assessment</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* B. VALIDATION ERROR (422) STATE */}
        {evaluationStatus === 'VALIDATION_ERROR' && errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-start gap-3 shadow-lg"
          >
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-amber-200 text-sm">
                Telemetry Validation Error (HTTP 422)
              </div>
              <p className="text-slate-300 leading-relaxed">{errorMessage}</p>
              <span className="text-[11px] text-amber-400">
                Please verify input bounds and constraints across all four form groups above.
              </span>
            </div>
          </motion.div>
        )}

        {/* C. PARTIAL COVERAGE (Single-Record Drift Unobserved — Informational) */}
        {evaluationStatus === 'PARTIAL_COVERAGE' && currentPrediction && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-300 flex items-center gap-2.5 text-xs font-mono"
          >
            <Info className="w-4 h-4 text-blue-400 shrink-0" />
            <span>
              Operating in <strong className="text-white">SINGLE_RECORD_PARTIAL</strong> mode (80% reliability coverage). Population drift is unobserved for individual queries and handled via conservative routing policy.
            </span>
          </motion.div>
        )}

        {/* D. INSUFFICIENT DATA ROUTE STATE */}
        {evaluationStatus === 'INSUFFICIENT_DATA' && currentPrediction && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 flex items-center gap-2.5 text-xs"
          >
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <span className="font-bold text-white block">Insufficient Data State Triggered</span>
              <span>The safety router has halted automated decisioning due to incomplete feature telemetry.</span>
            </div>
          </motion.div>
        )}

        {/* 8. LOADING SKELETON */}
        {evaluationStatus === 'LOADING' && (
          <div className="glass-card rounded-2xl p-8 border border-slate-800 bg-slate-900/60 animate-pulse space-y-6">
            <div className="h-6 bg-slate-800 rounded w-1/3" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-44 bg-slate-800/60 rounded-xl" />
              <div className="h-44 bg-slate-800/60 rounded-xl" />
            </div>
            <div className="h-10 bg-slate-800/40 rounded-lg w-full" />
          </div>
        )}

        {/* 9. STEP 02: PRIMARY DECISION RESULT HERO (Mounted ONLY on successful response) */}
        {isResultVisible && currentPrediction && (
          <div ref={resultRef} id="result-section" className="space-y-6 pt-4">
            <AssessmentResultHero prediction={currentPrediction} />
          </div>
        )}

        {/* 10. STEP 03: UNDERSTAND (Why This Decision? & Diagnostics Accordion) */}
        {isResultVisible && currentPrediction && (
          <div ref={understandRef} id="understand-section" className="space-y-6 pt-2">
            {/* Why This Decision? (Collapsed by default, contains SHAP + DecisionBoundaryVisual) */}
            <DecisionExplanationSection prediction={currentPrediction} />

            {/* Advanced Reliability & Diagnostics Accordion (Collapsed by default, 5 dimension chips) */}
            <Suspense fallback={<div className="h-32 rounded-2xl bg-slate-900/40 border border-slate-800 animate-pulse" />}>
              <AdvancedDiagnosticsAccordion prediction={currentPrediction} />
            </Suspense>
          </div>
        )}

        {/* 11. Model Governance & Research Lineage Footer */}
        <ModelInfoFooter prediction={currentPrediction} />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <DashboardContent />
    </QueryClientProvider>
  );
}
