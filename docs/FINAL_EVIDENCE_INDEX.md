# FINAL EVIDENCE INDEX & TRACEABILITY MATRIX

**System:** Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk Assessment  
**Document Type:** Formal Audit Traceability Index  
**Software Status:** Frozen  
**Date of Compilation:** 2026-09-29  

---

## 1. Master Evidence Mapping Table

This index maps every formal project requirement and algorithmic capability to its implementing source file, validation test suite, empirical output artifact, and current verification status.

| System Requirement | Implementation Source File | Verification Test Suite | Empirical Output Artifact | Verification Status |
| :--- | :--- | :--- | :--- | :--- |
| **1. Calibrated Risk Prediction** | `credit_risk_model.pkl`<br>`retrain_model.py` | `scratch/test_api_endpoints.py`<br>`scratch/test_milestone12_scenarios.py` | `model_metadata.json`<br>`scratch/milestone12_test_results.json` | **VERIFIED (100% PASS)** |
| **2. Validation F1 Thresholding** | `best_threshold.pkl`<br>($\tau = 0.350758$) | `scratch/test_decision_router.py`<br>`scratch/test_milestone12_scenarios.py` | `model_metadata.json`<br>`scratch/milestone12_test_results.json` | **VERIFIED (100% PASS)** |
| **3. Exact Tree SHAP Attribution** | `src/explanation.py`<br>($\sum \phi_i = \text{margin} - \phi_0$) | `scratch/test_api_endpoints.py`<br>`scratch/test_reliability_engine.py` | `scratch/milestone12_test_results.json`<br>`POST /predict` response | **VERIFIED (100% PASS)** |
| **4. Controlled Perturbation Engine** | `src/perturbation_engine.py`<br>($N=20, \pm 3\%$) | `scratch/test_reliability_engine.py`<br>`scratch/test_milestone12_scenarios.py` | `scratch/milestone12_test_results.json` | **VERIFIED (100% PASS)** |
| **5. Prediction Stability Evaluation** | `src/stability.py`<br>($S_{\text{pred}} \in [0, 1]$) | `scratch/test_reliability_engine.py`<br>`scratch/test_milestone12_scenarios.py` | `scratch/milestone12_test_results.json` (Scenario A: 0.9999; C: 0.0000) | **VERIFIED (100% PASS)** |
| **6. Explanation Stability Evaluation** | `src/explanation.py`<br>(Cosine + Spearman) | `scratch/test_reliability_engine.py`<br>`scratch/test_milestone12_scenarios.py` | `scratch/milestone12_test_results.json` (Scenario A: 0.9913; C: 0.8195) | **VERIFIED (100% PASS)** |
| **7. Single-Record Drift Governance** | `src/drift_detector.py`<br>(Unobserved, null, 80% cov) | `scratch/test_decision_router.py`<br>`scratch/test_milestone12_scenarios.py` | `scratch/milestone12_test_results.json` (`drift_status`: "UNOBSERVED") | **VERIFIED (100% PASS)** |
| **8. Cohort Batch Drift Detection** | `src/drift_detector.py`<br>(PSI > 0.25 trigger) | `scratch/test_decision_router.py` | Test batch log: $\text{PSI} = 0.3812 \implies$ Gate 3 trigger | **VERIFIED (100% PASS)** |
| **9. Input Data Quality Scoring** | `src/reliability_engine.py`<br>($S_{\text{dq}} \in [0, 1]$) | `scratch/test_reliability_engine.py`<br>`scratch/test_milestone12_scenarios.py` | `scratch/milestone12_test_results.json` (Scenario A: 1.0; B: 0.85) | **VERIFIED (100% PASS)** |
| **10. Decision Boundary Proximity** | `src/reliability_engine.py`<br>($\pm 0.05$ buffer, $S_{\text{bound}}$) | `scratch/test_reliability_engine.py`<br>`scratch/test_milestone12_scenarios.py` | `scratch/milestone12_test_results.json` (Scenario A: 1.0000; C: 0.0138) | **VERIFIED (100% PASS)** |
| **11. Composite Reliability Synthesis** | `src/reliability_engine.py`<br>(5 dimensions, normalized) | `scratch/test_reliability_engine.py`<br>`scratch/test_milestone12_scenarios.py` | `scratch/milestone12_test_results.json` (Scenario A: 0.9978; C: 0.3949) | **VERIFIED (100% PASS)** |
| **12. 7-Gate Safety Routing Precedence** | `src/decision_router.py`<br>(Gates 1 through 7) | `scratch/test_decision_router.py`<br>`scratch/test_milestone12_scenarios.py` | `scratch/milestone12_test_results.json` (All 7 gates tested) | **VERIFIED (100% PASS)** |
| **13. Partial Mode Governance Policy** | `src/decision_router.py`<br>(Gate 7 policy override) | `scratch/test_decision_router.py`<br>`scratch/test_milestone12_scenarios.py` | `scratch/milestone12_test_results.json` (Scenario A/B route: `HUMAN_REVIEW`) | **VERIFIED (100% PASS)** |
| **14. FastAPI REST API Serving** | `main.py`<br>(OpenAPI 3.1.0) | `scratch/test_api_endpoints.py` | HTTP 200 on `/`, `/docs`, `/openapi.json`, `/predict` | **VERIFIED (100% PASS)** |
| **15. Schema Validation & Bounds Guards** | `main.py`<br>(Pydantic v2 schemas) | `scratch/test_api_endpoints.py` | HTTP 422 on invalid age (15), CIBIL (250/950), missing income | **VERIFIED (100% PASS)** |
| **16. React 19 Frontend SPA Presentation** | `frontend/src/`<br>`static/` (Vite 8 build) | `npm run build`<br>Visual inspection at 1440/1280/768/390px | Compiled production bundle in `static/index.html` | **ACCEPTED (100% PASS)** |
| **17. Canonical Boundary Continuum Visual** | `WhyThisDecisionCard.tsx` | Visual regression inspection | Boundary graphic rendered solely inside "Why This Decision?" | **ACCEPTED (100% PASS)** |
| **18. Reproducibility & Invariance** | End-to-end pipeline | `scratch/test_milestone12_scenarios.py` | Scenario E: 5/5 identical runs ($\sigma^2 = 0.000000$) | **VERIFIED (100% PASS)** |

