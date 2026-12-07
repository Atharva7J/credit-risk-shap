"""
stability.py
============

Measures how stable a model's prediction is when the input is slightly
perturbed. If small realistic changes to an applicant's data cause large
swings in the predicted probability, that prediction is "unstable" and
may warrant additional human review.

How it works:
    1. Take the original applicant input
    2. Generate N controlled perturbations (via perturbation_engine)
    3. Run the model on every perturbation
    4. Collect all predicted probabilities
    5. Measure how much they vary

Key metric — Prediction Stability Score:
    Based on the coefficient of variation (std/mean) of the perturbed
    probabilities, inverted and clipped to [0, 1].

    stability = 1 - min(1, std(probs) / normalization_factor)

    Score of 1.0 = perfectly stable (no variation)
    Score of 0.0 = maximally unstable

    The normalization_factor scales the standard deviation relative to
    what would be "maximally unstable" (e.g., std of 0.25 across [0,1]).
"""

import os
import sys
import numpy as np
import pandas as pd
from typing import Dict, Optional

# Ensure project root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from src.perturbation_engine import generate_perturbations, N_PERTURBATIONS, PERTURBATION_PERCENTAGE, RANDOM_SEED


# ── Configuration ───────────────────────────────────────────────────
# The normalization factor determines what std counts as "maximally
# unstable". A std of 0.25 (half the range of [0,1]) is treated as
# the worst case. This is an engineering choice, not a universal constant.
STABILITY_NORMALIZATION_FACTOR = 0.25
# ────────────────────────────────────────────────────────────────────


def compute_prediction_stability(
    model,
    applicant: Dict,
    n_perturbations: int = N_PERTURBATIONS,
    perturbation_pct: float = PERTURBATION_PERCENTAGE,
    random_seed: int = RANDOM_SEED,
    normalization_factor: float = STABILITY_NORMALIZATION_FACTOR,
    decision_threshold: Optional[float] = None,
) -> Dict:
    """
    Compute prediction stability for a single applicant.

    Steps:
        1. Get the original prediction probability
        2. Generate controlled perturbations
        3. Get probabilities for all perturbations
        4. Calculate stability metrics

    Parameters
    ----------
    model : sklearn estimator
        Must have a .predict_proba() method.
    applicant : dict
        Original applicant data.
    n_perturbations : int
        Number of perturbations to generate.
    perturbation_pct : float
        Maximum perturbation percentage.
    random_seed : int
        Seed for reproducibility.
    normalization_factor : float
        Controls what std counts as "max instability" (default: 0.25).
    decision_threshold : float, optional
        Classification threshold used to calculate prediction consistency
        and distance from boundary (default: 0.5 if not provided).

    Returns
    -------
    dict
        {
            'original_probability': float,
            'perturbed_probabilities': list[float],
            'mean_probability': float,
            'std_probability': float,
            'min_probability': float,
            'max_probability': float,
            'probability_range': float,
            'prediction_stability_score': float,   # 0-1, higher=more stable
            'prediction_consistency': float,        # fraction with same class
            'decision_threshold': float,
            'distance_from_threshold': float,
            'n_perturbations': int,
            'perturbation_pct': float,
        }
    """
    # 1. Original prediction
    original_df = pd.DataFrame([applicant])
    original_prob = float(model.predict_proba(original_df)[:, 1][0])

    # 2. Generate perturbations
    perturbed_df = generate_perturbations(
        applicant,
        n_perturbations=n_perturbations,
        perturbation_pct=perturbation_pct,
        random_seed=random_seed,
    )

    # 3. Get probabilities for all perturbations
    perturbed_probs = model.predict_proba(perturbed_df)[:, 1].astype(float)

    # 4. Calculate statistics
    all_probs = np.concatenate([[original_prob], perturbed_probs])

    mean_prob = float(np.mean(all_probs))
    std_prob = float(np.std(all_probs))
    min_prob = float(np.min(all_probs))
    max_prob = float(np.max(all_probs))
    prob_range = max_prob - min_prob

    # 5. Prediction stability score
    #    Formula: 1 - min(1, std / normalization_factor)
    #    Higher = more stable
    #    A std of 0 → score of 1.0 (perfectly stable)
    #    A std >= normalization_factor → score of 0.0 (maximally unstable)
    stability_score = 1.0 - min(1.0, std_prob / normalization_factor)

    # 6. Prediction consistency
    #    What fraction of perturbed predictions agree with the original
    #    class (using the decision threshold as the class boundary)?
    boundary = 0.5 if decision_threshold is None else float(decision_threshold)
    original_class = int(original_prob >= boundary)
    perturbed_classes = (perturbed_probs >= boundary).astype(int)
    consistency = float(np.mean(perturbed_classes == original_class))
    dist_thresh = float(abs(original_prob - boundary))

    return {
        'original_probability': original_prob,
        'perturbed_probabilities': perturbed_probs.tolist(),
        'mean_probability': round(mean_prob, 6),
        'std_probability': round(std_prob, 6),
        'min_probability': round(min_prob, 6),
        'max_probability': round(max_prob, 6),
        'probability_range': round(prob_range, 6),
        'prediction_stability_score': round(stability_score, 4),
        'prediction_consistency': round(consistency, 4),
        'decision_threshold': round(boundary, 6),
        'distance_from_threshold': round(dist_thresh, 6),
        'n_perturbations': n_perturbations,
        'perturbation_pct': perturbation_pct,
    }


