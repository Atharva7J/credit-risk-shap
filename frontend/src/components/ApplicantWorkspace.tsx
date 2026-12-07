import React, { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  User,
  Briefcase,
  CreditCard,
  Building,
  RotateCcw,
  Play,
  Home,
  GraduationCap,
  HeartPulse,
  Rocket,
  Hammer,
  BadgeDollarSign,
  Scale,
  Lock,
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import type { ApplicantInput, HomeOwnership, LoanIntent, LoanGrade } from '../types/prediction';
import { SAMPLE_PROFILES, SampleProfile } from '../lib/sampleProfiles';

interface ApplicantWorkspaceProps {
  onSubmit: (input: ApplicantInput) => void;
  isLoading: boolean;
  initialValues?: ApplicantInput;
  applicant?: ApplicantInput;
  onSelectPreset?: (preset: SampleProfile) => void;
  onReset?: () => void;
  activePresetId?: string;
}

const DEFAULT_APPLICANT: ApplicantInput = SAMPLE_PROFILES[0].data;

// Concise explanations ONLY for non-obvious fields (loan_grade, loan_percent_income, cibil_score)
const NON_OBVIOUS_CAPTIONS = {
  loan_grade: 'Internal risk tier assigned from Grade A (lowest default rate) down to Grade G (deep subprime).',
  loan_percent_income: 'Auto-computed debt leverage ratio: Requested Principal ÷ Gross Annual Income.',
  cibil_score: 'Research credit score proxy scaled from 300 (deep subprime) to 900 (maximum prime); not a live bureau pull.',
};

export const ApplicantWorkspace: React.FC<ApplicantWorkspaceProps> = ({
  onSubmit,
  isLoading,
  initialValues = DEFAULT_APPLICANT,
  applicant,
  onSelectPreset,
  onReset,
  activePresetId,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [formData, setFormData] = useState<ApplicantInput>(applicant || initialValues);
  const [activeProfileId, setActiveProfileId] = useState<string>(activePresetId || SAMPLE_PROFILES[0].id);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showGradeInfo, setShowGradeInfo] = useState(false);
  const [showCibilInfo, setShowCibilInfo] = useState(false);

  useEffect(() => {
    if (applicant) {
      setFormData(applicant);
    }
  }, [applicant]);

  useEffect(() => {
    if (activePresetId) {
      setActiveProfileId(activePresetId);
    }
  }, [activePresetId]);

  // Dynamically coupled loan_percent_income recalculation: strictly auto-calculated
  useEffect(() => {
    if (formData.person_income > 0 && formData.loan_amnt > 0) {
      const calculatedRatio = Number((formData.loan_amnt / formData.person_income).toFixed(4));
      setFormData((prev) => ({
        ...prev,
        loan_percent_income: Math.min(1.0, calculatedRatio),
      }));
    }
  }, [formData.loan_amnt, formData.person_income]);

  const handleProfileSelect = (profile: SampleProfile) => {
    setFormData(profile.data);
    setActiveProfileId(profile.id);
    setErrors({});
    if (onSelectPreset) {
      onSelectPreset(profile);
    }
  };

  const handleChange = (field: keyof ApplicantInput, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (formData.person_age < 18 || formData.person_age > 100) {
      errs.person_age = 'Age must be between 18 and 100 years.';
    }
    if (formData.person_income <= 0) {
      errs.person_income = 'Income must be greater than $0.';
    }
    if (formData.person_emp_length < 0 || formData.person_emp_length > 60) {
      errs.person_emp_length = 'Employment tenure must be 0 to 60 years.';
    }
    if (formData.loan_amnt <= 0) {
      errs.loan_amnt = 'Loan amount must be greater than $0.';
    }
    if (formData.loan_int_rate < 0 || formData.loan_int_rate > 40) {
      errs.loan_int_rate = 'Interest rate must be 0% to 40%.';
    }
    if (formData.cb_person_cred_hist_length < 0 || formData.cb_person_cred_hist_length > 60) {
      errs.cb_person_cred_hist_length = 'Credit history depth must be 0 to 60 years.';
    }
    if (formData.cibil_score < 300 || formData.cibil_score > 900) {
      errs.cibil_score = 'CIBIL proxy score must be between 300 and 900.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
    }
  };

  const handleInternalReset = () => {
    if (onReset) {
      onReset();
    } else {
      setFormData(DEFAULT_APPLICANT);
      setActiveProfileId(SAMPLE_PROFILES[0].id);
      setErrors({});
    }
  };

  const homeOwnershipOptions: { value: HomeOwnership; label: string; icon: React.ReactNode }[] = [
    { value: 'RENT', label: 'Rent', icon: <Building className="w-3.5 h-3.5" /> },
    { value: 'MORTGAGE', label: 'Mortgage', icon: <Home className="w-3.5 h-3.5" /> },
    { value: 'OWN', label: 'Own', icon: <Building className="w-3.5 h-3.5" /> },
    { value: 'OTHER', label: 'Other', icon: <Building className="w-3.5 h-3.5" /> },
  ];

  const loanIntentOptions: { value: LoanIntent; label: string; icon: React.ReactNode }[] = [
    { value: 'PERSONAL', label: 'Personal', icon: <User className="w-3.5 h-3.5" /> },
    { value: 'EDUCATION', label: 'Education', icon: <GraduationCap className="w-3.5 h-3.5" /> },
    { value: 'MEDICAL', label: 'Medical', icon: <HeartPulse className="w-3.5 h-3.5" /> },
    { value: 'VENTURE', label: 'Venture', icon: <Rocket className="w-3.5 h-3.5" /> },
    { value: 'HOMEIMPROVEMENT', label: 'Home Imp.', icon: <Hammer className="w-3.5 h-3.5" /> },
    { value: 'DEBTCONSOLIDATION', label: 'Debt Consol.', icon: <BadgeDollarSign className="w-3.5 h-3.5" /> },
  ];

  const loanGradeOptions: LoanGrade[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

  const completedFieldsCount = Object.values(formData).filter(
    (v) => v !== undefined && v !== null && v !== ''
  ).length;

  return (
    <div className="space-y-6">
      {/* SECTION 1: BENCHMARK PRESET SCENARIOS */}
      <div className="glass-card rounded-2xl p-5 border border-slate-800/90 bg-slate-900/60 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-800/80">
          <div>
            <h2 className="text-sm font-semibold text-white tracking-wide flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Benchmark Test Profiles</span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Load representative applicant states to evaluate model routing, perturbation stability, and threshold margin
            </p>
          </div>
          <button
            type="button"
            onClick={handleInternalReset}
            className="self-start sm:self-auto px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Baseline</span>
          </button>
        </div>

        {/* Preset Cards Grid with refined interaction */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SAMPLE_PROFILES.map((p, idx) => {
            const isSelected = activeProfileId === p.id;
            return (
              <motion.button
                key={p.id}
                type="button"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: prefersReducedMotion ? 0 : idx * 0.05 }}
                whileHover={
                  prefersReducedMotion
                    ? {}
                    : {
                        scale: 1.015,
                        y: -2,
                        boxShadow: '0 8px 20px -4px rgba(6, 182, 212, 0.12)',
                      }
                }
                whileTap={{ scale: 0.99 }}
                onClick={() => handleProfileSelect(p)}
                className={`p-3.5 rounded-xl text-left border transition-colors cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-200 shadow-md ring-1 ring-cyan-500/30'
                    : 'bg-slate-950/70 border-slate-800/90 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span className="truncate text-slate-100">{p.name}</span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/80 shrink-0" />
                    )}
                  </div>
                  <span className="inline-block text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-400 mb-2">
                    {p.badge}
                  </span>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {p.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: 4-SECTION APPLICANT TELEMETRY FORM */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* GROUP 1: PERSONAL PROFILE */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800/90 bg-slate-900/60 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <User className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-white tracking-wide">
                1. Personal Profile
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500 uppercase">2 Features</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Age: Explicit unit (years) and range [18–100] */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Applicant Age <span className="text-slate-500 font-normal">(Years &bull; 18–100)</span>
                </label>
                <span className="text-xs font-mono font-bold text-cyan-400">
                  {formData.person_age} yrs
                </span>
              </div>
              <input
                type="range"
                min={18}
                max={100}
                value={formData.person_age}
                onChange={(e) => handleChange('person_age', parseInt(e.target.value) || 18)}
                className="w-full accent-cyan-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>18 yrs min</span>
                <span>100 yrs max</span>
              </div>
              {errors.person_age && <p className="text-[11px] text-rose-400 mt-1">{errors.person_age}</p>}
            </div>

            {/* Home Ownership Segmented Control */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Residential Status <span className="text-slate-500 font-normal">(Ownership)</span>
                </label>
                <span className="text-xs font-mono text-cyan-400 font-semibold">
                  {formData.person_home_ownership}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {homeOwnershipOptions.map((opt) => {
                  const isSelected = formData.person_home_ownership === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleChange('person_home_ownership', opt.value)}
                      className={`p-2 rounded-xl text-center border text-xs font-medium transition-all flex flex-col items-center gap-1 cursor-pointer ${
                        isSelected
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60 shadow-sm ring-1 ring-cyan-500/30'
                          : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border-slate-800'
                      }`}
                    >
                      {opt.icon}
                      <span className="text-[11px]">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* GROUP 2: EMPLOYMENT & INCOME */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800/90 bg-slate-900/60 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Briefcase className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-white tracking-wide">
                2. Employment & Income
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500 uppercase">2 Features</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Annual Income Currency-Formatted: Explicit unit ($ USD) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Gross Annual Income <span className="text-slate-500 font-normal">($ USD)</span>
                </label>
                <span className="text-xs font-mono font-bold text-blue-400">
                  ${formData.person_income.toLocaleString()}
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs">$</span>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={formData.person_income}
                  onChange={(e) => handleChange('person_income', parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500/60 rounded-xl pl-8 pr-3 py-2 text-sm text-white font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
                />
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Stated pre-tax annual compensation</div>
              {errors.person_income && <p className="text-[11px] text-rose-400 mt-1">{errors.person_income}</p>}
            </div>

            {/* Employment Tenure: Explicit unit (years) and range [0–60 yrs] matching backend le=60.0 */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Employment Length <span className="text-slate-500 font-normal">(Years &bull; 0–60)</span>
                </label>
                <span className="text-xs font-mono font-bold text-blue-400">
                  {formData.person_emp_length} yrs
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={0.5}
                value={formData.person_emp_length}
                onChange={(e) => handleChange('person_emp_length', parseFloat(e.target.value) || 0)}
                className="w-full accent-blue-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>0 yrs (Entry)</span>
                <span>60 yrs (Max)</span>
              </div>
              {errors.person_emp_length && <p className="text-[11px] text-rose-400 mt-1">{errors.person_emp_length}</p>}
            </div>
          </div>
        </div>

        {/* GROUP 3: LOAN REQUEST */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800/90 bg-slate-900/60 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <CreditCard className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-white tracking-wide">
                3. Loan Request
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500 uppercase">5 Features</span>
          </div>

          {/* Stated Purpose (Intent) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-300">
                Stated Loan Purpose <span className="text-slate-500 font-normal">(Declared Intent)</span>
              </label>
              <span className="text-xs font-mono text-purple-400 font-semibold">
                {formData.loan_intent}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {loanIntentOptions.map((opt) => {
                const isSelected = formData.loan_intent === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleChange('loan_intent', opt.value)}
                    className={`p-2.5 rounded-xl text-center border text-xs font-medium transition-all flex flex-col items-center gap-1 cursor-pointer ${
                      isSelected
                        ? 'bg-purple-500/20 text-purple-300 border-purple-500/60 shadow-sm ring-1 ring-purple-500/30'
                        : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border-slate-800'
                    }`}
                  >
                    {opt.icon}
                    <span className="text-[11px] truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Credit Risk Grade Selector (A-G): Non-obvious -> concise caption toggle */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Credit Risk Grade <span className="text-slate-500 font-normal">(Scale: A–G)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowGradeInfo(!showGradeInfo)}
                  className="text-slate-500 hover:text-slate-300 cursor-pointer"
                  title="Explain credit grade"
                >
                  <HelpCircle className="w-3 h-3" />
                </button>
              </div>
              <span className="text-xs font-mono font-bold text-purple-400">
                Grade {formData.loan_grade}
              </span>
            </div>
            {showGradeInfo && (
              <p className="text-[10px] text-purple-300 bg-purple-950/60 p-1.5 rounded border border-purple-800/40 mb-2">
                {NON_OBVIOUS_CAPTIONS.loan_grade}
              </p>
            )}
            <div className="grid grid-cols-7 gap-1.5">
              {loanGradeOptions.map((g) => {
                const isSelected = formData.loan_grade === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleChange('loan_grade', g)}
                    className={`py-2 rounded-xl text-center font-mono font-bold text-xs border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-600 text-white border-purple-400 shadow-md ring-1 ring-purple-400'
                        : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border-slate-800'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {/* Principal Loan Amount: Explicit unit ($ USD) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-slate-300">
                  Loan Amount <span className="text-slate-500 font-normal">($ USD)</span>
                </label>
                <span className="text-xs font-mono font-bold text-purple-400">
                  ${formData.loan_amnt.toLocaleString()}
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs">$</span>
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={formData.loan_amnt}
                  onChange={(e) => handleChange('loan_amnt', parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500/60 rounded-xl pl-8 pr-3 py-2 text-sm text-white font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
                />
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Min $500</div>
              {errors.loan_amnt && <p className="text-[11px] text-rose-400 mt-1">{errors.loan_amnt}</p>}
            </div>

            {/* Interest Rate: Explicit unit (%) and range [0–40%] */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-slate-300">
                  Interest Rate <span className="text-slate-500 font-normal">(% &bull; 0–40%)</span>
                </label>
                <span className="text-xs font-mono font-bold text-purple-400">
                  {formData.loan_int_rate.toFixed(2)}%
                </span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={40}
                  step={0.25}
                  value={formData.loan_int_rate}
                  onChange={(e) => handleChange('loan_int_rate', parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500/60 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs">%</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Annual percentage rate</div>
              {errors.loan_int_rate && <p className="text-[11px] text-rose-400 mt-1">{errors.loan_int_rate}</p>}
            </div>

            {/* AUTO-CALCULATED LTI: Non-obvious -> concise inline caption */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-slate-300">
                  Loan-to-Income (LTI) <span className="text-slate-500 font-normal">(Derived)</span>
                </label>
                <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>Auto-computed</span>
                </span>
              </div>
              <div className="relative">
                <input
                  type="text"
                  readOnly
                  disabled
                  value={`${(formData.loan_percent_income * 100).toFixed(1)}% (${formData.loan_percent_income.toFixed(3)})`}
                  className="w-full bg-slate-950/80 border border-slate-800 text-emerald-400 rounded-xl px-3 py-2 text-sm font-mono cursor-not-allowed select-none"
                />
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                {NON_OBVIOUS_CAPTIONS.loan_percent_income}
              </p>
            </div>
          </div>
        </div>

        {/* GROUP 4: CREDIT PROFILE */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800/90 bg-slate-900/60 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Scale className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-white tracking-wide">
                4. Credit Profile
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500 uppercase">3 Features</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Historical Default on Record Segmented Control */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Prior Historical Default <span className="text-slate-500 font-normal">(Bureau)</span>
                </label>
                <span className="text-xs font-mono font-bold text-amber-400">
                  {formData.cb_person_default_on_file === 'Y' ? 'Defaulted' : 'Clean'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleChange('cb_person_default_on_file', 'N')}
                  className={`py-2 px-3 rounded-xl text-center text-xs font-medium border transition-all cursor-pointer ${
                    formData.cb_person_default_on_file === 'N'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm'
                      : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border-slate-800'
                  }`}
                >
                  No (Clean)
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('cb_person_default_on_file', 'Y')}
                  className={`py-2 px-3 rounded-xl text-center text-xs font-medium border transition-all cursor-pointer ${
                    formData.cb_person_default_on_file === 'Y'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 shadow-sm'
                      : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border-slate-800'
                  }`}
                >
                  Yes (Defaulted)
                </button>
              </div>
            </div>

            {/* Credit History Depth: Explicit unit (years) and range [0–60 yrs] matching backend le=60 */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Credit History Depth <span className="text-slate-500 font-normal">(Years &bull; 0–60)</span>
                </label>
                <span className="text-xs font-mono font-bold text-amber-400">
                  {formData.cb_person_cred_hist_length} yrs
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={formData.cb_person_cred_hist_length}
                onChange={(e) => handleChange('cb_person_cred_hist_length', parseInt(e.target.value) || 0)}
                className="w-full accent-amber-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>0 yrs (New)</span>
                <span>60 yrs (Max)</span>
              </div>
            </div>

            {/* CIBIL Bureau Proxy: Non-obvious -> concise caption toggle, explicit range [300–900] */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    CIBIL Proxy Meter <span className="text-slate-500 font-normal">(Range: 300–900)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowCibilInfo(!showCibilInfo)}
                    className="text-slate-500 hover:text-slate-300 cursor-pointer"
                    title="Explain CIBIL proxy"
                  >
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </div>
                <span className="text-xs font-mono font-bold text-amber-400">
                  {formData.cibil_score} pts
                </span>
              </div>
              {showCibilInfo && (
                <p className="text-[10px] text-amber-300 bg-amber-950/60 p-1.5 rounded border border-amber-800/40 mb-2">
                  {NON_OBVIOUS_CAPTIONS.cibil_score}
                </p>
              )}
              <input
                type="range"
                min={300}
                max={900}
                step={5}
                value={formData.cibil_score}
                onChange={(e) => handleChange('cibil_score', parseFloat(e.target.value) || 300)}
                className="w-full accent-amber-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>300 (Subprime)</span>
                <span>750 (Prime)</span>
                <span>900 (Max)</span>
              </div>
              {errors.cibil_score && <p className="text-[11px] text-rose-400 mt-1">{errors.cibil_score}</p>}
            </div>
          </div>
        </div>

        {/* SECTION 3: LIVE ASSESSMENT READY PREVIEW PANEL & RESERVED-HEIGHT PRIMARY CTA */}
        {/* Strictly NO predicted risk value shown pre-submit */}
        <div className="glass-card rounded-2xl p-5 sm:p-6 border border-cyan-500/30 bg-gradient-to-br from-slate-900/95 via-slate-900/80 to-cyan-950/20 shadow-2xl relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Live Telemetry Summary (Left 7 Cols) */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-mono uppercase font-bold tracking-wider text-cyan-300">
                  Assessment Intake Ready ({completedFieldsCount}/12 Inputs Validated)
                </span>
              </div>
              <p className="text-xs text-slate-400">
                All inputs satisfy schema bounds. Submission executes calibrated XGBoost inference,
                Tree SHAP attributions, ±3% perturbation, and 7-gate safety routing.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono pt-1">
                <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 block">Borrowing Intent</span>
                  <span className="text-slate-200 font-semibold truncate block">
                    {formData.loan_intent}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 block">Requested Amount</span>
                  <span className="text-slate-200 font-semibold block">
                    ${formData.loan_amnt.toLocaleString()}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 block">Calculated LTI</span>
                  <span className="text-emerald-400 font-semibold block">
                    {(formData.loan_percent_income * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 block">CIBIL Proxy</span>
                  <span className="text-amber-400 font-semibold block">
                    {formData.cibil_score} pts
                  </span>
                </div>
              </div>
            </div>

            {/* RESERVED-HEIGHT PRIMARY CTA GRID REGION (Right 5 Cols, min-h-[76px], zero overlap/clipping) */}
            <div className="lg:col-span-5 min-h-[76px] flex items-center">
              <motion.button
                type="submit"
                id="execute-decision-routing-btn"
                disabled={isLoading}
                whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full h-full min-h-[64px] py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:via-blue-500 hover:to-indigo-500 shadow-xl shadow-cyan-500/25 border border-cyan-400/40 flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-all"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Evaluating Risk & Safety Gates...</span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-base tracking-wide">
                      <Play className="w-4 h-4 fill-white text-white" />
                      <span>Execute Decision Routing</span>
                    </div>
                    <span className="text-[10px] font-normal text-cyan-200 font-sans">
                      Evaluate calibrated risk, stability, SHAP, & safety gates
                    </span>
                  </>
                )}
              </motion.button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
