# src/__init__.py
"""
Reliability-Aware Adaptive Decision Routing System
for Explainable Credit Risk Assessment

Source modules for the extended credit-risk system.
"""

from src.perturbation_engine import generate_perturbations
from src.stability import compute_prediction_stability
from src.explanation import compute_shap_explanation, compute_explanation_stability
from src.drift_detector import DriftDetector
from src.reliability_engine import (
    ReliabilityEngine,
    compute_composite_reliability,
    compute_boundary_reliability,
    DEFAULT_RELIABILITY_WEIGHTS,
    DEFAULT_RELIABILITY_CONFIG,
)
from src.decision_router import (
    AdaptiveDecisionRouter,
    route_decision,
    DEFAULT_ROUTER_CONFIG,
)
