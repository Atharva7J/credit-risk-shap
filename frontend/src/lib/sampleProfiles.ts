import { ApplicantInput } from '../types/prediction';

export interface SampleProfile {
  id: string;
  name: string;
  badge: string;
  description: string;
  data: ApplicantInput;
}

export const SAMPLE_PROFILES: SampleProfile[] = [
  {
    id: 'prime_low_risk',
    name: 'Prime Low Risk',
    badge: 'Low Risk Profile',
    description: 'Demonstrates strong solvency with low loan-to-income ratio, pristine credit history, and top-tier bureau proxy.',
    data: {
      person_age: 34,
      person_income: 95000,
      person_home_ownership: 'MORTGAGE',
      person_emp_length: 8.0,
      loan_intent: 'VENTURE',
      loan_grade: 'A',
      loan_amnt: 10000,
      loan_int_rate: 7.25,
      loan_percent_income: 0.11,
      cb_person_default_on_file: 'N',
      cb_person_cred_hist_length: 9,
      cibil_score: 795,
    },
  },
  {
    id: 'subprime_high_risk',
    name: 'Subprime High Risk',
    badge: 'High Risk Profile',
    description: 'Demonstrates elevated risk factors with high loan-to-income leverage (75%), Grade E classification, and prior default.',
    data: {
      person_age: 22,
      person_income: 16000,
      person_home_ownership: 'RENT',
      person_emp_length: 1.0,
      loan_intent: 'PERSONAL',
      loan_grade: 'E',
      loan_amnt: 12000,
      loan_int_rate: 18.50,
      loan_percent_income: 0.75,
      cb_person_default_on_file: 'Y',
      cb_person_cred_hist_length: 2,
      cibil_score: 410,
    },
  },
  {
    id: 'threshold_edge',
    name: 'Threshold-Edge Applicant',
    badge: 'Boundary Transition',
    description: 'Demonstrates borderline decision-space dynamics with Grade E venture financing and prior delinquency near the critical threshold.',
    data: {
      person_age: 23,
      person_income: 69500,
      person_home_ownership: 'RENT',
      person_emp_length: 3.0,
      loan_intent: 'VENTURE',
      loan_grade: 'E',
      loan_amnt: 20000,
      loan_int_rate: 17.74,
      loan_percent_income: 0.29,
      cb_person_default_on_file: 'Y',
      cb_person_cred_hist_length: 2,
      cibil_score: 436,
    },
  },
  {
    id: 'moderate_borrower',
    name: 'Moderate Borrower',
    badge: 'Standard Mid-Risk',
    description: 'Demonstrates mid-range solvency dynamics with education financing, Grade B classification, and moderate credit depth.',
    data: {
      person_age: 29,
      person_income: 58000,
      person_home_ownership: 'RENT',
      person_emp_length: 4.5,
      loan_intent: 'EDUCATION',
      loan_grade: 'B',
      loan_amnt: 14000,
      loan_int_rate: 11.25,
      loan_percent_income: 0.24,
      cb_person_default_on_file: 'N',
      cb_person_cred_hist_length: 6,
      cibil_score: 710,
    },
  },
];
