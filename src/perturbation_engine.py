"""
perturbation_engine.py
======================

Generates controlled, realistic perturbations of applicant input data
to test how sensitive the model's prediction and explanation are to
small valid changes.

Purpose:
    If a model's prediction changes significantly when income shifts by
    ±2%, that prediction is less "stable" and may warrant human review.
    This engine creates those controlled variations systematically.

How it works:
    1. For each numerical feature, apply small percentage-based changes
       (e.g., ±1%, ±2%, ±3%) to create realistic "nearby" applicants.
    2. Categorical features are NOT perturbed by default (changing
       "RENT" → "OWN" is not a small perturbation — it's a different
       living situation entirely).
    3. All perturbations respect domain-valid ranges (e.g., CIBIL
       stays in [300, 900], age stays in [18, 100]).
    4. A random noise component makes each perturbation unique,
       rather than just grid points.

Reproducibility:
    All perturbations are seeded via RANDOM_SEED for reproducibility.

Configuration:
    N_PERTURBATIONS         — number of perturbed copies to generate
    PERTURBATION_PERCENTAGE — maximum % change applied to each feature
    RANDOM_SEED             — seed for reproducibility
"""

import numpy as np
import pandas as pd
from typing import Dict, List, Optional, Union


# ── Configuration ───────────────────────────────────────────────────
N_PERTURBATIONS = 20           # Number of perturbed versions to generate
PERTURBATION_PERCENTAGE = 0.03  # Maximum perturbation: ±3%
RANDOM_SEED = 42
# ────────────────────────────────────────────────────────────────────

# Domain-valid ranges for each numerical feature.
# These prevent perturbations from creating impossible values
# (e.g., negative age, CIBIL score of 1500).
FEATURE_BOUNDS = {
    'person_age':                {'min': 18,   'max': 100,  'dtype': int},
    'person_income':             {'min': 0,    'max': None, 'dtype': float},
    'person_emp_length':         {'min': 0,    'max': 60,   'dtype': float},
    'loan_amnt':                 {'min': 1,    'max': None, 'dtype': float},
    'loan_int_rate':             {'min': 0,    'max': 40,   'dtype': float},
    'loan_percent_income':       {'min': 0,    'max': 1,    'dtype': float},
    'cb_person_cred_hist_length': {'min': 0,   'max': 60,   'dtype': int},
    'cibil_score':               {'min': 300,  'max': 900,  'dtype': int},
}

# Features that should NOT be perturbed
# (categorical features + any feature you want to hold constant)
CATEGORICAL_FEATURES = [
    'person_home_ownership',
    'loan_intent',
    'loan_grade',
    'cb_person_default_on_file',
]


