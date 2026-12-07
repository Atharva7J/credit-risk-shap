"""
simulate_bureau_score.py
========================

Generates synthetic bureau credit scores (CIBIL-style) for prototype
experimentation and reliability workflow testing.

IMPORTANT AUDIT & RESEARCH DISCLAIMERS:
1. SYNTHETIC PROXY:
   These scores are synthetically generated for prototype experimentation
   and do NOT represent actual TransUnion CIBIL data or any licensed credit
   bureau records. It must NOT be described as real bureau integration.

2. DERIVED FROM EXISTING FEATURES:
   The score is an engineered proxy derived as a weighted linear combination
   of 5 existing features (cb_person_default_on_file, loan_grade, loan_int_rate,
   loan_percent_income, cb_person_cred_hist_length) plus Gaussian noise (R² = 0.8245).

3. NO PREDICTIVE IMPROVEMENT CLAIMED:
   Empirical audit confirms this synthetic feature does NOT provide measurable
   predictive improvement on this dataset (Model A without CIBIL achieves F1 = 0.8438
   vs Model B with CIBIL at F1 = 0.8406 under identical thresholding). The feature
   is retained strictly for pipeline architecture completeness, reliability scoring,
   and perturbation analysis.

Configuration:
    USE_SIMULATED_BUREAU_SCORE = True   (set False when real data is available)

Score Range:
    300–900 (matching standard Indian bureau score scale)
"""

import numpy as np
import pandas as pd

# ── Configuration ───────────────────────────────────────────────────
USE_SIMULATED_BUREAU_SCORE = True  # Set False when real bureau data is available
CIBIL_MIN = 300
CIBIL_MAX = 900
RANDOM_SEED = 42
# ────────────────────────────────────────────────────────────────────


def simulate_bureau_score(df: pd.DataFrame, random_seed: int = RANDOM_SEED) -> pd.Series:
    """
    Generate synthetic CIBIL-style bureau scores based on existing features.

    The score is derived from a weighted combination of proxy indicators
    that are correlated with creditworthiness:

    1. cb_person_default_on_file: Prior default history (strongest signal)
       - 'Y' → large negative impact on score
       - 'N' → positive impact on score

    2. loan_grade: Assigned credit grade (A=best, G=worst)
       - Mapped to a 0–6 scale, then inverted so A=high, G=low

    3. loan_int_rate: Interest rate (higher rate → lower creditworthiness)

    4. loan_percent_income: Debt-to-income proxy (higher → riskier)

    5. cb_person_cred_hist_length: Longer history → typically better score

    A Gaussian noise term is added to prevent perfect correlation with
    any single feature and to simulate real-world score variability.

    Parameters
    ----------
    df : pd.DataFrame
        The dataset containing the proxy features listed above.
    random_seed : int
        Seed for reproducibility of the noise term.

    Returns
    -------
    pd.Series
        Synthetic CIBIL scores, integer values in [300, 900].
    """
    rng = np.random.RandomState(random_seed)
    n = len(df)

    # ── Component 1: Default history ────────────────────────────────
    # 'Y' → 0, 'N' → 1   (no default is better)
    default_flag = (df['cb_person_default_on_file'] == 'N').astype(float)

    # ── Component 2: Loan grade ─────────────────────────────────────
    # Map A→6, B→5, C→4, D→3, E→2, F→1, G→0  then normalize to [0, 1]
    grade_map = {'A': 6, 'B': 5, 'C': 4, 'D': 3, 'E': 2, 'F': 1, 'G': 0}
    grade_score = df['loan_grade'].map(grade_map).fillna(3).astype(float) / 6.0

    # ── Component 3: Interest rate (inverted) ───────────────────────
    # Lower interest rate → better score
    # Normalize: typical range is ~5 to ~25
    int_rate = df['loan_int_rate'].fillna(df['loan_int_rate'].median())
    int_rate_norm = 1.0 - np.clip((int_rate - 5.0) / 20.0, 0, 1)

    # ── Component 4: Loan-to-income ratio (inverted) ────────────────
    # Lower ratio → better score
    lpi = df['loan_percent_income'].fillna(df['loan_percent_income'].median())
    lpi_norm = 1.0 - np.clip(lpi, 0, 1)

    # ── Component 5: Credit history length ──────────────────────────
    # Longer → better. Typical range 0–30+
    hist_len = df['cb_person_cred_hist_length'].fillna(
        df['cb_person_cred_hist_length'].median()
    )
    hist_norm = np.clip(hist_len / 30.0, 0, 1)

    # ── Weighted combination ────────────────────────────────────────
    # Weights reflect approximate relative importance
    raw_score = (
        0.30 * default_flag +    # Prior default is a strong signal
        0.25 * grade_score +     # Loan grade reflects assessed risk
        0.20 * int_rate_norm +   # Interest rate as a risk proxy
        0.15 * lpi_norm +        # Debt burden
        0.10 * hist_norm         # Credit history maturity
    )
    # raw_score is in [0, 1]

    # ── Add noise ───────────────────────────────────────────────────
    # Gaussian noise (std=0.08) prevents perfect correlation with
    # any single feature and simulates real-world variability
    noise = rng.normal(0, 0.08, size=n)
    raw_score_noisy = np.clip(raw_score + noise, 0, 1)

    # ── Scale to CIBIL range [300, 900] ─────────────────────────────
    cibil_scores = CIBIL_MIN + raw_score_noisy * (CIBIL_MAX - CIBIL_MIN)
    cibil_scores = np.clip(cibil_scores, CIBIL_MIN, CIBIL_MAX).astype(int)

    return pd.Series(cibil_scores, index=df.index, name='cibil_score')


