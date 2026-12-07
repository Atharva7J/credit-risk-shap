"""
main.py
=======

FastAPI Backend for the Reliability-Aware Adaptive Decision Routing System
for Credit Risk Assessment.

Exposes:
    - POST /predict: Full orchestration of risk prediction, local SHAP attribution,
      prediction stability, explanation stability, data quality, population drift,
      composite reliability scoring, and adaptive decision routing.
    - GET /: Static web application frontend.
    - GET /docs: Interactive OpenAPI / Swagger API documentation.

CRITICAL RESEARCH & REGULATORY DISCLAIMERS:
    - This API is a prototype decision-support routing platform, NOT a legal or final
      automated credit underwriting approval/rejection system.
    - SHAP attributions represent model tree attributions in raw margin space, NOT real-world
      causal relationships.
    - Synthetic CIBIL bureau scores are prototype experimental proxies, not real TransUnion CIBIL data.
"""

import os
import sys
import json
import math
import logging
from typing import Dict, List, Optional, Literal, Any, Union
from contextlib import asynccontextmanager

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

# Ensure project root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from src.explanation import get_shap_explainer, compute_shap_explanation
from src.drift_detector import DriftDetector
from src.reliability_engine import ReliabilityEngine
from src.decision_router import AdaptiveDecisionRouter

# Logger configuration
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("credit_ledger_api")

# Global application cache container
ml_bundle: Dict[str, Any] = {}


# ── Feature Label Dictionary for Human-Readable SHAP Factors ──────────
FEATURE_LABELS = {
    'person_age': 'Age',
    'person_income': 'Annual Income',
    'person_emp_length': 'Employment Length (Years)',
    'loan_amnt': 'Loan Amount',
    'loan_int_rate': 'Loan Interest Rate',
    'loan_percent_income': 'Loan % of Income',
    'cb_person_cred_hist_length': 'Credit History Length (Years)',
    'cibil_score': 'Bureau CIBIL Score',
    'person_home_ownership': 'Home Ownership',
    'loan_intent': 'Loan Intent',
    'loan_grade': 'Loan Grade',
    'cb_person_default_on_file': 'Prior Default on File',
}


def clean_feature_label(raw_feature_name: str) -> str:
    """Map pipeline transformed column names into human-readable feature labels."""
    name = raw_feature_name
    if name.startswith('num__'):
        col = name.replace('num__', '')
        return FEATURE_LABELS.get(col, col.replace('_', ' ').title())
    elif name.startswith('cat__'):
        remainder = name.replace('cat__', '')
        # Form: column_value (e.g., person_home_ownership_RENT)
        for base_col in ['person_home_ownership', 'loan_intent', 'loan_grade', 'cb_person_default_on_file']:
            if remainder.startswith(base_col + '_'):
                val = remainder.replace(base_col + '_', '')
                base_label = FEATURE_LABELS.get(base_col, base_col.replace('_', ' ').title())
                return f"{base_label}: {val}"
        return remainder.replace('_', ' ').title()
    return name.replace('_', ' ').title()


