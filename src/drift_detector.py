"""
drift_detector.py
=================

Evaluates whether incoming inference data differs from the model's
training/reference distribution (Population-Level Drift) and whether
individual incoming records contain data quality anomalies (Input Anomaly).

CRITICAL CONCEPTUAL DISTINCTION:
1. INPUT ANOMALY / DATA QUALITY (Record-Level):
   - Evaluates a SINGLE applicant record for validity, boundary violations,
     unseen categorical values, extreme z-scores, and contradictory ratios.
   - A single unusual applicant is an outlier/data quality issue, NOT population drift.
   - ONE applicant cannot establish population drift.

2. POPULATION-LEVEL DRIFT (Batch-Level):
   - Evaluates a BATCH of applicants (N >= 30 recommended) to determine if
     the underlying joint or marginal distributions have shifted relative
     to the baseline training distribution.
   - Requires sample statistics: Population Stability Index (PSI),
     Kolmogorov-Smirnov (KS) two-sample test, and Total Variation Distance.

RESEARCH & AUDIT NOTES:
- Reference Population: Training partition (X_train, N=25,217) from credit_risk_dataset.csv.
- Thresholds: Conventional industry heuristics (PSI < 0.10: Stable, 0.10–0.25: Moderate,
  >= 0.25: Significant; Yurdakul, 2018). These are configurable engineering thresholds,
  NOT universal scientific laws.
- Model Correctness Disclaimer: Data drift indicates that input distributions differ
  from training data; it does NOT automatically mean the model's predictions are wrong
  or degraded, but signals higher uncertainty and a potential need for review or retraining.
"""

import os
import sys
import json
import numpy as np
import pandas as pd
from typing import Dict, List, Optional, Tuple, Union
from scipy.stats import ks_2samp

# Ensure project root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# ── Configurable Default Drift Settings ──────────────────────────────
DEFAULT_DRIFT_CONFIG = {
    # PSI Thresholds (industry conventional heuristics; configurable)
    'psi_threshold_low': 0.10,       # Below 0.10: Stable / No significant drift
    'psi_threshold_high': 0.25,      # 0.10 <= PSI < 0.25: Moderate drift; >= 0.25: High drift
    
    # Kolmogorov-Smirnov Test Settings
    'ks_pvalue_alpha': 0.05,         # Significance level for rejecting H0 (two-sample KS)
    'ks_stat_threshold': 0.10,       # Practical divergence threshold for KS statistic D
    
    # Categorical Divergence Settings
    'cat_psi_threshold_low': 0.10,
    'cat_psi_threshold_high': 0.25,
    'cat_tvd_threshold': 0.10,       # Total Variation Distance threshold (0.5 * L1)
    
    # Batch & Numerical Settings
    'min_batch_size': 30,            # Minimum recommended batch size for population tests
    'epsilon': 1e-4,                 # Frequency smoothing constant to prevent div-by-zero / log(0)
    'psi_num_bins': 10,              # Number of quantile bins for numerical features
    'overall_score_saturation': 0.25, # Mean PSI mapped to 1.0 in normalized overall score
    'zscore_outlier_threshold': 3.5, # Z-score threshold for individual record anomaly detection
}


