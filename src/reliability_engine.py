"""
reliability_engine.py
=====================

Synthesizes complementary reliability dimensions into a single,
transparent Composite Reliability Score (R) and operational reliability level.

Complementary Dimensions Evaluated:
    1. Prediction Stability (S_pred ∈ [0, 1]):
       Evaluates prediction variance under controlled numerical perturbations.
    2. Explanation Stability (S_exp ∈ [0, 1]):
       Evaluates SHAP attribution consistency under perturbations.
    3. Population Drift Reliability (S_drift ∈ [0, 1]):
       Evaluates distribution divergence relative to the baseline training population.
       Defined as: 1.0 - normalized_drift_score.
    4. Input Data Quality (S_dq ∈ [0, 1]):
       Evaluates single-applicant schema validity, domain bounds, and consistency.
       Defined as: 1.0 - anomaly_score.
    5. Decision Boundary Reliability (S_bound ∈ [0, 1]):
       Evaluates margin of safety relative to the active classification threshold.
       Decreases as |risk_probability - active_threshold| approaches zero.

Composite Formula:
    R = w_pred * S_pred + w_exp * S_exp + w_drift * S_drift + w_dq * S_dq + w_bound * S_bound

    Where:
        sum(w_i) = 1.0,  w_i >= 0

CRITICAL RESEARCH & GOVERNANCE NOTES:
1. COMPLEMENTARY DIMENSIONS, NOT STATISTICALLY INDEPENDENT:
   These five dimensions represent complementary operational reliability perspectives,
   NOT statistically independent or orthogonal axes. Empirical coupling (e.g., input
   anomalies causing prediction instability) is expected.
2. NOT CALIBRATED PROBABILITY OF CORRECTNESS:
   The composite reliability score R is a transparent multi-criteria heuristic index
   designed for operational triage. It is NOT a calibrated posterior probability
   that the prediction is correct.
3. ENGINEERING WEIGHTS:
   The default weights [0.25, 0.20, 0.20, 0.15, 0.20] represent configurable
   engineering starting values, NOT scientifically optimal or universal constants.
   Institutions may adjust them based on their specific risk appetite.
4. CLEAR SEPARATION OF CONCEPTS:
   - risk_probability: Model's estimated likelihood of default (classification target).
   - prediction_stability: Sensitivity of the prediction to input perturbation.
   - reliability_score: Meta-assessment of trustworthiness across 5 distinct axes.
   An applicant can have LOW risk probability but LOW reliability (e.g., severe drift or
   input anomaly), or HIGH risk probability with HIGH reliability.
"""

import os
import sys
import math
import joblib
import numpy as np
import pandas as pd
from typing import Dict, List, Optional, Tuple, Union, Any

# Ensure project root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src.stability import compute_prediction_stability
from src.explanation import compute_explanation_stability
from src.drift_detector import DriftDetector


# ── Configurable Default Settings ─────────────────────────────────────
DEFAULT_RELIABILITY_WEIGHTS = {
    'prediction_stability': 0.25,
    'explanation_stability': 0.20,
    'drift_reliability': 0.20,
    'data_quality': 0.15,
    'boundary_reliability': 0.20,
}

DEFAULT_RELIABILITY_CONFIG = {
    # Weights for the 5 components (must sum to 1.0)
    'weights': dict(DEFAULT_RELIABILITY_WEIGHTS),

    # Decision Boundary Parameters
    # bandwidth δ defines the margin around threshold where boundary reliability is penalized.
    # When |p - threshold| >= bandwidth, boundary reliability saturates at 1.0.
    # When |p - threshold| == 0, boundary reliability is 0.0.
    'boundary_bandwidth': 0.15,

    # Reliability Level Thresholds (Configurable engineering heuristics)
    'threshold_high': 0.80,    # R >= 0.80 -> HIGH
    'threshold_medium': 0.60,  # 0.60 <= R < 0.80 -> MEDIUM; R < 0.60 -> LOW

    # Missing Data Policy:
    # 'strict': Any missing or NaN required component yields INSUFFICIENT_DATA.
    # 'allow_unobserved_drift': If population drift is not provided (single-record mode),
    #                           re-normalizes weights across the 4 observed components
    #                           with an explicit partial warning.
    'missing_data_policy': 'allow_unobserved_drift',

    # Diagnostics Thresholds for machine-readable explanations
    'diag_pred_thresh': 0.65,
    'diag_exp_thresh': 0.60,
    'diag_drift_thresh': 0.60,
    'diag_dq_thresh': 0.70,
    'diag_bound_thresh': 0.50,
}


