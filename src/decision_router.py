"""
decision_router.py
==================

Adaptive Decision Routing Layer for Credit Risk Assessment.

Synthesizes default risk probability, decision threshold, composite reliability,
and mandatory component-level safety gates to route applicants into appropriate
operational handling streams.

Route States:
    - AUTOMATED_LOW_RISK:   Eligible for automated processing (p < threshold, R >= 0.80, all gates pass).
    - AUTOMATED_HIGH_RISK:  Eligible for automated processing (p >= threshold, R >= 0.80, all gates pass).
    - HUMAN_REVIEW:         Requires manual underwriter inspection (instability, threshold proximity, drift, or R < 0.80).
    - DATA_VERIFICATION:    Requires data correction / validation (schema violation, outlier, or ratio inconsistency).
    - INSUFFICIENT_DATA:    Critical data missing or unparseable; cannot proceed with automated or standard review.

CRITICAL RESEARCH & REGULATORY DISCLAIMERS:
1. PROTOTYPE DECISION SUPPORT:
   This module implements a research-oriented, prototype decision-support routing
   mechanism. It does NOT make real legally binding loan approval or rejection
   decisions.
2. TWO-TIER EVALUATION (COMPOSITE SCORE + SAFETY OVERRIDES):
   A high composite reliability score (R >= 0.80) is necessary but NOT sufficient
   for automated routing. All mandatory component-level safety gates must pass
   independently.
3. PRECEDENCE:
   Safety overrides strictly execute before automated routing candidates are confirmed.
"""

import os
import sys
import math
import joblib
import json
import numpy as np
import pandas as pd
from typing import Dict, List, Optional, Tuple, Union, Any

# Ensure project root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src.reliability_engine import (
    ReliabilityEngine,
    compute_composite_reliability,
    compute_boundary_reliability,
    DEFAULT_RELIABILITY_CONFIG,
)
from src.drift_detector import DriftDetector


# ── Configurable Default Router Settings ──────────────────────────────
DEFAULT_ROUTER_CONFIG = {
    # Composite Reliability Gate
    'min_reliability_for_automation': 0.80,

    # Mandatory Safety Override Gates
    'boundary_proximity_delta': 0.05,       # |p - threshold| < 0.05 triggers HUMAN_REVIEW
    'min_boundary_reliability': 0.33,       # S_bound < 0.33 triggers HUMAN_REVIEW
    'min_data_quality': 0.70,               # S_dq < 0.70 triggers DATA_VERIFICATION
    'min_prediction_stability': 0.60,       # S_pred < 0.60 triggers HUMAN_REVIEW
    'escalate_on_high_drift': True,         # drift_status == 'HIGH_DRIFT' triggers HUMAN_REVIEW
    'min_drift_reliability': 0.20,          # S_drift < 0.20 triggers HUMAN_REVIEW

    # Partial Mode Policy (Governance requirement: default MUST be False)
    # When False, single-record partial mode (unobserved drift) forces HUMAN_REVIEW
    'allow_automation_in_partial_mode': False,
}


