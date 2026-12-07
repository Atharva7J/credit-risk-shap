# Credit Ledger Intelligence
### Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk Assessment

[![Python Version](https://img.shields.io/badge/python-3.11%20%7C%203.14-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115.0-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19.2.8-61DAFB.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0.2-3178C6.svg)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3.3-38B2AC.svg)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-Academic%20Research-lightgrey.svg)]()

---

## 1. Project Overview & Research Motivation

**Credit Ledger Intelligence** is an advanced decision-support research prototype developed at the Department of Computer Science & Engineering (IoT, CS, BT), **Vishwakarma Institute of Technology (VIT), Pune**.

### The Problem
Conventional automated credit risk assessment systems rely on opaque machine learning models that output a single default probability and immediately apply an arbitrary binary threshold (e.g., 0.50). This conventional paradigm suffers from critical operational vulnerabilities:
1. **Uncalibrated Predictions:** Raw model scores often fail to reflect empirical default probabilities.
2. **Decision Boundary Fragility:** Applicants situated immediately adjacent to the decision cutoff are fragile to micro-noise or minor reporting variances, yet are treated with the same confidence as clear-cut cases.
3. **Unstable Explanations:** Post-hoc feature attribution vectors (such as standard SHAP values) can fluctuate under minor input perturbations.
4. **Silent Population Drift:** Models degrade without warning when incoming applicant cohorts diverge from training baseline distributions.
5. **Binary Blind Automation:** Opaque algorithms either automate everything or flood human underwriter queues without qualification.

### The Research Question
> *"Can an explainable machine learning credit scoring system evaluate its own inference stability, boundary clearance, and distributional validity to adaptively triage applications between automated fast-tracking and human underwriting review queues?"*

### The Core Idea
**"Prediction is only one component of the decision. Reliability, boundary sensitivity, and decision context must determine operational routing."**

---

## 2. System Architecture & Processing Pipeline

The system integrates a 7-stage processing pipeline uniting calibrated inference, local explainability, empirical stability testing, distribution drift monitoring, boundary clearance quantification, composite reliability scoring, and multi-gate safety routing:

```
[Applicant Input] 
       │
       ▼
[Input Validation (Pydantic v2)] ──> Enforces physical & economic ranges
       │
       ▼
[Calibrated Prediction Engine] ───> 5-fold Platt-Calibrated XGBoost (tau = 0.350758)
       │
       ▼
[Local Tree SHAP Explanation] ────> Exact additive feature attributions in margin space
       │
       ▼
[Perturbation Engine (+/-3%)] ────> Generates N=20 candidate vectors under controlled noise
       │
       ├──> [Prediction Stability S_pred]   (Classification invariance)
       ├──> [Explanation Stability S_exp]  (Cosine + Spearman rank preservation)
       ├──> [Boundary Reliability S_bound] (Clearance from tau within +/-0.05 buffer)
       ├──> [Data Quality S_dq]            (Range bounds & plausibility scoring)
       └──> [Population Drift S_drift]     (PSI/KS cohort testing; Unobserved in single-record)
       │
       ▼
[Composite Reliability Engine] ───> Weighted heuristic fusion (R in [0, 1])
       │
       ▼
[7-Gate Adaptive Decision Router] ─> Safety overrides & deterministic governance
       │
       ▼
[Operational Queue Dispatch] ─────> AUTOMATED_LOW_RISK | AUTOMATED_HIGH_RISK | HUMAN_REVIEW
```

---

## 3. Technology Stack

### Backend Architecture
- **Framework:** FastAPI `0.115.0` (ASGI Web Framework)
- **Server:** Uvicorn `0.30.6` (Standard ASGI Server)
- **Validation:** Pydantic `2.9.2` (Declarative Data Validation)
- **Machine Learning:** Scikit-Learn `1.6.1`, XGBoost `3.4.1`, Joblib `1.4.2`
- **Explainability:** SHAP `0.52.0` (`TreeExplainer`)
- **Scientific Computing:** NumPy `2.2.0`, SciPy `1.18.1`, Pandas `2.2.2`

### Frontend Architecture
- **Core:** React `19.2.8`, TypeScript `6.0.2`, Vite `8.3.0`
- **Styling:** Tailwind CSS `v4.3.3` (Modern Utility Engine)
- **Animation & Motion:** `motion` (`13.4.4`)
- **Data Visualization:** Recharts `3.10.1`, Lucide React `1.48.0`
- **Server State:** TanStack React Query `v5.104.0`
- **Notifications:** Sonner `v2.0.8`

---

## 4. Key Features

- **Interactive Applicant Workspace:** Input controls for 12 financial and demographic features with live, auto-derived Loan-to-Income (LTI) ratio calculation.
- **Scenario Presets:** One-click instant loading for Prime Low Risk, Subprime High Risk, and Threshold Edge evaluation profiles.
- **Decision Command Center:** Displays calibrated probability, optimal threshold margin, clearance distance, and operational routing badges.
- **"Why This Decision?" Continuum:** Narrative explanation card containing the canonical **Decision Boundary Continuum** graphic, showing exact applicant placement relative to the $\pm 0.05$ ambiguity buffer.
- **SHAP Feature Attribution:** Interactive visualization of top risk-increasing drivers ($+\phi$) and top protective factors ($-\phi$) in additive margin space.
- **Multi-Dimensional Reliability Radar:** 5-axis diagnostic view detailing Prediction Stability, Explanation Stability, Boundary Reliability, Data Quality, and Population Drift.
- **Transparent Governance:** Single-record evaluations explicitly flag population drift as `UNOBSERVED` ($80\%$ coverage) without fabricating metrics.
- **Deterministic 7-Gate Router:** Safety overrides automatically escalate borderline cases ($|P - \tau| < 0.05$) or unstable predictions to senior underwriters.

---

## 5. How to Run (Windows-Friendly Setup)

No Git command-line tools or external services required. Run directly in Windows PowerShell or Command Prompt.

### Prerequisites
- Python 3.11 or later installed and added to your system `PATH`.
- Node.js 20 or later (required only if modifying the frontend source; the compiled frontend is pre-built in `static/`).

### Step 1: Install Python Dependencies
Open PowerShell in the project root directory:
```powershell
pip install -r requirements.txt
```

### Step 2: Start the Application Server
Run Uvicorn to serve the API and compiled frontend:
```powershell
uvicorn main:app --host 127.0.0.1 --port 8000
```

### Step 3: Open in Browser
Open your browser and navigate to:
- **Interactive Web Application:** [http://127.0.0.1:8000/](http://127.0.0.1:8000/)
- **Interactive API Swagger UI:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **OpenAPI Schema Specification:** [http://127.0.0.1:8000/openapi.json](http://127.0.0.1:8000/openapi.json)

*(Optional) Compiling Frontend from Source:*
```powershell
cd frontend
npm install
npm run build
cd ..
```
*The compiled assets will automatically output to `static/` for FastAPI to serve.*

---

## 6. API Specification: `POST /predict`

### Request Schema (`LoanApplication`)
```json
{
  "person_age": 34,
  "person_income": 95000.0,
  "person_home_ownership": "MORTGAGE",
  "person_emp_length": 8.0,
  "loan_intent": "VENTURE",
  "loan_grade": "A",
  "loan_amnt": 10000.0,
  "loan_int_rate": 7.25,
  "cb_person_default_on_file": "N",
  "cb_person_cred_hist_length": 9,
  "cibil_score": 795.0
}
```

### Response Schema (`FullPredictionResponse`)
The endpoint returns:
- `risk_probability`: Calibrated default probability (float in $[0, 1]$).
- `risk_classification`: `"LOW_RISK"` or `"HIGH_RISK"`.
- `active_threshold`: Active decision cutoff ($0.350758$).
- `distance_from_threshold`: Absolute distance $|P - \tau|$.
- `boundary_reliability`: Boundary clearance score $[0, 1]$.
- `prediction_stability`: Classification consistency under $\pm 3\%$ perturbation $[0, 1]$.
- `explanation_stability`: Directional & rank preservation of SHAP vectors $[0, 1]$.
- `data_quality_score`: Input feature validity score $[0, 1]$.
- `drift_status`: `"UNOBSERVED"` for single records ($N=1$).
- `score_coverage`: Fraction of observable reliability dimensions ($0.80$ in single-record mode).
- `reliability_score`: Composite reliability score $R \in [0, 1]$.
- `reliability_level`: `"HIGH"`, `"MEDIUM"`, or `"LOW"`.
- `route`: Operational routing destination (`HUMAN_REVIEW`, `AUTOMATED_LOW_RISK`, etc.).
- `triggered_gates`: List of safety override gates tripped during evaluation.
- `primary_reason`: Machine-readable audit explanation for underwriters.
- `top_risk_factors` & `top_protective_factors`: Additive SHAP feature contributions.

---

## 7. Validated Demonstration Scenarios

| Scenario | Calibrated Prob ($P$) | Classification | Boundary Rel ($S_{\text{bound}}$) | Pred Stability ($S_{\text{pred}}$) | Composite Rel ($R$) | Route | Key Mechanism Demonstrated |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A: Prime Low Risk** | `0.012637` (1.26%) | `LOW_RISK` | `1.0000` | `0.9999` | `0.9978` (`HIGH`) | `HUMAN_REVIEW` | Single-record governance: Gate 7 blocks automated fast-tracking when macro drift is unobserved. |
| **B: Subprime High Risk** | `0.958892` (95.89%) | `HIGH_RISK` | `1.0000` | `1.0000` | `0.9715` (`HIGH`) | `HUMAN_REVIEW` | Policy-gated human-review routing; automated adverse rejections prohibited in partial mode. |
| **C: Threshold Edge** | `0.352834` (35.28%) | `HIGH_RISK` | `0.0138` | `0.0000` | `0.3949` (`LOW`) | `HUMAN_REVIEW` | Clearance is $0.0021 < 0.05$ buffer. Stability collapses to $0.0\%$; Gate 4 & 5 safety overrides escalate file. |
| **D: Schema Bounds** | N/A (HTTP 422) | N/A | N/A | N/A | N/A | N/A | Sub-minimum CIBIL ($250$) or age ($15$) immediately intercepted by Pydantic schema guards. |
| **E: Reproducibility** | `0.012637` (5/5 runs) | `LOW_RISK` | `1.0000` | `0.9999` | `0.9978` | `HUMAN_REVIEW` | 5 sequential executions confirm exact numerical determinism ($\sigma^2 = 0.000000$). |

---

## 8. Limitations & Academic Disclaimers

1. **Synthetic Bureau Credit Score Proxy:** The credit score attribute (`cibil_score`, range 300–900) is an algorithmic simulation proxy (`src/simulate_bureau_score.py`). It is **NOT** a live pull from TransUnion CIBIL or an accredited credit bureau.
2. **Model Attribution, Not Causation:** SHAP feature attributions reflect internal model split contributions in margin log-odds space; they do **NOT** represent real-world causal mechanisms.
3. **Engineering Heuristics:** Reliability weights ($25/20/20/20/15\%$) and the $\pm 0.05$ boundary buffer are engineered design heuristics, not a mathematically proven universal optimum.
4. **Single-Record Drift Scope:** Macro population drift (PSI, KS) requires batch cohorts ($N \ge 30$); it is mathematically unobserved for individual transactions ($N=1$).
5. **Prototype Decision-Support Scope:** This software is an academic engineering prototype developed for decision-support and underwriter triage. It does **NOT** issue legally binding credit contracts or adverse action notices.

---

## 9. Research Team & Project Governance

- **Institution:** Vishwakarma Institute of Technology (VIT), Pune
- **Department:** Computer Science & Engineering (IoT, CS, BT)
- **Academic Year:** 2026–27 | Semester: 5 | Project Group: 21
- **Project Title:** Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk Assessment
- **Student Inventors / Team Members:**
  - **Atharva Joshi** (GR No. 12411537, Email: `atharva.joshi24@vit.edu`)
  - **Varad Khakre** (GR No. 12414437, Email: `varad.khakre24@vit.edu`)
  - **Raghav Palod** (GR No. 12412562, Email: `raghav.palod24@vit.edu`)
- **Internal Guide:** **Prof. Anuja Mate** (Email: `anuja.mate@vit.edu`)