def compute_boundary_reliability(
    risk_probability: float,
    decision_threshold: float,
    bandwidth: float = 0.15,
    mode: str = 'linear',
) -> float:
    """
    Compute decision-boundary reliability score in [0, 1].

    Measures distance of predicted probability from the classification threshold:
        distance = |risk_probability - decision_threshold|

    Formula (linear saturation):
        S_bound = min(1.0, distance / bandwidth)

    Parameters
    ----------
    risk_probability : float
        Calibrated model probability of default in [0, 1].
    decision_threshold : float
        Active classification threshold (e.g., 0.3508).
    bandwidth : float
        Distance from threshold at which boundary reliability saturates to 1.0.
    mode : str
        'linear' (piecewise linear clip) or 'smooth' (tanh-based saturation).

    Returns
    -------
    float in [0.0, 1.0]
    """
    if risk_probability is None or math.isnan(risk_probability):
        raise ValueError("risk_probability cannot be None or NaN.")
    if decision_threshold is None or math.isnan(decision_threshold):
        raise ValueError("decision_threshold cannot be None or NaN.")
    if bandwidth <= 0:
        raise ValueError(f"bandwidth must be strictly positive, got {bandwidth}")

    distance = abs(float(risk_probability) - float(decision_threshold))

    if mode == 'linear':
        score = min(1.0, distance / float(bandwidth))
    elif mode == 'smooth':
        # Smooth tanh saturation reaching ~0.99 at distance = 2.5 * bandwidth
        score = math.tanh(distance / float(bandwidth))
    else:
        raise ValueError(f"Unsupported boundary mode: {mode}. Use 'linear' or 'smooth'.")

    return float(np.clip(score, 0.0, 1.0))