def interpret_stability(score: float) -> str:
    """
    Convert a stability score to a human-readable label.

    These thresholds are engineering configuration values,
    not universal constants. They should be validated through
    experiments with the specific model and dataset.
    """
    if score >= 0.90:
        return "HIGH"
    elif score >= 0.70:
        return "MEDIUM"
    else:
        return "LOW"


# ── Self-test ───────────────────────────────────────────────────────
if __name__ == '__main__':
    import joblib
    import warnings
    warnings.filterwarnings('ignore')

    print("=" * 70)
    print("  Prediction Stability — Self Test")
    print("=" * 70)

    # Load model and active calibrated threshold
    model = joblib.load('credit_risk_model.pkl')
    threshold = float(joblib.load('best_threshold.pkl'))
    print(f"\n  Model loaded. Active Threshold: {threshold:.4f}")

    # Test 1: Low-risk, expected stable
    low_risk = {
        'person_age': 35, 'person_income': 80000,
        'person_home_ownership': 'OWN', 'person_emp_length': 10.0,
        'loan_intent': 'EDUCATION', 'loan_grade': 'A',
        'loan_amnt': 8000, 'loan_int_rate': 7.5,
        'loan_percent_income': 0.10, 'cb_person_default_on_file': 'N',
        'cb_person_cred_hist_length': 12, 'cibil_score': 820,
    }

    print("\n  Test 1: Low-risk applicant (expected stable, far below threshold)")
    result1 = compute_prediction_stability(model, low_risk, decision_threshold=threshold)
    print(f"    Original probability:  {result1['original_probability']:.4f}")
    print(f"    Mean perturbed prob:   {result1['mean_probability']:.4f}")
    print(f"    Std perturbed prob:    {result1['std_probability']:.6f}")
    print(f"    Probability range:     [{result1['min_probability']:.4f}, {result1['max_probability']:.4f}]")
    print(f"    Distance from thresh:  {result1['distance_from_threshold']:.4f}")
    print(f"    Stability score:       {result1['prediction_stability_score']:.4f} ({interpret_stability(result1['prediction_stability_score'])})")
    print(f"    Consistency:           {result1['prediction_consistency']:.4f}")

    # Test 2: High-risk, expected stable
    high_risk = {
        'person_age': 22, 'person_income': 15000,
        'person_home_ownership': 'RENT', 'person_emp_length': 1.0,
        'loan_intent': 'PERSONAL', 'loan_grade': 'E',
        'loan_amnt': 12000, 'loan_int_rate': 18.5,
        'loan_percent_income': 0.80, 'cb_person_default_on_file': 'Y',
        'cb_person_cred_hist_length': 2, 'cibil_score': 420,
    }

    print("\n  Test 2: High-risk applicant (expected stable, far above threshold)")
    result2 = compute_prediction_stability(model, high_risk, decision_threshold=threshold)
    print(f"    Original probability:  {result2['original_probability']:.4f}")
    print(f"    Mean perturbed prob:   {result2['mean_probability']:.4f}")
    print(f"    Std perturbed prob:    {result2['std_probability']:.6f}")
    print(f"    Probability range:     [{result2['min_probability']:.4f}, {result2['max_probability']:.4f}]")
    print(f"    Distance from thresh:  {result2['distance_from_threshold']:.4f}")
    print(f"    Stability score:       {result2['prediction_stability_score']:.4f} ({interpret_stability(result2['prediction_stability_score'])})")
    print(f"    Consistency:           {result2['prediction_consistency']:.4f}")

    # Test 3: Genuine threshold-edge applicant (probability right at active threshold ~0.3508)
    threshold_edge = {
        'person_age': 28,
        'person_income': 22404,
        'person_home_ownership': 'MORTGAGE',
        'person_emp_length': 3.0,
        'loan_intent': 'VENTURE',
        'loan_grade': 'C',
        'loan_amnt': 5725,
        'loan_int_rate': 14.79,
        'loan_percent_income': 0.26,
        'cb_person_default_on_file': 'N',
        'cb_person_cred_hist_length': 9,
        'cibil_score': 677,
    }

    print("\n  Test 3: Genuine threshold-edge applicant (prob ~ threshold = 0.3508)")
    result3 = compute_prediction_stability(model, threshold_edge, decision_threshold=threshold)
    print(f"    Original probability:  {result3['original_probability']:.4f}")
    print(f"    Mean perturbed prob:   {result3['mean_probability']:.4f}")
    print(f"    Std perturbed prob:    {result3['std_probability']:.6f}")
    print(f"    Probability range:     [{result3['min_probability']:.4f}, {result3['max_probability']:.4f}]")
    print(f"    Distance from thresh:  {result3['distance_from_threshold']:.4f}")
    print(f"    Stability score:       {result3['prediction_stability_score']:.4f} ({interpret_stability(result3['prediction_stability_score'])})")
    print(f"    Consistency:           {result3['prediction_consistency']:.4f}")

    print("\n" + "=" * 70)
    print("  Summary")
    print("=" * 70)
    print(f"  Active Decision Threshold: {threshold:.4f}")
    print(f"  Low-risk stability:        {result1['prediction_stability_score']:.4f} (Dist={result1['distance_from_threshold']:.4f}, Cons={result1['prediction_consistency']:.2f})")
    print(f"  High-risk stability:       {result2['prediction_stability_score']:.4f} (Dist={result2['distance_from_threshold']:.4f}, Cons={result2['prediction_consistency']:.2f})")
    print(f"  Threshold-edge stability:  {result3['prediction_stability_score']:.4f} (Dist={result3['distance_from_threshold']:.4f}, Cons={result3['prediction_consistency']:.2f})")