---

## 2. Cross-Document Navigation Index

The complete documentation and evidence package is organized into dedicated technical assets:

1. **Repository Structure & Classification:**
   - [docs/FINAL_REPOSITORY_STRUCTURE.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/FINAL_REPOSITORY_STRUCTURE.md) — Comprehensive inventory and retention recommendations.
2. **Component Evidence Matrix:**
   - [docs/FINAL_SYSTEM_EVIDENCE_MATRIX.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/FINAL_SYSTEM_EVIDENCE_MATRIX.md) — 16-component traceability, implementation, and limitations table.
3. **Empirical Results Compendium:**
   - [docs/FINAL_EXPERIMENTAL_RESULTS.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/FINAL_EXPERIMENTAL_RESULTS.md) — Exact empirical telemetry for Scenarios A through F.
4. **Research Mechanism Specification:**
   - [docs/RESEARCH_CONTRIBUTION_MAP.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/RESEARCH_CONTRIBUTION_MAP.md) — Mathematical dissection of stability, explainability, boundary, and routing mechanisms.
5. **System Limitations Register:**
   - [docs/FINAL_LIMITATIONS.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/FINAL_LIMITATIONS.md) — Categorized registry of data, methodological, deployment, and legal constraints.
6. **System Architecture Document:**
   - [docs/system-architecture.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/system-architecture.md) — Detailed technical blueprint of backend and frontend dataflows and files.
7. **End-to-End Demonstration Script:**
   - [docs/DEMO_SCRIPT.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/DEMO_SCRIPT.md) — 5–7 minute walkthrough script matching the live running UI.
8. **Viva Examination Q&A Compendium:**
   - [docs/VIVA_QA.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/VIVA_QA.md) — In-depth technical questions and evidence-based answers across 9 domains.
9. **Patent Technical Disclosure:**
   - [docs/PATENT_TECHNICAL_DISCLOSURE.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/PATENT_TECHNICAL_DISCLOSURE.md) — Formal 20-section technical invention disclosure.
10. **Patent Figure Specification:**
    - [docs/PATENT_FIGURE_SPECIFICATION.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/PATENT_FIGURE_SPECIFICATION.md) — Technical block diagram plans for Figures 1 through 9 with standard numerals.
11. **Primary Project Guide:**
    - [README.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/README.md) — Windows-friendly setup, API specifications, and research overview.
12. **Final Project Status & Sign-Off:**
    - [docs/FINAL_PROJECT_STATUS.md](file:///d:/Programming/Projects/EDI1_TY_project/Credit-Risk-Assesment-using-SHAP-main/docs/FINAL_PROJECT_STATUS.md) — Formal software freeze declaration and milestone acceptance status.
