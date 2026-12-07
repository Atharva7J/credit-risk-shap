/**
 * prediction.ts
 * =============
 * TypeScript definitions for the Credit Risk Decision Routing System.
 * Fully typed to match the validated FastAPI backend (main.py).
 */

export type HomeOwnership = 'RENT' | 'MORTGAGE' | 'OWN' | 'OTHER';
export type LoanIntent = 'PERSONAL' | 'EDUCATION' | 'MEDICAL' | 'VENTURE' | 'HOMEIMPROVEMENT' | 'DEBTCONSOLIDATION';
export type LoanGrade = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
export type DefaultOnFile = 'Y' | 'N';

export interface ApplicantInput {
  person_age: number;
  person_income: number;
  person_home_ownership: HomeOwnership;
  person_emp_length: number;
  loan_intent: LoanIntent;
  loan_grade: LoanGrade;
  loan_amnt: number;
  loan_int_rate: number;
  loan_percent_income: number;
  cb_person_default_on_file: DefaultOnFile;
  cb_person_cred_hist_length: number;
  cibil_score: number;
}

export type DirectionType = 'risk_increasing' | 'risk_decreasing';

export interface FactorContribution {
  feature: string;
  feature_value: any;
  shap_value: number;
  direction: DirectionType;
}

export type RiskClassification = 'LOW_RISK' | 'HIGH_RISK';
export type ReliabilityLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT_DATA';
export type ReliabilityMode = 'BATCH_FULL' | 'SINGLE_RECORD_PARTIAL' | 'INSUFFICIENT_DATA';
export type RouteState =
  | 'AUTOMATED_LOW_RISK'
  | 'AUTOMATED_HIGH_RISK'
  | 'HUMAN_REVIEW'
  | 'DATA_VERIFICATION'
  | 'INSUFFICIENT_DATA';

export interface PredictionResponse {
  // Classification & Thresholds
  risk_probability: number;
  risk_classification: RiskClassification;
  active_threshold: number;

  // Perturbation Stability
  prediction_stability: number;
  explanation_stability: number | null;

  // Population Drift
  drift_score: number | null;
  drift_status: 'NO_DRIFT' | 'MODERATE_DRIFT' | 'HIGH_DRIFT' | 'UNOBSERVED';
  drift_observed: boolean;

  // Data Quality & Bounds
  data_quality_score: number;

  // Composite Reliability
  reliability_score: number | null;
  reliability_level: ReliabilityLevel;
  reliability_mode: ReliabilityMode;
  score_coverage: number;

  // Boundary Margin
  boundary_reliability: number;
  distance_from_threshold: number;

  // Adaptive Decision Route
  route: RouteState;
  automation_eligible: boolean;
  triggered_gates: string[];
  primary_reason: string;

  // Explainability
  top_risk_factors: FactorContribution[];
  top_protective_factors: FactorContribution[];

  // Governance & Metadata
  model_version: string;
  warnings: string[];
  disclaimer: string;

  // Legacy Compatibility
  default_probability?: number;
  default_prediction?: number;
  threshold?: number;
  Result?: string;
}