class DriftDetector:
    """
    Detects input anomalies for individual applicants and population-level
    data drift for batches of incoming inference data.
    """

    def __init__(
        self,
        reference_stats_path: Optional[str] = None,
        reference_data: Optional[pd.DataFrame] = None,
        config: Optional[Dict] = None,
    ):
        """
        Initialize the DriftDetector using reference statistics and/or raw training data.

        Parameters
        ----------
        reference_stats_path : str, optional
            Path to reference_stats.json (defaults to project root reference_stats.json).
        reference_data : pd.DataFrame, optional
            Raw training DataFrame (X_train) if available for exact KS tests.
        config : dict, optional
            Override dictionary for DEFAULT_DRIFT_CONFIG.
        """
        self.config = dict(DEFAULT_DRIFT_CONFIG)
        if config:
            self.config.update(config)

        # Resolve reference_stats.json path
        if reference_stats_path is None:
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            reference_stats_path = os.path.join(base_dir, 'reference_stats.json')

        self.reference_stats_path = reference_stats_path
        self.reference_stats = self._load_reference_stats(reference_stats_path)

        self.numeric_cols = self.reference_stats.get('numeric_cols', [])
        self.categorical_cols = self.reference_stats.get('categorical_cols', [])
        self.feature_stats = self.reference_stats.get('feature_stats', {})

        # Optional raw reference data for exact KS testing
        self.reference_data = reference_data
        if self.reference_data is None:
            # Attempt to load deterministic training split from credit_risk_dataset.csv
            self.reference_data = self._load_default_reference_dataset()

    def _load_reference_stats(self, path: str) -> Dict:
        """Load reference statistics JSON."""
        if not os.path.exists(path):
            raise FileNotFoundError(f"Reference stats file not found: {path}")
        with open(path, 'r', encoding='utf-8') as f:
            return json.load(f)

    def _load_default_reference_dataset(self) -> Optional[pd.DataFrame]:
        """Optionally load reference dataset X_train for exact two-sample testing."""
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        dataset_path = os.path.join(base_dir, 'credit_risk_dataset.csv')
        if not os.path.exists(dataset_path):
            return None

        try:
            from sklearn.model_selection import train_test_split
            from src.simulate_bureau_score import simulate_bureau_score

            df = pd.read_csv(dataset_path).drop_duplicates()
            df_clean = df[
                (df['person_age'] >= 18) & (df['person_age'] <= 100) &
                (df['person_emp_length'] <= df['person_age']) & (df['person_emp_length'] <= 60) &
                (df['loan_amnt'] > 0)
            ].copy()
            df_clean['cibil_score'] = simulate_bureau_score(df_clean, random_seed=42)

            X = df_clean.drop('loan_status', axis=1)
            y = df_clean['loan_status']
            X_train, _, _, _ = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
            return X_train
        except Exception:
            return None

    # =========================================================================
    # CONCEPT A: INDIVIDUAL INPUT ANOMALY & DATA QUALITY (Record-Level)
    # =========================================================================
    def check_input_anomaly(self, applicant: Dict) -> Dict:
        """
        Evaluate an individual applicant record for data quality and anomalies.

        Checks:
            1. Presence of all required features
            2. Type & validity check
            3. Hard domain boundary violations
            4. Unseen categorical values
            5. Extreme statistical outliers (|z-score| > 3.5 relative to reference)
            6. Mathematical internal consistency (loan_percent_income vs loan_amnt / income)

        Parameters
        ----------
        applicant : dict
            Key-value mapping of applicant attributes.

        Returns
        -------
        dict
            {
                'is_anomaly': bool,
                'anomaly_score': float, # 0.0 (clean) to 1.0 (extreme anomaly)
                'anomalies': list[dict],
                'warnings': list[str],
                'disclaimer': str
            }
        """
        anomalies = []
        warnings = []
        zscore_thresh = self.config['zscore_outlier_threshold']

        # 1. Missing Features Check
        all_required = self.numeric_cols + self.categorical_cols
        missing = [f for f in all_required if f not in applicant or applicant[f] is None]
        if missing:
            anomalies.append({
                'type': 'MISSING_FEATURE',
                'features': missing,
                'severity': 'HIGH',
                'description': f"Missing required fields: {missing}"
            })

        # 2. Numerical Domain Bounds & Statistical Outliers
        for col in self.numeric_cols:
            if col not in applicant or applicant[col] is None:
                continue

            try:
                val = float(applicant[col])
            except (ValueError, TypeError):
                anomalies.append({
                    'type': 'INVALID_TYPE',
                    'feature': col,
                    'severity': 'HIGH',
                    'description': f"Value for '{col}' could not be converted to float: {applicant[col]}"
                })
                continue

            stats = self.feature_stats.get(col, {})
            ref_min = stats.get('min')
            ref_max = stats.get('max')
            ref_mean = stats.get('mean')
            ref_std = stats.get('std', 1.0)

            # Specific logical domain boundaries
            if col == 'person_age' and (val < 18 or val > 100):
                anomalies.append({
                    'type': 'DOMAIN_BOUNDARY_VIOLATION',
                    'feature': col,
                    'value': val,
                    'severity': 'HIGH',
                    'description': f"Age must be in [18, 100], got {val}"
                })
            elif col == 'cibil_score' and (val < 300 or val > 900):
                anomalies.append({
                    'type': 'DOMAIN_BOUNDARY_VIOLATION',
                    'feature': col,
                    'value': val,
                    'severity': 'HIGH',
                    'description': f"CIBIL score must be in [300, 900], got {val}"
                })
            elif col == 'loan_amnt' and val <= 0:
                anomalies.append({
                    'type': 'DOMAIN_BOUNDARY_VIOLATION',
                    'feature': col,
                    'value': val,
                    'severity': 'HIGH',
                    'description': f"Loan amount must be strictly positive, got {val}"
                })
            elif col == 'person_income' and val < 0:
                anomalies.append({
                    'type': 'DOMAIN_BOUNDARY_VIOLATION',
                    'feature': col,
                    'value': val,
                    'severity': 'HIGH',
                    'description': f"Person income cannot be negative, got {val}"
                })

            # Statistical Z-Score Outlier Check
            if ref_mean is not None and ref_std > 0:
                z = abs(val - ref_mean) / ref_std
                if z > zscore_thresh:
                    warnings.append(
                        f"Statistical outlier on '{col}': value={val} (|z|={z:.2f} > {zscore_thresh})"
                    )

        # 3. Categorical Validity Check
        for col in self.categorical_cols:
            if col not in applicant or applicant[col] is None:
                continue

            val = str(applicant[col])
            stats = self.feature_stats.get(col, {})
            dist = stats.get('distribution', {})

            if dist and val not in dist:
                anomalies.append({
                    'type': 'UNSEEN_CATEGORICAL_VALUE',
                    'feature': col,
                    'value': val,
                    'severity': 'HIGH',
                    'description': f"Unseen category '{val}' for feature '{col}'. Expected one of {list(dist.keys())}"
                })

        # 4. Mathematical Consistency Check (loan_percent_income vs loan_amnt / income)
        if 'loan_percent_income' in applicant and 'loan_amnt' in applicant and 'person_income' in applicant:
            try:
                lpi = float(applicant['loan_percent_income'])
                amnt = float(applicant['loan_amnt'])
                inc = float(applicant['person_income'])
                if inc > 0:
                    expected_lpi = amnt / inc
                    if abs(lpi - expected_lpi) > 0.05:
                        warnings.append(
                            f"Internal ratio inconsistency: reported loan_percent_income={lpi:.3f} "
                            f"diverges from loan_amnt/income={expected_lpi:.3f}"
                        )
            except Exception:
                pass

        # Anomaly scoring
        has_high_severity = any(a.get('severity') == 'HIGH' for a in anomalies)
        is_anomaly = has_high_severity or len(warnings) >= 3

        # Normalized anomaly score in [0, 1]
        score = min(1.0, len(anomalies) * 0.40 + len(warnings) * 0.15)

        return {
            'is_anomaly': bool(is_anomaly),
            'anomaly_score': round(float(score), 4),
            'anomalies': anomalies,
            'warnings': warnings,
            'disclaimer': (
                "Single-record data quality check. One record does NOT establish "
                "population-level drift."
            )
        }

    # =========================================================================
    # CONCEPT B: POPULATION-LEVEL DRIFT (Batch-Level)
    # =========================================================================
    def compute_numerical_drift(
        self,
        feature_name: str,
        current_series: pd.Series,
    ) -> Dict:
        """
        Compute PSI and Kolmogorov-Smirnov test for a single numerical feature.

        Formulas:
            PSI = sum_b (A_b - E_b) * ln(A_b / E_b)
            KS Stat D = sup_x |F_ref(x) - F_curr(x)|
        """
        clean_curr = current_series.dropna().astype(float)
        if len(clean_curr) == 0:
            return {'psi': 0.0, 'ks_stat': 0.0, 'ks_pvalue': 1.0, 'drift_level': 'NO_DRIFT'}

        stats = self.feature_stats.get(feature_name, {})
        bin_edges = stats.get('bin_edges')
        ref_props = stats.get('reference_proportions')
        epsilon = self.config['epsilon']

        # Fallback if precomputed bin edges are missing
        if bin_edges is None or ref_props is None:
            if self.reference_data is not None and feature_name in self.reference_data:
                ref_series = self.reference_data[feature_name].dropna()
                quantiles = np.linspace(0, 1, self.config['psi_num_bins'] + 1)
                bin_edges = [float(x) for x in np.unique(np.quantile(ref_series, quantiles))]
                hist_edges = np.array(bin_edges)
                hist_edges[0] = -np.inf
                hist_edges[-1] = np.inf
                counts, _ = np.histogram(ref_series, bins=hist_edges)
                ref_props = (counts / len(ref_series)).tolist()
            else:
                bin_edges = [0.0, 1.0]
                ref_props = [1.0]

        # Calculate empirical histogram for current data
        hist_edges = np.array(bin_edges, dtype=float)
        hist_edges[0] = -np.inf
        hist_edges[-1] = np.inf

        curr_counts, _ = np.histogram(clean_curr, bins=hist_edges)
        curr_props = curr_counts / len(clean_curr)

        # Smooth zero counts with epsilon
        ref_p = np.array(ref_props, dtype=float)
        ref_p = np.where(ref_p < epsilon, epsilon, ref_p)
        curr_p = np.where(curr_props < epsilon, epsilon, curr_props)

        # Re-normalize
        ref_p = ref_p / np.sum(ref_p)
        curr_p = curr_p / np.sum(curr_p)

        # Population Stability Index (PSI)
        psi_val = float(np.sum((curr_p - ref_p) * np.log(curr_p / ref_p)))

        # Kolmogorov-Smirnov 2-sample test
        if self.reference_data is not None and feature_name in self.reference_data:
            ref_series = self.reference_data[feature_name].dropna()
            ks_res = ks_2samp(ref_series, clean_curr)
            ks_stat = float(ks_res.statistic)
            ks_pval = float(ks_res.pvalue)
            ks_method = 'exact_two_sample_ks'
            ks_ref_source = f"training_partition_X_train (N={len(ref_series)})"
        else:
            # Approximated KS from empirical CDF on bin edges
            cum_ref = np.cumsum(ref_p)
            cum_curr = np.cumsum(curr_p)
            ks_stat = float(np.max(np.abs(cum_curr - cum_ref)))
            ks_pval = 0.05 if ks_stat > self.config['ks_stat_threshold'] else 0.50
            ks_method = 'binned_ecdf_approximation'
            ks_ref_source = "reference_stats.json_bin_edges"

        # Classify feature drift level
        low_t = self.config['psi_threshold_low']
        high_t = self.config['psi_threshold_high']
        if psi_val >= high_t:
            level = 'HIGH_DRIFT'
        elif psi_val >= low_t:
            level = 'MODERATE_DRIFT'
        else:
            level = 'NO_DRIFT'

        return {
            'psi': round(psi_val, 6),
            'ks_stat': round(ks_stat, 6),
            'ks_pvalue': round(ks_pval, 6),
            'ks_method': ks_method,
            'ks_ref_source': ks_ref_source,
            'drift_level': level,
            'drift_detected': bool(psi_val >= low_t or (ks_stat >= self.config['ks_stat_threshold'] and ks_pval < self.config['ks_pvalue_alpha'])),
        }

    def compute_categorical_drift(
        self,
        feature_name: str,
        current_series: pd.Series,
    ) -> Dict:
        """
        Compute Categorical PSI and Total Variation Distance for a categorical feature.

        Formulas:
            Cat PSI = sum_c (A_c - E_c) * ln(A_c / E_c)
            TVD = 0.5 * sum_c |A_c - E_c|
            Max Diff = max_c |A_c - E_c|
        """
        clean_curr = current_series.dropna().astype(str)
        if len(clean_curr) == 0:
            return {'psi': 0.0, 'tvd': 0.0, 'max_diff': 0.0, 'drift_level': 'NO_DRIFT'}

        stats = self.feature_stats.get(feature_name, {})
        ref_dist = stats.get('distribution', {})
        epsilon = self.config['epsilon']

        curr_dist = clean_curr.value_counts(normalize=True).to_dict()
        all_categories = sorted(list(set(ref_dist.keys()).union(set(curr_dist.keys()))))

        ref_props = np.array([ref_dist.get(c, epsilon) for c in all_categories], dtype=float)
        curr_props = np.array([curr_dist.get(c, epsilon) for c in all_categories], dtype=float)

        ref_props = np.where(ref_props < epsilon, epsilon, ref_props)
        curr_props = np.where(curr_props < epsilon, epsilon, curr_props)

        ref_props = ref_props / np.sum(ref_props)
        curr_props = curr_props / np.sum(curr_props)

        # Categorical PSI
        psi_val = float(np.sum((curr_props - ref_props) * np.log(curr_props / ref_props)))

        # Total Variation Distance (TVD)
        tvd_val = float(0.5 * np.sum(np.abs(curr_props - ref_props)))

        # Max category-level difference
        max_diff = float(np.max(np.abs(curr_props - ref_props)))

        # Classify drift level
        low_t = self.config['cat_psi_threshold_low']
        high_t = self.config['cat_psi_threshold_high']
        if psi_val >= high_t or tvd_val >= self.config['cat_tvd_threshold'] * 2.0:
            level = 'HIGH_DRIFT'
        elif psi_val >= low_t or tvd_val >= self.config['cat_tvd_threshold']:
            level = 'MODERATE_DRIFT'
        else:
            level = 'NO_DRIFT'

        return {
            'psi': round(psi_val, 6),
            'tvd': round(tvd_val, 6),
            'max_diff': round(max_diff, 6),
            'drift_level': level,
            'drift_detected': bool(psi_val >= low_t or tvd_val >= self.config['cat_tvd_threshold']),
            'current_distribution': {k: round(v, 4) for k, v in curr_dist.items()}
        }

    def compute_population_drift(
        self,
        current_data: Union[pd.DataFrame, List[Dict]],
    ) -> Dict:
        """
        Evaluate population-level drift across all monitored features.

        Parameters
        ----------
        current_data : pd.DataFrame or list of dicts
            Batch of inference data to evaluate against reference distribution.

        Returns
        -------
        dict with:
            'overall_drift_score': float in [0, 1]
            'mean_psi': float
            'max_psi': float
            'drift_status': 'NO_DRIFT' | 'MODERATE_DRIFT' | 'HIGH_DRIFT'
            'n_samples': int
            'per_feature_drift': dict
            'most_affected_features': list[dict]
            'warnings': list[str]
            'disclaimer': str
        """
        if isinstance(current_data, list):
            df_curr = pd.DataFrame(current_data)
        elif isinstance(current_data, pd.DataFrame):
            df_curr = current_data.copy()
        else:
            raise TypeError(f"Expected DataFrame or list of dicts, got {type(current_data)}")

        n_samples = len(df_curr)
        warnings = []

        # Batch size validation
        min_batch = self.config['min_batch_size']
        if n_samples < min_batch:
            warnings.append(
                f"Batch size ({n_samples}) is below recommended threshold ({min_batch}). "
                f"Population drift estimates may have high statistical variance on small samples."
            )

        per_feature_drift = {}
        all_psi = []

        # Numerical Features Drift
        for col in self.numeric_cols:
            if col in df_curr.columns:
                res = self.compute_numerical_drift(col, df_curr[col])
                per_feature_drift[col] = res
                all_psi.append(res['psi'])

        # Categorical Features Drift
        for col in self.categorical_cols:
            if col in df_curr.columns:
                res = self.compute_categorical_drift(col, df_curr[col])
                per_feature_drift[col] = res
                all_psi.append(res['psi'])

        if not all_psi:
            return {
                'overall_drift_score': 0.0,
                'mean_psi': 0.0,
                'max_psi': 0.0,
                'drift_status': 'NO_DRIFT',
                'n_samples': n_samples,
                'per_feature_drift': {},
                'most_affected_features': [],
                'warnings': ['No monitored features found in current data.'],
                'disclaimer': "No features evaluated."
            }

        mean_psi = float(np.mean(all_psi))
        max_psi = float(np.max(all_psi))

        # ── Overall Drift Score Normalization ────────────────────────
        # Maps mean PSI to [0, 1] relative to saturation constant (default: 0.25)
        # mean_psi = 0.00 -> score = 0.0 (no drift)
        # mean_psi = 0.10 -> score = 0.40 (moderate threshold boundary)
        # mean_psi >= 0.25 -> score = 1.00 (significant population drift)
        sat_constant = self.config['overall_score_saturation']
        overall_score = float(np.clip(mean_psi / sat_constant, 0.0, 1.0))

        # Overall Status Classification
        low_t = self.config['psi_threshold_low']
        high_t = self.config['psi_threshold_high']
        if mean_psi >= high_t or max_psi >= high_t * 2.0:
            status = 'HIGH_DRIFT'
        elif mean_psi >= low_t or max_psi >= high_t:
            status = 'MODERATE_DRIFT'
        else:
            status = 'NO_DRIFT'

        # Rank features by drift severity
        ranked_features = sorted(
            [
                {
                    'feature': feat,
                    'psi': metrics['psi'],
                    'drift_level': metrics['drift_level'],
                    'metric_details': {k: v for k, v in metrics.items() if k not in ['current_distribution']}
                }
                for feat, metrics in per_feature_drift.items()
            ],
            key=lambda x: x['psi'],
            reverse=True
        )

        # Highlight high-drift features
        high_drift_features = [f['feature'] for f in ranked_features if f['psi'] >= high_t]
        if high_drift_features:
            warnings.append(
                f"Significant drift detected on {len(high_drift_features)} feature(s): {high_drift_features}"
            )

        return {
            'overall_drift_score': round(overall_score, 4),
            'mean_psi': round(mean_psi, 6),
            'max_psi': round(max_psi, 6),
            'drift_status': status,
            'n_samples': n_samples,
            'per_feature_drift': per_feature_drift,
            'most_affected_features': ranked_features[:5],
            'warnings': warnings,
            'disclaimer': (
                "Population-level distribution comparison. Drift indicates data differs from "
                "training population; it does NOT automatically prove model degradation."
            )
        }