def generate_perturbations(
    applicant: Dict,
    n_perturbations: int = N_PERTURBATIONS,
    perturbation_pct: float = PERTURBATION_PERCENTAGE,
    random_seed: int = RANDOM_SEED,
    feature_bounds: Optional[Dict] = None,
    exclude_features: Optional[List[str]] = None,
) -> pd.DataFrame:
    """
    Generate controlled perturbations of a single applicant's data.

    For each perturbation, every numerical feature is independently
    shifted by a random amount drawn from:

        Uniform(-perturbation_pct, +perturbation_pct) * original_value

    The result is clipped to domain-valid bounds and rounded to the
    appropriate dtype (int features stay int).

    Parameters
    ----------
    applicant : dict
        Original applicant data as a dictionary.
        Example: {'person_age': 30, 'person_income': 60000, ...}

    n_perturbations : int
        Number of perturbed versions to generate (default: 20).

    perturbation_pct : float
        Maximum perturbation as a fraction (default: 0.03 = ±3%).

    random_seed : int
        Seed for reproducibility (default: 42).

    feature_bounds : dict, optional
        Override default FEATURE_BOUNDS. Maps feature name to
        {'min': ..., 'max': ..., 'dtype': ...}.

    exclude_features : list, optional
        Additional features to exclude from perturbation.

    Returns
    -------
    pd.DataFrame
        DataFrame with n_perturbations rows, each a perturbed version
        of the original applicant. Column order matches the input.
    """
    rng = np.random.RandomState(random_seed)
    bounds = feature_bounds or FEATURE_BOUNDS
    skip = set(CATEGORICAL_FEATURES)
    if exclude_features:
        skip.update(exclude_features)

    perturbations = []

    for _ in range(n_perturbations):
        perturbed = dict(applicant)  # shallow copy

        for feature, value in applicant.items():
            if feature in skip:
                continue  # don't perturb categorical features

            if feature not in bounds:
                continue  # unknown feature — leave unchanged

            # Maintain mathematical consistency: loan_percent_income is a deterministic ratio
            # (loan_amnt / person_income). If both constituent features are present, do not
            # independently perturb loan_percent_income with random noise.
            if feature == 'loan_percent_income' and 'loan_amnt' in applicant and 'person_income' in applicant:
                continue

            # Generate a random perturbation factor
            # Uniform in [-perturbation_pct, +perturbation_pct]
            factor = rng.uniform(-perturbation_pct, perturbation_pct)

            # Apply perturbation
            original_val = float(value)

            # For features that could be zero (e.g., emp_length=0),
            # use absolute perturbation based on a small default range
            if abs(original_val) < 1e-6:
                # Use a small absolute perturbation instead of percentage
                feat_bounds = bounds[feature]
                if feat_bounds.get('max') is not None:
                    abs_range = feat_bounds['max'] - feat_bounds['min']
                else:
                    abs_range = 1000  # fallback
                perturbed_val = original_val + factor * abs_range * 0.01
            else:
                perturbed_val = original_val * (1 + factor)

            # Clip to valid bounds
            feat_bounds = bounds[feature]
            if feat_bounds['min'] is not None:
                perturbed_val = max(perturbed_val, feat_bounds['min'])
            if feat_bounds['max'] is not None:
                perturbed_val = min(perturbed_val, feat_bounds['max'])

            # Round to correct dtype
            if feat_bounds['dtype'] == int:
                perturbed_val = int(round(perturbed_val))
            else:
                perturbed_val = round(perturbed_val, 6)

            perturbed[feature] = perturbed_val

        # Recalculate dependent ratio loan_percent_income to remain mathematically consistent
        if 'loan_percent_income' in applicant:
            if 'loan_amnt' in perturbed and 'person_income' in perturbed and perturbed['person_income'] > 0:
                calc_ratio = float(perturbed['loan_amnt']) / float(perturbed['person_income'])
                feat_bounds = bounds.get('loan_percent_income', {'min': 0.0, 'max': 1.0, 'dtype': float})
                if feat_bounds.get('min') is not None:
                    calc_ratio = max(calc_ratio, feat_bounds['min'])
                if feat_bounds.get('max') is not None:
                    calc_ratio = min(calc_ratio, feat_bounds['max'])
                perturbed['loan_percent_income'] = round(calc_ratio, 6)

        perturbations.append(perturbed)

    return pd.DataFrame(perturbations)


def get_perturbation_summary(
    original: Dict,
    perturbations_df: pd.DataFrame,
) -> Dict:
    """
    Summarize how much each feature was perturbed.

    Parameters
    ----------
    original : dict
        Original applicant data.
    perturbations_df : pd.DataFrame
        Generated perturbations.

    Returns
    -------
    dict
        For each numerical feature: min, max, mean, std of perturbed values,
        and the original value.
    """
    summary = {}
    for feature in FEATURE_BOUNDS:
        if feature not in original or feature not in perturbations_df.columns:
            continue

        orig_val = original[feature]
        perturbed_vals = perturbations_df[feature].values

        summary[feature] = {
            'original': orig_val,
            'perturbed_min': float(np.min(perturbed_vals)),
            'perturbed_max': float(np.max(perturbed_vals)),
            'perturbed_mean': float(np.mean(perturbed_vals)),
            'perturbed_std': float(np.std(perturbed_vals)),
            'n_unique': int(len(np.unique(perturbed_vals))),
        }

        # Calculate percentage change range
        if abs(float(orig_val)) > 1e-6:
            pct_min = (summary[feature]['perturbed_min'] - float(orig_val)) / float(orig_val) * 100
            pct_max = (summary[feature]['perturbed_max'] - float(orig_val)) / float(orig_val) * 100
            summary[feature]['pct_change_range'] = f"{pct_min:+.2f}% to {pct_max:+.2f}%"

    return summary