def validate_cibil_score(score) -> dict:
    """
    Validate a single CIBIL score input.

    Parameters
    ----------
    score : any
        The score value to validate.

    Returns
    -------
    dict
        {'valid': bool, 'value': int or None, 'error': str or None}
    """
    if score is None:
        return {'valid': False, 'value': None, 'error': 'CIBIL score is required.'}

    try:
        score_val = int(float(score))
    except (ValueError, TypeError):
        return {
            'valid': False,
            'value': None,
            'error': f'CIBIL score must be a number. Got: {score}'
        }

    if score_val < CIBIL_MIN:
        return {
            'valid': False,
            'value': score_val,
            'error': f'CIBIL score must be at least {CIBIL_MIN}. Got: {score_val}'
        }

    if score_val > CIBIL_MAX:
        return {
            'valid': False,
            'value': score_val,
            'error': f'CIBIL score must be at most {CIBIL_MAX}. Got: {score_val}'
        }

    return {'valid': True, 'value': score_val, 'error': None}


# ── Quick self-test ─────────────────────────────────────────────────
if __name__ == '__main__':
    print("="*60)
    print("Bureau Score Simulation — Self Test")
    print("="*60)

    # Create a small test dataframe
    test_df = pd.DataFrame({
        'cb_person_default_on_file': ['N', 'N', 'Y', 'Y', 'N'],
        'loan_grade': ['A', 'B', 'D', 'F', 'C'],
        'loan_int_rate': [6.0, 10.0, 15.0, 22.0, 12.0],
        'loan_percent_income': [0.1, 0.2, 0.5, 0.8, 0.3],
        'cb_person_cred_hist_length': [15, 10, 3, 2, 8],
    })

    scores = simulate_bureau_score(test_df)
    print("\nTest profiles and simulated scores:")
    for i, row in test_df.iterrows():
        print(f"  Grade={row['loan_grade']}, Default={row['cb_person_default_on_file']}, "
              f"Rate={row['loan_int_rate']:.1f}%, LPI={row['loan_percent_income']:.2f} "
              f"-> CIBIL: {scores.iloc[i]}")

    print("\nValidation tests:")
    for val in [750, 250, 950, None, 'abc', 300, 900]:
        result = validate_cibil_score(val)
        status = "PASS" if result['valid'] else "FAIL"
        print(f"  {str(val):>6s} -> {status}: {result['error'] or 'OK'}")