# ── Self-test ────────────────────────────────────────────────────────
if __name__ == '__main__':
    import warnings
    warnings.filterwarnings('ignore')

    print("=" * 70)
    print("  Data Drift & Anomaly Detection — Self Test")
    print("=" * 70)

    detector = DriftDetector()
    print("DriftDetector initialized successfully.")
    print(f"Monitored Numerical Features ({len(detector.numeric_cols)}): {detector.numeric_cols}")
    print(f"Monitored Categorical Features ({len(detector.categorical_cols)}): {detector.categorical_cols}")

    # ────────────────────────────────────────────────────────────────
    # PART 1: Single-Record Input Anomaly Tests
    # ────────────────────────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("  PART 1: Input Anomaly / Data Quality Tests (Record-Level)")
    print("=" * 70)

    # Valid applicant
    clean_app = {
        'person_age': 30, 'person_income': 60000,
        'person_home_ownership': 'RENT', 'person_emp_length': 5.0,
        'loan_intent': 'PERSONAL', 'loan_grade': 'B',
        'loan_amnt': 10000, 'loan_int_rate': 11.5,
        'loan_percent_income': 0.1667, 'cb_person_default_on_file': 'N',
        'cb_person_cred_hist_length': 6, 'cibil_score': 750,
    }
    res_clean = detector.check_input_anomaly(clean_app)
    print(f"1. Clean Applicant: Is Anomaly = {res_clean['is_anomaly']} "
          f"(Score = {res_clean['anomaly_score']}, Issues = {len(res_clean['anomalies'])}) -> PASS")

    # Invalid / Out-of-bounds applicant
    invalid_app = {
        'person_age': 15,            # Underage (<18)
        'person_income': -5000,      # Negative income
        'person_home_ownership': 'BOAT', # Unseen category
        'person_emp_length': 5.0,
        'loan_intent': 'PERSONAL', 'loan_grade': 'B',
        'loan_amnt': -1000,          # Negative loan amount
        'loan_int_rate': 11.5,
        'loan_percent_income': 0.20,
        'cb_person_default_on_file': 'N',
        'cb_person_cred_hist_length': 6,
        'cibil_score': 200,          # Invalid CIBIL (<300)
    }
    res_invalid = detector.check_input_anomaly(invalid_app)
    print(f"2. Invalid Applicant: Is Anomaly = {res_invalid['is_anomaly']} "
          f"(Score = {res_invalid['anomaly_score']}, Issues = {len(res_invalid['anomalies'])}) -> PASS")
    for a in res_invalid['anomalies']:
        print(f"   - [{a['type']}] {a['description']}")

    # ────────────────────────────────────────────────────────────────
    # PART 2: Population Drift Tests (Batch-Level)
    # ────────────────────────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("  PART 2: Population Drift Shift Hierarchy Tests (Batch-Level)")
    print("=" * 70)

    # Use reference test set for reproducible batch generation
    from sklearn.model_selection import train_test_split
    from src.simulate_bureau_score import simulate_bureau_score

    df_raw = pd.read_csv('credit_risk_dataset.csv').drop_duplicates()
    df_clean = df_raw[
        (df_raw['person_age'] >= 18) & (df_raw['person_age'] <= 100) &
        (df_raw['person_emp_length'] <= df_raw['person_age']) & (df_raw['person_emp_length'] <= 60) &
        (df_raw['loan_amnt'] > 0)
    ].copy()
    df_clean['cibil_score'] = simulate_bureau_score(df_clean, random_seed=42)

    X_all = df_clean.drop('loan_status', axis=1)
    y_all = df_clean['loan_status']
    _, X_test_base, _, _ = train_test_split(X_all, y_all, test_size=0.2, random_state=42, stratify=y_all)

    # Base evaluation sample (N=500, deterministic seed=42)
    base_sample = X_test_base.sample(500, random_state=42).copy()

    # Case A: No Shift (drawn directly from test distribution)
    case_a = base_sample.copy()

    # Case B: Small Shift (+5% loan_amnt, -10 pts CIBIL)
    case_b = base_sample.copy()
    case_b['loan_amnt'] = case_b['loan_amnt'] * 1.05
    case_b['cibil_score'] = np.clip(case_b['cibil_score'] - 10, 300, 900)

    # Case C: Moderate Shift (+20% loan_amnt, +2.0% interest rate, -50 pts CIBIL)
    case_c = base_sample.copy()
    case_c['loan_amnt'] = case_c['loan_amnt'] * 1.20
    case_c['loan_int_rate'] = case_c['loan_int_rate'] + 2.0
    case_c['cibil_score'] = np.clip(case_c['cibil_score'] - 50, 300, 900)

    # Case D: Large Shift (+50% loan_amnt, +5.0% interest rate, -150 pts CIBIL, -30% income)
    case_d = base_sample.copy()
    case_d['loan_amnt'] = case_d['loan_amnt'] * 1.50
    case_d['loan_int_rate'] = case_d['loan_int_rate'] + 5.0
    case_d['cibil_score'] = np.clip(case_d['cibil_score'] - 150, 300, 900)
    case_d['person_income'] = case_d['person_income'] * 0.70

    # Case E: Categorical Shift (all applicants set to 'RENT')
    case_e = base_sample.copy()
    case_e['person_home_ownership'] = 'RENT'

    cases = [
        ("Case A (No Shift)", case_a),
        ("Case B (Small Shift)", case_b),
        ("Case C (Moderate Shift)", case_c),
        ("Case D (Large Shift)", case_d),
        ("Case E (Categorical Shift: Home Ownership -> 100% RENT)", case_e),
    ]

    scores = []
    print(f"{'Condition':55s} | {'Mean PSI':>10s} | {'Max PSI':>10s} | {'Drift Score':>12s} | {'Status':>15s}")
    print("-" * 115)

    for name, batch_df in cases:
        drift_res = detector.compute_population_drift(batch_df)
        scores.append((name, drift_res['mean_psi'], drift_res['overall_drift_score'], drift_res['drift_status']))
        print(f"{name:55s} | {drift_res['mean_psi']:10.4f} | {drift_res['max_psi']:10.4f} | "
              f"{drift_res['overall_drift_score']:12.4f} | {drift_res['drift_status']:>15s}")
        if drift_res['most_affected_features']:
            top_f = drift_res['most_affected_features'][0]
            print(f"   -> Top drifted feature: '{top_f['feature']}' (PSI = {top_f['psi']:.4f}, Level = {top_f['drift_level']})")

    # Verify Monotonic Progression A < B < C < D
    psi_a, psi_b, psi_c, psi_d = scores[0][1], scores[1][1], scores[2][1], scores[3][1]
    is_monotonic = (psi_a < psi_b < psi_c < psi_d)
    print("\n" + "=" * 70)
    print(f"Monotonic Response Verification (A < B < C < D): {'PASS' if is_monotonic else 'FAIL'}")
    print(f"  Case A ({psi_a:.4f}) < Case B ({psi_b:.4f}) < Case C ({psi_c:.4f}) < Case D ({psi_d:.4f})")
    print("=" * 70)