# ── Self-test ───────────────────────────────────────────────────────
if __name__ == '__main__':
    print("=" * 70)
    print("  Perturbation Engine — Self Test")
    print("=" * 70)

    # Sample applicant
    sample = {
        'person_age': 30,
        'person_income': 60000,
        'person_home_ownership': 'RENT',
        'person_emp_length': 5.0,
        'loan_intent': 'PERSONAL',
        'loan_grade': 'B',
        'loan_amnt': 10000,
        'loan_int_rate': 11.5,
        'loan_percent_income': 0.17,
        'cb_person_default_on_file': 'N',
        'cb_person_cred_hist_length': 6,
        'cibil_score': 750,
    }

    print(f"\nOriginal applicant: {sample}")

    # Generate perturbations
    perturbed_df = generate_perturbations(sample, n_perturbations=10)

    print(f"\nGenerated {len(perturbed_df)} perturbations.")
    print(f"\nFirst 3 perturbations:")
    print(perturbed_df.head(3).to_string())

    # Verify categorical features unchanged
    print(f"\nCategorical features unchanged:")
    for cat in CATEGORICAL_FEATURES:
        unique_vals = perturbed_df[cat].unique()
        print(f"  {cat}: {unique_vals} (all = '{sample[cat]}': "
              f"{'PASS' if len(unique_vals) == 1 and unique_vals[0] == sample[cat] else 'FAIL'})")

    # Verify bounds respected
    print(f"\nBounds check:")
    for feat, bounds in FEATURE_BOUNDS.items():
        if feat in perturbed_df.columns:
            vals = perturbed_df[feat]
            min_ok = bounds['min'] is None or vals.min() >= bounds['min']
            max_ok = bounds['max'] is None or vals.max() <= bounds['max']
            print(f"  {feat}: [{vals.min()}, {vals.max()}] "
                  f"bounds=[{bounds['min']}, {bounds['max']}] "
                  f"{'PASS' if min_ok and max_ok else 'FAIL'}")

    # Verify mathematical consistency of loan_percent_income
    calculated_ratios = perturbed_df['loan_amnt'] / perturbed_df['person_income']
    max_ratio_diff = (perturbed_df['loan_percent_income'] - calculated_ratios).abs().max()
    print(f"\nMathematical consistency check (loan_percent_income == loan_amnt / person_income):")
    print(f"  Max absolute difference: {max_ratio_diff:.8f} "
          f"{'PASS' if max_ratio_diff < 1e-4 else 'FAIL'}")

    # Summary
    print(f"\nPerturbation summary:")
    summary = get_perturbation_summary(sample, perturbed_df)
    for feat, stats in summary.items():
        pct = stats.get('pct_change_range', 'N/A')
        print(f"  {feat}: original={stats['original']}, "
              f"range=[{stats['perturbed_min']}, {stats['perturbed_max']}], "
              f"change={pct}")

    # Reproducibility test
    df1 = generate_perturbations(sample, n_perturbations=5, random_seed=42)
    df2 = generate_perturbations(sample, n_perturbations=5, random_seed=42)
    repro_ok = df1.equals(df2)
    print(f"\nReproducibility test (same seed -> same output): "
          f"{'PASS' if repro_ok else 'FAIL'}")