def format_shap_factors(raw_factors: List[Dict[str, Any]], applicant: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Format raw SHAP factor dictionaries with human-readable labels and validated directions."""
    formatted = []
    for item in raw_factors:
        raw_feat = item.get('feature', '')
        shap_val = float(item.get('shap_value', 0.0))

        # Resolve clean label
        label = clean_feature_label(raw_feat)

        # Resolve representative value from applicant dict if applicable
        feature_val = item.get('value')
        for base_key in FEATURE_LABELS.keys():
            if base_key in raw_feat:
                feature_val = applicant.get(base_key, feature_val)
                break

        formatted.append({
            'feature': label,
            'feature_value': feature_val,
            'shap_value': round(shap_val, 4),
            'direction': 'risk_increasing' if shap_val > 0 else 'risk_decreasing',
        })
    return formatted


# ── FastAPI Lifespan Handler ──────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load model, metadata, threshold, explainer, and routing orchestrators at startup."""
    logger.info("Initializing Credit Ledger Decision Routing Engine...")
    base_dir = os.path.dirname(os.path.abspath(__file__))

    # 1. Model Artifact
    model_path = os.path.join(base_dir, 'credit_risk_model.pkl')
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model artifact not found: {model_path}")
    ml_bundle['model'] = joblib.load(model_path)

    # 2. Decision Threshold
    thresh_path = os.path.join(base_dir, 'best_threshold.pkl')
    if not os.path.exists(thresh_path):
        raise FileNotFoundError(f"Threshold artifact not found: {thresh_path}")
    ml_bundle['threshold'] = float(joblib.load(thresh_path))

    # 3. Model Metadata
    meta_path = os.path.join(base_dir, 'model_metadata.json')
    if os.path.exists(meta_path):
        with open(meta_path, 'r', encoding='utf-8') as f:
            ml_bundle['metadata'] = json.load(f)
    else:
        ml_bundle['metadata'] = {"model_version": "XGB-RA-1.0"}

    # 4. Drift Detector
    ml_bundle['drift_detector'] = DriftDetector()

    # 5. SHAP Explainer Bundle (cached to avoid expensive re-initialization)
    try:
        explainer, preprocessor, feature_names = get_shap_explainer(ml_bundle['model'])
        ml_bundle['explainer'] = explainer
        ml_bundle['preprocessor'] = preprocessor
        ml_bundle['feature_names'] = feature_names
        logger.info("SHAP TreeExplainer and Preprocessor cached successfully.")
    except Exception as e:
        logger.warning(f"Could not pre-cache SHAP explainer: {e}")

    # 6. Reliability Engine & Adaptive Router
    ml_bundle['reliability_engine'] = ReliabilityEngine(
        model=ml_bundle['model'],
        decision_threshold=ml_bundle['threshold'],
        drift_detector=ml_bundle['drift_detector'],
    )
    ml_bundle['router'] = AdaptiveDecisionRouter(
        reliability_engine=ml_bundle['reliability_engine'],
        active_threshold=ml_bundle['threshold'],
    )

    logger.info(
        f"API Initialized: Model Version '{ml_bundle['metadata'].get('model_version', 'XGB-RA-1.0')}', "
        f"Active Decision Threshold = {ml_bundle['threshold']:.6f}"
    )

    yield

    logger.info("Shutting down and clearing machine learning bundle...")
    ml_bundle.clear()


# ── FastAPI Application Instance ──────────────────────────────────────
app = FastAPI(
    title="Reliability-Aware Credit Risk Decision Routing API",
    description=(
        "Production-grade decision-support API combining calibrated XGBoost default risk modeling, "
        "perturbation-based prediction stability, SHAP explanation stability, population-level drift "
        "monitoring, input data quality scoring, and two-tier adaptive decision routing."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# Cross-Origin Resource Sharing (CORS) Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


# ── Pydantic Request Models ───────────────────────────────────────────
class LoanApplication(BaseModel):
    """Pydantic model for loan application input with strict domain boundary validations."""
    person_age: int = Field(..., ge=18, le=100, description="Applicant age in years (18–100)")
    person_income: float = Field(..., ge=0.0, description="Annual income in USD (non-negative)")
    person_home_ownership: Literal["RENT", "MORTGAGE", "OWN", "OTHER"] = Field(
        ..., description="Home ownership status"
    )
    person_emp_length: float = Field(..., ge=0.0, le=60.0, description="Employment length in years (0–60)")
    loan_intent: Literal[
        "PERSONAL", "EDUCATION", "MEDICAL", "VENTURE",
        "HOMEIMPROVEMENT", "DEBTCONSOLIDATION"
    ] = Field(..., description="Stated loan purpose")
    loan_grade: Literal["A", "B", "C", "D", "E", "F", "G"] = Field(
        ..., description="Assigned credit risk grade (A = highest, G = lowest)"
    )
    loan_amnt: float = Field(..., gt=0.0, description="Requested principal amount (strictly positive)")
    loan_int_rate: float = Field(..., ge=0.0, le=40.0, description="Interest rate percentage (0–40%)")
    loan_percent_income: float = Field(..., ge=0.0, le=1.0, description="Loan amount as a fraction of annual income (0.0–1.0)")
    cb_person_default_on_file: Literal["Y", "N"] = Field(
        ..., description="Historical default record on bureau file ('Y' or 'N')"
    )
    cb_person_cred_hist_length: int = Field(..., ge=0, le=60, description="Credit history length in years (0–60)")
    cibil_score: float = Field(..., ge=300.0, le=900.0, description="Bureau credit score proxy in Indian standard range (300–900)")


# ── Pydantic Response Models ──────────────────────────────────────────
class FactorContribution(BaseModel):
    feature: str = Field(..., description="Clean human-readable feature label")
    feature_value: Any = Field(..., description="Applicant value for this feature")
    shap_value: float = Field(..., description="Raw SHAP attribution score (margin space)")
    direction: Literal["risk_increasing", "risk_decreasing"] = Field(
        ..., description="Direction of contribution relative to default risk"
    )


class PredictionResponse(BaseModel):
    # Core Classification
    risk_probability: float = Field(..., description="Calibrated default probability from Platt-calibrated XGBoost")
    risk_classification: Literal["LOW_RISK", "HIGH_RISK"] = Field(..., description="Classification relative to threshold")
    active_threshold: float = Field(..., description="Train-derived decision threshold (best_threshold.pkl)")

    # Stability Dimensions
    prediction_stability: float = Field(..., description="Prediction stability score under ±3% perturbation [0, 1]")
    explanation_stability: Optional[float] = Field(None, description="SHAP attribution stability score under perturbation [0, 1]")

    # Population Drift Dimensions
    drift_score: Optional[float] = Field(None, description="Normalized population drift score (null if unobserved)")
    drift_status: str = Field(..., description="Categorical drift status ('NO_DRIFT', 'MODERATE_DRIFT', 'HIGH_DRIFT', or 'UNOBSERVED')")
    drift_observed: bool = Field(..., description="Whether population drift was evaluated against a batch")

    # Data Quality & Domain Bounds
    data_quality_score: float = Field(..., description="Input schema validity and domain bounds score [0, 1]")

    # Composite Reliability Assessment
    reliability_score: Optional[float] = Field(None, description="Composite reliability score R in [0, 1]")
    reliability_level: Literal["HIGH", "MEDIUM", "LOW", "INSUFFICIENT_DATA"] = Field(..., description="Reliability level band")
    reliability_mode: Literal["BATCH_FULL", "SINGLE_RECORD_PARTIAL", "INSUFFICIENT_DATA"] = Field(..., description="Assessment mode")
    score_coverage: float = Field(..., description="Fraction of reliability dimensions observed [0, 1]")

    # Decision Boundary Proximity
    boundary_reliability: float = Field(..., description="Margin of safety relative to decision threshold [0, 1]")
    distance_from_threshold: float = Field(..., description="Absolute distance |p - threshold|")

    # Adaptive Decision Routing
    route: Literal["AUTOMATED_LOW_RISK", "AUTOMATED_HIGH_RISK", "HUMAN_REVIEW", "DATA_VERIFICATION", "INSUFFICIENT_DATA"] = Field(
        ..., description="Operational route stream"
    )
    automation_eligible: bool = Field(..., description="Whether automated processing was approved")
    triggered_gates: List[str] = Field(..., description="List of safety gates triggered during evaluation")
    primary_reason: str = Field(..., description="Machine-readable routing explanation")

    # Local Explainability
    top_risk_factors: List[FactorContribution] = Field(default_factory=list, description="Top factors increasing default risk")
    top_protective_factors: List[FactorContribution] = Field(default_factory=list, description="Top factors decreasing default risk")

    # Metadata & Governance
    model_version: str = Field("XGB-RA-1.0", description="Active model version tag")
    warnings: List[str] = Field(default_factory=list, description="Diagnostic warnings emitted during evaluation")
    disclaimer: str = Field(..., description="Research and governance disclaimer")

    # Backward Compatibility Aliases for Static Frontend
    default_probability: float = Field(..., description="Legacy alias for risk_probability")
    default_prediction: int = Field(..., description="Legacy alias for binary prediction (0 or 1)")
    threshold: float = Field(..., description="Legacy alias for active_threshold")
    Result: str = Field(..., description="Legacy alias for Result ('Low Risk' or 'High Risk')")


# ── Core Prediction & Routing Endpoint ────────────────────────────────
@app.post(
    "/predict",
    response_model=PredictionResponse,
    summary="Predict Credit Risk, Evaluate Multi-Dimensional Reliability, and Route Decision",
    response_description="Complete classification, SHAP explanation, reliability assessment, and routing decision."
)
def predict(data: LoanApplication) -> PredictionResponse:
    """
    Execute full end-to-end evaluation for an applicant:
        1. Validates input schema and domain boundaries.
        2. Computes Platt-calibrated default probability using the trained XGBoost model.
        3. Generates local SHAP feature attributions and explanation stability metrics.
        4. Evaluates numerical prediction stability under controlled perturbations.
        5. Assesses input data quality and statistical anomaly scores.
        6. Measures boundary proximity relative to the active decision threshold.
        7. Synthesizes a transparent composite reliability score.
        8. Executes two-tier safety-aware decision routing into operational streams.
    """
    if 'router' not in ml_bundle or 'model' not in ml_bundle:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Machine learning model and routing services are not initialized."
        )

    try:
        applicant_dict = data.model_dump()
        router: AdaptiveDecisionRouter = ml_bundle['router']
        model = ml_bundle['model']
        thresh = ml_bundle['threshold']
        meta = ml_bundle.get('metadata', {})
        version = meta.get('model_version', 'XGB-RA-1.0')

        # 1. Execute Reliability Assessment & Adaptive Decision Routing
        # Single-record evaluation uses n_perturbations=10 for low latency and high stability
        routing_result = router.route_applicant(applicant_dict, current_batch=None, n_perturbations=10)

        # 2. Extract SHAP Local Feature Attributions
        explainer = ml_bundle.get('explainer')
        preprocessor = ml_bundle.get('preprocessor')
        feat_names = ml_bundle.get('feature_names')

        try:
            shap_output = compute_shap_explanation(
                model=model,
                applicant=applicant_dict,
                explainer=explainer,
                preprocessor=preprocessor,
                feature_names=feat_names,
            )
            top_risk = format_shap_factors(shap_output.get('top_risk_factors', []), applicant_dict)
            top_protective = format_shap_factors(shap_output.get('top_protective_factors', []), applicant_dict)
        except Exception as shap_err:
            logger.warning(f"SHAP local explanation error: {shap_err}")
            top_risk = []
            top_protective = []

        # 3. Resolve Metrics and Ensure Clean Nulls (No NaNs or Infs)
        risk_prob = routing_result.get('risk_probability')
        if risk_prob is None or math.isnan(risk_prob) or math.isinf(risk_prob):
            raise ValueError("Model probability evaluation returned an invalid numerical value.")

        rel_breakdown = routing_result.get('reliability_breakdown', {})
        pred_stab = rel_breakdown.get('prediction_stability', 1.0)
        exp_stab = rel_breakdown.get('explanation_stability')
        dq_score = rel_breakdown.get('data_quality', 1.0)
        bound_rel = rel_breakdown.get('boundary_reliability', 1.0)

        dist_thresh = abs(risk_prob - thresh)

        # Drift metadata for single-record mode (unobserved population drift)
        drift_obs = routing_result.get('drift_observed', False)
        drift_score = None
        drift_status_str = "UNOBSERVED" if not drift_obs else "NO_DRIFT"

        # Warnings consolidation
        warnings_list = list(rel_breakdown.get('warnings', []))

        # Legacy fields for backward compatibility with static UI
        is_high_risk = risk_prob >= thresh
        binary_pred = 1 if is_high_risk else 0
        legacy_result = "High Risk" if is_high_risk else "Low Risk"

        # 4. Construct Predictable Structured Response
        return PredictionResponse(
            risk_probability=risk_prob,
            risk_classification=routing_result.get('risk_classification', 'LOW_RISK'),
            active_threshold=thresh,
            prediction_stability=pred_stab if pred_stab is not None else 1.0,
            explanation_stability=exp_stab,
            drift_score=drift_score,
            drift_status=drift_status_str,
            drift_observed=drift_obs,
            data_quality_score=dq_score if dq_score is not None else 1.0,
            reliability_score=routing_result.get('reliability_score'),
            reliability_level=routing_result.get('reliability_level', 'HIGH'),
            reliability_mode=routing_result.get('reliability_mode', 'SINGLE_RECORD_PARTIAL'),
            score_coverage=routing_result.get('score_coverage', 0.80),
            boundary_reliability=bound_rel if bound_rel is not None else 1.0,
            distance_from_threshold=round(float(dist_thresh), 6),
            route=routing_result.get('route', 'HUMAN_REVIEW'),
            automation_eligible=routing_result.get('automation_eligible', False),
            triggered_gates=routing_result.get('triggered_gates', []),
            primary_reason=routing_result.get('primary_reason', ''),
            top_risk_factors=top_risk,
            top_protective_factors=top_protective,
            model_version=version,
            warnings=warnings_list,
            disclaimer=routing_result.get(
                'disclaimer',
                "Prototype decision-support routing mechanism. Not a final automated lending approval/rejection decision."
            ),
            default_probability=risk_prob,
            default_prediction=binary_pred,
            threshold=thresh,
            Result=legacy_result,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Prediction execution failure: {str(e)}", exc_info=False)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred while evaluating the credit risk application: {str(e)}"
        )


# ── Static Web Application Mount ──────────────────────────────────────
# Serves static web frontend at GET /
app.mount("/", StaticFiles(directory="static", html=True), name="static")