def route_decision(
    risk_probability: Optional[float],
    active_threshold: float,
    reliability_score: Optional[float],
    reliability_level: str,
    prediction_stability: Optional[float] = None,
    explanation_stability: Optional[float] = None,
    data_quality: Optional[float] = None,
    boundary_reliability: Optional[float] = None,
    drift_reliability: Optional[float] = None,
    drift_status: Optional[str] = None,
    drift_observed: bool = False,
    is_anomaly: bool = False,
    reliability_mode: Optional[str] = None,
    score_coverage: Optional[float] = None,
    model_version: Optional[str] = "XGB-RA-1.0",
    config: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Pure decision routing function combining risk probability, active threshold,
    composite reliability, and mandatory safety override gates.

    Parameters
    ----------
    risk_probability : float, optional
        Model calibrated probability of default.
    active_threshold : float
        Decision threshold loaded from validated training data (best_threshold.pkl).
    reliability_score : float, optional
        Composite reliability score R in [0, 1].
    reliability_level : str
        'HIGH', 'MEDIUM', 'LOW', or 'INSUFFICIENT_DATA'.
    prediction_stability : float, optional
    explanation_stability : float, optional
    data_quality : float, optional
    boundary_reliability : float, optional
    drift_reliability : float, optional
    drift_status : str, optional
        'NO_DRIFT', 'MODERATE_DRIFT', 'HIGH_DRIFT', or None.
    drift_observed : bool
        Whether population drift was evaluated on batch data.
    is_anomaly : bool
        Whether record was flagged as an input anomaly.
    reliability_mode : str, optional
        'BATCH_FULL' or 'SINGLE_RECORD_PARTIAL'.
    score_coverage : float, optional
        Fraction of system reliability dimensions evaluated (e.g., 0.80 or 1.00).
    model_version : str, optional
        Active model version tag.
    config : dict, optional
        Override settings for DEFAULT_ROUTER_CONFIG.

    Returns
    -------
    dict
        Structured routing output matching Milestone 8 specifications.
    """
    # Merge config
    cfg = dict(DEFAULT_ROUTER_CONFIG)
    if config:
        cfg.update(config)

    # Resolve metadata
    if reliability_mode is None:
        reliability_mode = 'BATCH_FULL' if drift_observed else 'SINGLE_RECORD_PARTIAL'
    if score_coverage is None:
        score_coverage = 1.0 if drift_observed else 0.80

    # Risk Classification
    if risk_probability is not None and not (math.isnan(risk_probability) or math.isinf(risk_probability)):
        risk_classification = "LOW_RISK" if risk_probability < active_threshold else "HIGH_RISK"
        distance_to_threshold = abs(risk_probability - active_threshold)
    else:
        risk_classification = "UNKNOWN"
        distance_to_threshold = None

    triggered_gates: List[str] = []
    primary_reason: str = ""
    route: str = ""
    automation_eligible: bool = False

    # =========================================================================
    # PRECEDENCE ORDER EXECUTION
    # =========================================================================

    # ── 1. Gate 1: Insufficient / Invalid Data ──────────────────────────────
    if (
        risk_probability is None
        or math.isnan(risk_probability)
        or math.isinf(risk_probability)
        or reliability_level == 'INSUFFICIENT_DATA'
        or reliability_score is None
        or math.isnan(reliability_score)
    ):
        triggered_gates.append("GATE_1_INSUFFICIENT_DATA")
        route = "INSUFFICIENT_DATA"
        automation_eligible = False
        primary_reason = (
            "Routing halted: insufficient, missing, or invalid data prevents safe "
            "automated classification and reliability assessment."
        )
        return _build_routing_response(
            risk_classification=risk_classification,
            risk_probability=risk_probability,
            active_threshold=active_threshold,
            reliability_score=reliability_score,
            reliability_level=reliability_level,
            route=route,
            automation_eligible=automation_eligible,
            triggered_gates=triggered_gates,
            primary_reason=primary_reason,
            drift_observed=drift_observed,
            reliability_mode=reliability_mode,
            score_coverage=score_coverage,
            model_version=model_version,
        )

    # ── 2. Gate 2: Data Quality & Anomaly Gate ──────────────────────────────
    min_dq = cfg['min_data_quality']
    dq_val = data_quality if data_quality is not None else 1.0
    if dq_val < min_dq or is_anomaly:
        triggered_gates.append("GATE_2_DATA_QUALITY_OVERRIDE")
        if not route:
            route = "DATA_VERIFICATION"
            primary_reason = (
                f"Data verification required: input data quality ({dq_val:.2f}) is below "
                f"the safety gate ({min_dq:.2f}) or input anomaly was flagged."
            )

    # ── 3. Gate 3: High Population Drift Safety Gate ────────────────────────
    if cfg['escalate_on_high_drift'] and drift_observed:
        high_drift_triggered = False
        if drift_status == 'HIGH_DRIFT':
            high_drift_triggered = True
        elif drift_reliability is not None and drift_reliability < cfg['min_drift_reliability']:
            high_drift_triggered = True

        if high_drift_triggered:
            triggered_gates.append("GATE_3_HIGH_DRIFT_OVERRIDE")
            if not route:
                route = "HUMAN_REVIEW"
                primary_reason = (
                    "Human review required: elevated population drift detected in production batch. "
                    "Input distributions diverge significantly from baseline training data."
                )

    # ── 4. Gate 4: Decision Boundary Proximity Gate ─────────────────────────
    delta = cfg['boundary_proximity_delta']
    min_b_rel = cfg['min_boundary_reliability']
    boundary_close = False
    if distance_to_threshold is not None and distance_to_threshold < delta:
        boundary_close = True
    elif boundary_reliability is not None and boundary_reliability < min_b_rel:
        boundary_close = True

    if boundary_close:
        triggered_gates.append("GATE_4_BOUNDARY_PROXIMITY_OVERRIDE")
        if not route:
            route = "HUMAN_REVIEW"
            primary_reason = (
                f"Human review required: predicted probability ({risk_probability:.4f}) lies within "
                f"the decision-boundary buffer of threshold {active_threshold:.4f} "
                f"(|p - threshold| = {distance_to_threshold:.4f} < {delta:.2f})."
            )

    # ── 5. Gate 5: Prediction Instability Gate ──────────────────────────────
    min_pred_stab = cfg['min_prediction_stability']
    if prediction_stability is not None and prediction_stability < min_pred_stab:
        triggered_gates.append("GATE_5_PREDICTION_INSTABILITY_OVERRIDE")
        if not route:
            route = "HUMAN_REVIEW"
            primary_reason = (
                f"Human review required: prediction stability ({prediction_stability:.4f}) is below "
                f"the minimum required threshold ({min_pred_stab:.2f}) under input perturbation."
            )

    # ── 6. Gate 6: Composite Reliability Gate ───────────────────────────────
    min_rel = cfg['min_reliability_for_automation']
    if reliability_score < min_rel or reliability_level != 'HIGH':
        triggered_gates.append("GATE_6_COMPOSITE_RELIABILITY_DEFICIT")
        if not route:
            route = "HUMAN_REVIEW"
            primary_reason = (
                f"Human review required: composite reliability score ({reliability_score:.4f}) is "
                f"below the threshold for automated processing (R >= {min_rel:.2f})."
            )

    # ── 7. Gate 7: Partial Mode Policy Gate (Drift Unobserved) ───────────────
    allow_partial = cfg.get(
        'allow_automation_in_partial_mode',
        cfg.get('allow_single_record_automation', False)
    )
    if (reliability_mode == 'SINGLE_RECORD_PARTIAL' or not drift_observed) and not allow_partial:
        triggered_gates.append("GATE_7_PARTIAL_MODE_POLICY_OVERRIDE")
        if not route:
            route = "HUMAN_REVIEW"
            primary_reason = (
                "Human review required: population drift is unobserved in single-record partial mode "
                "(score coverage is incomplete at 80%). Automated routing in partial mode is disabled "
                "by policy (allow_automation_in_partial_mode=False)."
            )

    # ── 8. Gate 8: Automated Routing ────────────────────────────────────────
    if not route:
        # All safety gates passed, reliability is HIGH (R >= 0.80)
        automation_eligible = True
        if risk_classification == "LOW_RISK":
            route = "AUTOMATED_LOW_RISK"
            primary_reason = (
                "Automated low-risk route selected: calibrated probability is below the decision "
                "threshold and all mandatory reliability safety gates passed."
            )
        else:
            route = "AUTOMATED_HIGH_RISK"
            primary_reason = (
                "Automated high-risk route selected: calibrated probability is at or above the decision "
                "threshold and all mandatory reliability safety gates passed."
            )

    return _build_routing_response(
        risk_classification=risk_classification,
        risk_probability=risk_probability,
        active_threshold=active_threshold,
        reliability_score=reliability_score,
        reliability_level=reliability_level,
        route=route,
        automation_eligible=automation_eligible,
        triggered_gates=triggered_gates,
        primary_reason=primary_reason,
        drift_observed=drift_observed,
        reliability_mode=reliability_mode,
        score_coverage=score_coverage,
        model_version=model_version,
    )


def _build_routing_response(
    risk_classification: str,
    risk_probability: Optional[float],
    active_threshold: float,
    reliability_score: Optional[float],
    reliability_level: str,
    route: str,
    automation_eligible: bool,
    triggered_gates: List[str],
    primary_reason: str,
    drift_observed: bool,
    reliability_mode: str,
    score_coverage: float,
    model_version: Optional[str],
) -> Dict[str, Any]:
    """Construct standard Milestone 8 routing response dictionary."""
    return {
        "risk_classification": risk_classification,
        "risk_probability": round(float(risk_probability), 6) if risk_probability is not None else None,
        "active_threshold": round(float(active_threshold), 6),
        "reliability_score": round(float(reliability_score), 4) if reliability_score is not None else None,
        "reliability_level": reliability_level,
        "route": route,
        "automation_eligible": bool(automation_eligible),
        "triggered_gates": triggered_gates,
        "primary_reason": primary_reason,
        "drift_observed": bool(drift_observed),
        "reliability_mode": reliability_mode,
        "score_coverage": round(float(score_coverage), 4),
        "model_version": model_version,
        "disclaimer": (
            "Prototype decision-support routing mechanism. Not an automated legal "
            "or final lending approval/rejection decision."
        )
    }


class AdaptiveDecisionRouter:
    """
    End-to-end adaptive routing orchestrator that integrates the ReliabilityEngine
    and executes two-tier safety-aware decision routing for incoming applicants.
    """

    def __init__(
        self,
        reliability_engine: Optional[ReliabilityEngine] = None,
        active_threshold: Optional[float] = None,
        config: Optional[Dict[str, Any]] = None,
    ):
        """
        Initialize the Adaptive Decision Router.

        Parameters
        ----------
        reliability_engine : ReliabilityEngine, optional
            Pre-instantiated ReliabilityEngine. If None, one is created automatically.
        active_threshold : float, optional
            Decision threshold. If None, loads from best_threshold.pkl.
        config : dict, optional
            Configuration settings overriding DEFAULT_ROUTER_CONFIG.
        """
        self.config = dict(DEFAULT_ROUTER_CONFIG)
        if config:
            self.config.update(config)

        # Initialize reliability engine
        if reliability_engine is None:
            self.reliability_engine = ReliabilityEngine(decision_threshold=active_threshold)
        else:
            self.reliability_engine = reliability_engine

        # Resolve active threshold
        if active_threshold is None:
            self.active_threshold = self.reliability_engine.decision_threshold
        else:
            self.active_threshold = float(active_threshold)

        # Load model version from metadata if available
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        meta_path = os.path.join(base_dir, 'model_metadata.json')
        self.model_version = "XGB-RA-1.0"
        if os.path.exists(meta_path):
            try:
                with open(meta_path, 'r', encoding='utf-8') as f:
                    meta = json.load(f)
                    self.model_version = meta.get('model_version', 'XGB-RA-1.0')
            except Exception:
                pass

    def route_applicant(
        self,
        applicant: Dict[str, Any],
        current_batch: Optional[pd.DataFrame] = None,
        n_perturbations: int = 20,
    ) -> Dict[str, Any]:
        """
        Evaluate and route a single applicant using full reliability assessment.

        Parameters
        ----------
        applicant : dict
            Applicant raw feature mapping.
        current_batch : pd.DataFrame, optional
            Production batch DataFrame for population drift assessment.
        n_perturbations : int
            Number of perturbations to evaluate for stability.

        Returns
        -------
        dict
            Decision routing output dictionary.
        """
        # Execute reliability assessment
        rel_assessment = self.reliability_engine.assess_applicant(
            applicant=applicant,
            current_batch=current_batch,
            n_perturbations=n_perturbations,
        )

        # Extract details
        risk_prob = rel_assessment.get('risk_probability')
        rel_score = rel_assessment.get('reliability_score')
        rel_level = rel_assessment.get('reliability_level')
        pred_stab = rel_assessment.get('prediction_stability')
        exp_stab = rel_assessment.get('explanation_stability')
        data_qual = rel_assessment.get('data_quality')
        bound_rel = rel_assessment.get('boundary_reliability')
        drift_rel = rel_assessment.get('drift_reliability')
        drift_obs = rel_assessment.get('drift_observed', False)
        rel_mode = rel_assessment.get('reliability_mode', 'SINGLE_RECORD_PARTIAL')
        coverage = rel_assessment.get('score_coverage', 0.80)

        details = rel_assessment.get('details', {})
        drift_details = details.get('population_drift_details', {})
        drift_status = drift_details.get('drift_status') if drift_details else None

        dq_anomalies = details.get('data_quality_anomalies', [])
        is_anomaly = len(dq_anomalies) > 0 or (data_qual is not None and data_qual < 0.70)

        # Execute decision routing
        routing_result = route_decision(
            risk_probability=risk_prob,
            active_threshold=self.active_threshold,
            reliability_score=rel_score,
            reliability_level=rel_level,
            prediction_stability=pred_stab,
            explanation_stability=exp_stab,
            data_quality=data_qual,
            boundary_reliability=bound_rel,
            drift_reliability=drift_rel,
            drift_status=drift_status,
            drift_observed=drift_obs,
            is_anomaly=is_anomaly,
            reliability_mode=rel_mode,
            score_coverage=coverage,
            model_version=self.model_version,
            config=self.config,
        )

        # Attach sub-assessment details for full transparency
        routing_result['reliability_breakdown'] = {
            'prediction_stability': pred_stab,
            'explanation_stability': exp_stab,
            'data_quality': data_qual,
            'boundary_reliability': bound_rel,
            'drift_reliability': drift_rel,
            'diagnostic_reasons': rel_assessment.get('diagnostic_reasons', []),
            'warnings': rel_assessment.get('warnings', []),
        }

        return routing_result


# ── Self-test ────────────────────────────────────────────────────────
if __name__ == '__main__':
    print("=" * 70)
    print("  Adaptive Decision Router — Self Test")
    print("=" * 70)

    thresh = 0.3508

    # 1. Clean Low-Risk Candidate (Passes all gates -> AUTOMATED_LOW_RISK)
    r1 = route_decision(
        risk_probability=0.08,
        active_threshold=thresh,
        reliability_score=0.95,
        reliability_level='HIGH',
        prediction_stability=0.98,
        data_quality=1.0,
        boundary_reliability=1.0,
        drift_observed=False,
    )
    print(f"\n[Test 1: Clean Low-Risk Applicant]")
    print(f"Classification: {r1['risk_classification']} | Route: {r1['route']}")
    print(f"Reason: {r1['primary_reason']}")

    # 2. Threshold Edge (High R, but within 0.05 of threshold -> HUMAN_REVIEW)
    r2 = route_decision(
        risk_probability=0.3500,
        active_threshold=thresh,
        reliability_score=0.90,
        reliability_level='HIGH',
        prediction_stability=0.95,
        data_quality=1.0,
        boundary_reliability=0.01,
        drift_observed=False,
    )
    print(f"\n[Test 2: Threshold-Edge Applicant (p ~ threshold)]")
    print(f"Classification: {r2['risk_classification']} | Route: {r2['route']}")
    print(f"Triggered Gates: {r2['triggered_gates']}")
    print(f"Reason: {r2['primary_reason']}")

    # 3. High Population Drift Override
    r3 = route_decision(
        risk_probability=0.10,
        active_threshold=thresh,
        reliability_score=0.82,
        reliability_level='HIGH',
        prediction_stability=0.90,
        data_quality=1.0,
        boundary_reliability=1.0,
        drift_reliability=0.60,
        drift_status='HIGH_DRIFT',
        drift_observed=True,
    )
    print(f"\n[Test 3: High Population Drift Override]")
    print(f"Classification: {r3['risk_classification']} | Route: {r3['route']}")
    print(f"Triggered Gates: {r3['triggered_gates']}")
    print(f"Reason: {r3['primary_reason']}")