def compute_composite_reliability(
    prediction_stability: Optional[float] = None,
    explanation_stability: Optional[float] = None,
    drift_reliability: Optional[float] = None,
    data_quality: Optional[float] = None,
    boundary_reliability: Optional[float] = None,
    risk_probability: Optional[float] = None,
    decision_threshold: Optional[float] = None,
    weights: Optional[Dict[str, float]] = None,
    config: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Compute the transparent composite reliability score from component values.

    Parameters
    ----------
    prediction_stability : float, optional
        S_pred in [0, 1].
    explanation_stability : float, optional
        S_exp in [0, 1].
    drift_reliability : float, optional
        S_drift in [0, 1], typically (1.0 - normalized_drift_score).
    data_quality : float, optional
        S_dq in [0, 1], typically (1.0 - anomaly_score).
    boundary_reliability : float, optional
        S_bound in [0, 1]. If None and both risk_probability and decision_threshold
        are provided, it will be computed automatically.
    risk_probability : float, optional
        Model probability of default (used if boundary_reliability is None).
    decision_threshold : float, optional
        Classification threshold (used if boundary_reliability is None).
    weights : dict, optional
        Component weights override.
    config : dict, optional
        Configuration override.

    Returns
    -------
    dict
        Comprehensive reliability breakdown dictionary.
    """
    # Merge configuration
    active_config = dict(DEFAULT_RELIABILITY_CONFIG)
    if config:
        active_config.update(config)

    # Resolve weights
    active_weights = dict(weights if weights is not None else active_config['weights'])
    expected_keys = [
        'prediction_stability',
        'explanation_stability',
        'drift_reliability',
        'data_quality',
        'boundary_reliability',
    ]

    # Validate weight keys and non-negativity
    for k in expected_keys:
        if k not in active_weights:
            raise ValueError(f"Missing required weight key: '{k}'")
        if active_weights[k] < 0:
            raise ValueError(f"Weight for '{k}' must be non-negative, got {active_weights[k]}")

    weight_sum = sum(active_weights[k] for k in expected_keys)
    if not math.isclose(weight_sum, 1.0, rel_tol=1e-5, abs_tol=1e-5):
        raise ValueError(f"Reliability weights must sum to 1.0, got sum = {weight_sum:.6f}")

    # Compute boundary reliability if not provided directly
    bandwidth = active_config.get('boundary_bandwidth', 0.15)
    if boundary_reliability is None:
        if risk_probability is not None and decision_threshold is not None:
            boundary_reliability = compute_boundary_reliability(
                risk_probability=risk_probability,
                decision_threshold=decision_threshold,
                bandwidth=bandwidth,
            )

    # Collect raw components
    raw_components = {
        'prediction_stability': prediction_stability,
        'explanation_stability': explanation_stability,
        'drift_reliability': drift_reliability,
        'data_quality': data_quality,
        'boundary_reliability': boundary_reliability,
    }

    warnings: List[str] = []
    diagnostic_reasons: List[str] = []

    # Check for NaNs or invalid values
    for name, val in raw_components.items():
        if val is not None:
            if math.isnan(val) or math.isinf(val):
                return _build_insufficient_data_response(
                    raw_components=raw_components,
                    weights=active_weights,
                    reason=f"Component '{name}' is NaN or Inf.",
                    warnings=[f"Component '{name}' has invalid numerical value: {val}"],
                    risk_probability=risk_probability,
                    decision_threshold=decision_threshold,
                )
            if val < -1e-6 or val > 1.0 + 1e-6:
                return _build_insufficient_data_response(
                    raw_components=raw_components,
                    weights=active_weights,
                    reason=f"Component '{name}' value {val} is outside allowed range [0, 1].",
                    warnings=[f"Component '{name}' out of bounds [0, 1]: {val}"],
                    risk_probability=risk_probability,
                    decision_threshold=decision_threshold,
                )

    # Handle missing components according to policy
    policy = active_config.get('missing_data_policy', 'allow_unobserved_drift')

    # Identify missing components
    missing_keys = [k for k, v in raw_components.items() if v is None]

    # Critical components that CANNOT be missing regardless of policy
    critical_keys = ['prediction_stability', 'data_quality', 'boundary_reliability']
    missing_critical = [k for k in critical_keys if k in missing_keys]
    if missing_critical:
        return _build_insufficient_data_response(
            raw_components=raw_components,
            weights=active_weights,
            reason=f"Essential component(s) missing: {missing_critical}",
            warnings=[f"Missing critical reliability components: {missing_critical}"],
            risk_probability=risk_probability,
            decision_threshold=decision_threshold,
        )

    # If strict policy and any component is missing -> INSUFFICIENT_DATA
    if policy == 'strict' and missing_keys:
        return _build_insufficient_data_response(
            raw_components=raw_components,
            weights=active_weights,
            reason=f"Missing component(s) under strict policy: {missing_keys}",
            warnings=[f"Policy is strict; unobserved components: {missing_keys}"],
            risk_probability=risk_probability,
            decision_threshold=decision_threshold,
        )

    # If partial calculation is permitted for unobserved drift or explanation
    active_eval_weights = dict(active_weights)
    if missing_keys:
        # Check if only non-critical components are missing
        if set(missing_keys).issubset({'drift_reliability', 'explanation_stability'}):
            present_keys = [k for k in expected_keys if k not in missing_keys]
            present_sum = sum(active_weights[k] for k in present_keys)
            if present_sum <= 0:
                return _build_insufficient_data_response(
                    raw_components=raw_components,
                    weights=active_weights,
                    reason="Sum of present component weights is zero.",
                    warnings=["No valid components available to compute composite score."],
                    risk_probability=risk_probability,
                    decision_threshold=decision_threshold,
                )
            # Renormalize weights for present components
            active_eval_weights = {
                k: (active_weights[k] / present_sum if k in present_keys else 0.0)
                for k in expected_keys
            }
            if 'drift_reliability' in missing_keys:
                warnings.append(
                    "Population drift assessment unavailable (single-record mode). "
                    "Composite reliability reweighted across observed components."
                )
            if 'explanation_stability' in missing_keys:
                warnings.append(
                    "Explanation stability assessment unavailable. "
                    "Composite reliability reweighted across observed components."
                )
        else:
            return _build_insufficient_data_response(
                raw_components=raw_components,
                weights=active_weights,
                reason=f"Unsupported missing component combination: {missing_keys}",
                warnings=[f"Cannot renormalize missing components: {missing_keys}"],
                risk_probability=risk_probability,
                decision_threshold=decision_threshold,
            )

    # Compute weighted composite score R
    r_composite = 0.0
    for k in expected_keys:
        val = raw_components[k]
        if val is not None:
            r_composite += active_eval_weights[k] * float(val)

    r_composite = float(np.clip(r_composite, 0.0, 1.0))

    # Determine Reliability Level
    t_high = active_config.get('threshold_high', 0.80)
    t_med = active_config.get('threshold_medium', 0.60)

    if r_composite >= t_high:
        reliability_level = 'HIGH'
    elif r_composite >= t_med:
        reliability_level = 'MEDIUM'
    else:
        reliability_level = 'LOW'

    # Generate Machine-Readable Diagnostic Reasons
    diag_pred = active_config.get('diag_pred_thresh', 0.65)
    diag_exp = active_config.get('diag_exp_thresh', 0.60)
    diag_drift = active_config.get('diag_drift_thresh', 0.60)
    diag_dq = active_config.get('diag_dq_thresh', 0.70)
    diag_bound = active_config.get('diag_bound_thresh', 0.50)

    if prediction_stability is not None:
        if prediction_stability < diag_pred:
            diagnostic_reasons.append("Prediction is sensitive to small perturbations.")
        else:
            diagnostic_reasons.append("Prediction remains stable under controlled perturbations.")

    if explanation_stability is not None:
        if explanation_stability < diag_exp:
            diagnostic_reasons.append("Explanation feature attribution fluctuates under perturbations.")
        else:
            diagnostic_reasons.append("Explanation remains stable under controlled perturbations.")

    if drift_reliability is not None:
        if drift_reliability < diag_drift:
            diagnostic_reasons.append("Input distribution shows elevated drift relative to training baseline.")
        else:
            diagnostic_reasons.append("Input distribution aligns with training reference distribution.")

    if data_quality is not None:
        if data_quality < diag_dq:
            diagnostic_reasons.append("Input data quality is insufficient or contains anomalies.")
        else:
            diagnostic_reasons.append("Input data satisfies schema and distribution quality checks.")

    if boundary_reliability is not None:
        if boundary_reliability < diag_bound:
            diagnostic_reasons.append("Applicant lies close to the classification threshold.")
        else:
            diagnostic_reasons.append("Applicant is comfortably separated from the decision boundary.")

    dist = abs(risk_probability - decision_threshold) if (risk_probability is not None and decision_threshold is not None) else None
    drift_observed = bool(drift_reliability is not None)
    coverage = round(float(sum(active_weights[k] for k in expected_keys if raw_components.get(k) is not None)), 4)
    reliability_mode = 'BATCH_FULL' if drift_observed else 'SINGLE_RECORD_PARTIAL'

    return {
        'prediction_stability': round(float(prediction_stability), 4) if prediction_stability is not None else None,
        'explanation_stability': round(float(explanation_stability), 4) if explanation_stability is not None else None,
        'drift_reliability': round(float(drift_reliability), 4) if drift_reliability is not None else None,
        'data_quality': round(float(data_quality), 4) if data_quality is not None else None,
        'boundary_reliability': round(float(boundary_reliability), 4) if boundary_reliability is not None else None,
        'weights': {k: round(v, 4) for k, v in active_weights.items()},
        'active_weights_used': {k: round(v, 4) for k, v in active_eval_weights.items()},
        'reliability_score': round(r_composite, 4),
        'reliability_level': reliability_level,
        'is_reliable': bool(reliability_level == 'HIGH'),
        'drift_observed': drift_observed,
        'reliability_mode': reliability_mode,
        'score_coverage': coverage,
        'risk_probability': round(float(risk_probability), 6) if risk_probability is not None else None,
        'decision_threshold': round(float(decision_threshold), 6) if decision_threshold is not None else None,
        'distance_from_threshold': round(float(dist), 6) if dist is not None else None,
        'diagnostic_reasons': diagnostic_reasons,
        'warnings': warnings,
        'disclaimer': (
            "Multi-dimensional operational reliability assessment. "
            "This score is a heuristic index for governance and routing; "
            "it is NOT a calibrated probability of ground-truth correctness."
        )
    }


def _build_insufficient_data_response(
    raw_components: Dict[str, Optional[float]],
    weights: Dict[str, float],
    reason: str,
    warnings: List[str],
    risk_probability: Optional[float] = None,
    decision_threshold: Optional[float] = None,
) -> Dict[str, Any]:
    """Helper to construct a standardized INSUFFICIENT_DATA response."""
    dist = abs(risk_probability - decision_threshold) if (risk_probability is not None and decision_threshold is not None) else None
    drift_obs = bool(raw_components.get('drift_reliability') is not None)
    coverage = round(float(sum(weights[k] for k in weights if raw_components.get(k) is not None)), 4)

    return {
        'prediction_stability': raw_components.get('prediction_stability'),
        'explanation_stability': raw_components.get('explanation_stability'),
        'drift_reliability': raw_components.get('drift_reliability'),
        'data_quality': raw_components.get('data_quality'),
        'boundary_reliability': raw_components.get('boundary_reliability'),
        'weights': {k: round(v, 4) for k, v in weights.items()},
        'active_weights_used': {},
        'reliability_score': None,
        'reliability_level': 'INSUFFICIENT_DATA',
        'is_reliable': False,
        'drift_observed': drift_obs,
        'reliability_mode': 'INSUFFICIENT_DATA',
        'score_coverage': coverage,
        'risk_probability': round(float(risk_probability), 6) if risk_probability is not None else None,
        'decision_threshold': round(float(decision_threshold), 6) if decision_threshold is not None else None,
        'distance_from_threshold': round(float(dist), 6) if dist is not None else None,
        'diagnostic_reasons': [f"Reliability cannot be safely assessed: {reason}"],
        'warnings': warnings,
        'disclaimer': (
            "Multi-dimensional operational reliability assessment. "
            "Data was insufficient or invalid to produce a reliable score."
        )
    }


class ReliabilityEngine:
    """
    High-level orchestrator for computing applicant reliability assessments
    by executing and integrating stability, explanation, drift, and quality modules.
    """

    def __init__(
        self,
        model=None,
        decision_threshold: Optional[float] = None,
        drift_detector: Optional[DriftDetector] = None,
        config: Optional[Dict[str, Any]] = None,
    ):
        """
        Initialize the Reliability Engine.

        Parameters
        ----------
        model : object, optional
            Fitted credit risk model pipeline / CalibratedClassifierCV.
        decision_threshold : float, optional
            Classification threshold. If None, loads best_threshold.pkl.
        drift_detector : DriftDetector, optional
            Drift detector instance. If None, instantiates a default DriftDetector.
        config : dict, optional
            Configuration settings overriding DEFAULT_RELIABILITY_CONFIG.
        """
        self.config = dict(DEFAULT_RELIABILITY_CONFIG)
        if config:
            self.config.update(config)

        # Model resolution
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        if model is None:
            model_path = os.path.join(base_dir, 'credit_risk_model.pkl')
            if os.path.exists(model_path):
                self.model = joblib.load(model_path)
            else:
                self.model = None
        else:
            self.model = model

        # Threshold resolution
        if decision_threshold is None:
            thresh_path = os.path.join(base_dir, 'best_threshold.pkl')
            if os.path.exists(thresh_path):
                self.decision_threshold = float(joblib.load(thresh_path))
            else:
                self.decision_threshold = 0.50
        else:
            self.decision_threshold = float(decision_threshold)

        # Drift detector resolution
        if drift_detector is None:
            self.drift_detector = DriftDetector()
        else:
            self.drift_detector = drift_detector

    def assess_applicant(
        self,
        applicant: Dict[str, Any],
        current_batch: Optional[pd.DataFrame] = None,
        n_perturbations: int = 20,
        compute_explanation: bool = True,
    ) -> Dict[str, Any]:
        """
        Full end-to-end reliability assessment for an individual applicant.

        Parameters
        ----------
        applicant : dict
            Applicant feature dictionary.
        current_batch : pd.DataFrame, optional
            Batch of recent production inputs to evaluate population drift.
            If None, drift assessment is marked unobserved.
        n_perturbations : int
            Number of perturbations for stability evaluation.
        compute_explanation : bool
            Whether to compute SHAP explanation stability.

        Returns
        -------
        dict
            Complete composite reliability assessment breakdown.
        """
        if self.model is None:
            raise RuntimeError("Model is required to assess applicant reliability.")

        # 1. Check Input Data Quality & Schema Validity
        dq_result = self.drift_detector.check_input_anomaly(applicant)
        data_quality_score = max(0.0, 1.0 - float(dq_result.get('anomaly_score', 0.0)))

        # If hard invalid input or missing required fields, do not proceed with prediction
        if any(a.get('type') in ['MISSING_FEATURE', 'INVALID_TYPE'] for a in dq_result.get('anomalies', [])):
            return compute_composite_reliability(
                data_quality=0.0,
                config=self.config,
            )

        # 2. Compute Model Prediction Stability & Base Risk Probability
        try:
            stab_result = compute_prediction_stability(
                model=self.model,
                applicant=applicant,
                n_perturbations=n_perturbations,
                decision_threshold=self.decision_threshold,
            )
            prediction_stability = stab_result['prediction_stability_score']
            risk_probability = stab_result['original_probability']
        except Exception as e:
            return _build_insufficient_data_response(
                raw_components={'data_quality': data_quality_score},
                weights=self.config['weights'],
                reason=f"Prediction stability computation failed: {str(e)}",
                warnings=[f"Prediction error: {str(e)}"],
                decision_threshold=self.decision_threshold,
            )

        # 3. Compute SHAP Explanation Stability (optional)
        explanation_stability = None
        exp_details = None
        if compute_explanation:
            try:
                exp_result = compute_explanation_stability(
                    model=self.model,
                    applicant=applicant,
                    n_perturbations=n_perturbations,
                )
                explanation_stability = exp_result['explanation_stability_score']
                exp_details = exp_result
            except Exception as e:
                # Explanation failed; leave as None for policy handling
                pass

        # 4. Compute Population Drift Reliability (optional if batch provided)
        drift_reliability = None
        drift_details = None
        if current_batch is not None and len(current_batch) > 0:
            try:
                drift_result = self.drift_detector.compute_population_drift(current_batch)
                overall_drift_score = drift_result.get('overall_drift_score', 0.0)
                drift_reliability = max(0.0, 1.0 - float(overall_drift_score))
                drift_details = drift_result
            except Exception:
                pass

        # 5. Compute Composite Score
        result = compute_composite_reliability(
            prediction_stability=prediction_stability,
            explanation_stability=explanation_stability,
            drift_reliability=drift_reliability,
            data_quality=data_quality_score,
            risk_probability=risk_probability,
            decision_threshold=self.decision_threshold,
            weights=self.config['weights'],
            config=self.config,
        )

        # Attach detailed sub-artifacts for transparency
        result['details'] = {
            'data_quality_anomalies': dq_result.get('anomalies', []),
            'data_quality_warnings': dq_result.get('warnings', []),
            'prediction_stability_std': stab_result.get('std_probability'),
            'prediction_consistency': stab_result.get('prediction_consistency'),
            'explanation_stability_details': {
                'mean_cosine_similarity': exp_details.get('mean_cosine_similarity') if exp_details else None,
                'mean_rank_correlation': exp_details.get('mean_rank_correlation') if exp_details else None,
            } if exp_details else None,
            'population_drift_details': {
                'mean_psi': drift_details.get('mean_psi') if drift_details else None,
                'drift_status': drift_details.get('drift_status') if drift_details else None,
            } if drift_details else None,
        }

        return result


# ── Self-test ────────────────────────────────────────────────────────
if __name__ == '__main__':
    print("=" * 70)
    print("  Composite Reliability Engine — Self Test")
    print("=" * 70)

    # 1. Pure Mathematical Composite Test
    res_healthy = compute_composite_reliability(
        prediction_stability=0.95,
        explanation_stability=0.90,
        drift_reliability=1.00,
        data_quality=1.00,
        risk_probability=0.05,
        decision_threshold=0.3508,
    )
    print(f"\n[Case 1: Healthy Applicant]")
    print(f"Score: {res_healthy['reliability_score']} | Level: {res_healthy['reliability_level']}")
    print(f"Boundary Reliability: {res_healthy['boundary_reliability']}")
    print(f"Diagnostics: {res_healthy['diagnostic_reasons']}")

    # 2. Threshold Edge Test
    res_edge = compute_composite_reliability(
        prediction_stability=0.95,
        explanation_stability=0.90,
        drift_reliability=1.00,
        data_quality=1.00,
        risk_probability=0.3508,
        decision_threshold=0.3508,
    )
    print(f"\n[Case 2: Threshold-Edge Applicant (p = threshold)]")
    print(f"Score: {res_edge['reliability_score']} | Level: {res_edge['reliability_level']}")
    print(f"Boundary Reliability: {res_edge['boundary_reliability']}")
    print(f"Diagnostics: {res_edge['diagnostic_reasons']}")

    # 3. High Drift Test
    res_drift = compute_composite_reliability(
        prediction_stability=0.95,
        explanation_stability=0.90,
        drift_reliability=0.00,  # Extreme drift
        data_quality=1.00,
        risk_probability=0.05,
        decision_threshold=0.3508,
    )
    print(f"\n[Case 3: High Drift Environment]")
    print(f"Score: {res_drift['reliability_score']} | Level: {res_drift['reliability_level']}")

    # 4. Missing Component under strict policy
    res_missing = compute_composite_reliability(
        prediction_stability=0.95,
        explanation_stability=None,
        drift_reliability=1.0,
        data_quality=1.0,
        boundary_reliability=1.0,
        config={'missing_data_policy': 'strict'},
    )
    print(f"\n[Case 4: Missing Component (Strict Policy)]")
    print(f"Score: {res_missing['reliability_score']} | Level: {res_missing['reliability_level']}")
    print(f"Diagnostics: {res_missing['diagnostic_reasons']}")
