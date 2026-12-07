# SYSTEM ARCHITECTURE SPECIFICATION

**System Title:** Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk Assessment  
**Architecture Version:** 1.0 (Frozen)  
**Primary Execution Entry:** `main.py`  
**API Specification:** OpenAPI 3.1.0 (`GET /openapi.json`, `GET /docs`)  
**Frontend Engine:** React 19 + TypeScript Single-Page Application (Compiled to `static/`)  

---

## 1. Architectural Overview & System Flow

The system is designed as an integrated, multi-stage processing pipeline that transforms raw applicant financial and demographic inputs into an explainable, reliability-qualified, and safety-gated operational routing decision.

```
       +--------------------------------------------------------------+
       |                  Frontend Presentation Layer                 |
       |  React 19 / TypeScript SPA (Vite, Tailwind v4, Motion)       |
       |  Location: frontend/src/  |  Compiled: static/index.html     |
       +------------------------------+-------------------------------+
                                      | HTTP POST /predict (JSON)
                                      v
       +--------------------------------------------------------------+
       |                     FastAPI Gateway Layer                    |
       |  File: main.py  |  Runtime: Uvicorn ASGI Server              |
       |  CORS Middleware, Static File Mounting, Health Endpoints     |
       +------------------------------+-------------------------------+
                                      |
                                      v
       +--------------------------------------------------------------+
       |               Stage 1: Input Validation & Guards             |
       |  File: main.py (Pydantic v2 LoanApplication Schema)          |
       |  Enforces: Age [18-100], Income >= 0, CIBIL [300-900], etc.  |
       +------------------------------+-------------------------------+
                                      | Validated applicant DataFrame
                                      v
       +--------------------------------------------------------------+
       |            Stage 2: Calibrated XGBoost Prediction            |
       |  Artifact: credit_risk_model.pkl (wrapped Pipeline)          |
       |  Underlying: ColumnTransformer -> XGBClassifier              |
       |  Calibration: CalibratedClassifierCV (5-Fold Platt Sigmoid)  |
       |  Threshold: best_threshold.pkl (tau = 0.350758)              |
       +------------------------------+-------------------------------+
                                      | Calibrated Probability P, Margin
                                      v
       +--------------------------------------------------------------+
       |               Stage 3: Tree SHAP Local Attribution           |
       |  File: src/explanation.py (shap.TreeExplainer)               |
       |  Extracts uncalibrated trees; computes additive log-odds phi |
       +------------------------------+-------------------------------+
                                      | Base SHAP vector, margin values
                                      v
       +--------------------------------------------------------------+
       |         Stage 4: Controlled Input Perturbation Engine        |
       |  File: src/perturbation_engine.py                            |
       |  Generates N=20 perturbed vectors (bounded +/-3% noise)      |
       +------------------------------+-------------------------------+
                                      | 20 Perturbed feature vectors
                                      v
       +--------------------------------------------------------------+
       |            Stage 5: Prediction Stability Evaluation          |
       |  File: src/stability.py                                      |
       |  Evaluates prediction consistency under input perturbation   |
       |  Output: Prediction Stability S_pred in [0, 1]               |
       +------------------------------+-------------------------------+
                                      |
                                      v
       +--------------------------------------------------------------+
       |            Stage 6: Explanation Stability Evaluation         |
       |  File: src/explanation.py                                    |
       |  Cosine similarity (direction) + Spearman rank correlation   |
       |  Output: Explanation Stability S_exp in [0, 1]               |
       +------------------------------+-------------------------------+
                                      |
                                      v
       +--------------------------------------------------------------+
       |          Stage 7: Population Drift & Data Quality Checks     |
       |  File: src/drift_detector.py & src/reliability_engine.py     |
       |  Single-Record: drift_status = 'UNOBSERVED', coverage = 80%  |
       |  Batch Mode: PSI & KS against reference_stats.json           |
       |  Data Quality: Evaluates range plausibility S_dq in [0, 1]   |
       +------------------------------+-------------------------------+
                                      |
                                      v
       +--------------------------------------------------------------+
       |          Stage 8: Decision Boundary Reliability Engine       |
       |  File: src/reliability_engine.py                             |
       |  Clearance: Delta = |P - tau|; Buffer delta = 0.05           |
       |  Output: Boundary Reliability S_bound in [0, 1]              |
       +------------------------------+-------------------------------+
                                      |
                                      v
       +--------------------------------------------------------------+
       |             Stage 9: Composite Reliability Engine            |
       |  File: src/reliability_engine.py                             |
       |  Weighted heuristic fusion across 5 diagnostic dimensions    |
       |  Output: Composite Score R in [0, 1], Level (HIGH/MED/LOW)   |
       +------------------------------+-------------------------------+
                                      |
                                      v
       +--------------------------------------------------------------+
       |          Stage 10: 7-Gate Adaptive Decision Router           |
       |  File: src/decision_router.py                                |
       |  Priority Gates: Data Quality -> Data Completeness ->        |
       |  Drift -> Boundary -> Stability -> Reliability -> Policy     |
       +------------------------------+-------------------------------+
                                      |
                                      v
       +--------------------------------------------------------------+
       |               Final Operational Route & Payload              |
       |  Route: AUTOMATED_LOW_RISK, AUTOMATED_HIGH_RISK,             |
       |         HUMAN_REVIEW, DATA_VERIFICATION, INSUFFICIENT_DATA   |
       |  Payload: Risk metrics, SHAP factors, gate telemetry,       |
       |           audit rationale, and academic disclaimers          |
       +--------------------------------------------------------------+
```

---

## 2. Concrete Module & File Specifications

### 2.1 Web Server & API Gateway: `main.py`
- **Framework:** FastAPI `0.115.0` running under Uvicorn ASGI server.
- **Static Mounting:** Mounts `static/` at `/` using Starlette `StaticFiles(directory="static", html=True)`. All client routes resolve to `index.html`.
- **Primary Endpoint:** `POST /predict`
  - Consumes `LoanApplication` schema.
  - Automatically derives `loan_percent_income = loan_amnt / person_income`.
  - Executes sequential pipeline calls into `src/` modules.
  - Returns `FullPredictionResponse` JSON payload.
- **Diagnostic Endpoints:** `GET /`, `GET /docs` (Swagger UI), `GET /openapi.json`.

### 2.2 Input Schema & Validation: `main.py` (Pydantic v2)
- Validates 12 input features with strict range boundaries:
  - `person_age`: `18 <= age <= 100`
  - `person_income`: `income >= 0.0` (Frontend enforces `> 0` to compute loan-to-income ratio)
  - `person_home_ownership`: Enum (`['RENT', 'MORTGAGE', 'OWN', 'OTHER']`)
  - `person_emp_length`: `0.0 <= emp_length <= 60.0`
  - `loan_intent`: Enum (`['PERSONAL', 'EDUCATION', 'MEDICAL', 'VENTURE', 'HOMEIMPROVEMENT', 'DEBTCONSOLIDATION']`)
  - `loan_grade`: Enum (`['A', 'B', 'C', 'D', 'E', 'F', 'G']`)
  - `loan_amnt`: `loan_amnt > 0.0`
  - `loan_int_rate`: `0.0 <= rate <= 40.0`
  - `cb_person_default_on_file`: Enum (`['Y', 'N']`)
  - `cb_person_cred_hist_length`: `0 <= hist <= 60`
  - `cibil_score`: `300.0 <= score <= 900.0` (Synthetic bureau proxy score)
  - `loan_percent_income`: Derived float `[0.0, 1.0]`

### 2.3 Model & Calibration Engine: `credit_risk_model.pkl` & `best_threshold.pkl`
- **Base Classifier:** `xgboost.XGBClassifier` configured with `scale_pos_weight` to address default class imbalance.
- **Preprocessing:** `sklearn.compose.ColumnTransformer` executing numerical median imputation and categorical `OneHotEncoder(handle_unknown='ignore')`.
- **Calibration Wrapper:** `sklearn.calibration.CalibratedClassifierCV` using 5-fold cross-validation with Platt sigmoid calibration (`method='sigmoid'`).
- **Optimal Decision Threshold:** $\tau = 0.35075788898642135$, derived via validation set $F_1$ score optimization (`best_threshold.pkl`).
- **Probability Output:** Posterior default probability $P(\text{default} \mid x) \in [0, 1]$.

### 2.4 Explainability Engine: `src/explanation.py`
- **Explainer:** `shap.TreeExplainer` initialized by extracting the raw underlying `XGBClassifier` from inside the calibration wrapper.
- **Attribution Space:** Operates in additive model margin (log-odds) space:
  $$\text{margin}(x) = \text{base\_value} + \sum_{i=1}^{d} \phi_i(x)$$
- **Factor Decomposition:** Partitions attributions into:
  - Top Risk Factors ($+\phi_i$): Drivers increasing probability of default.
  - Top Protective Factors ($-\phi_i$): Drivers decreasing probability of default.

### 2.5 Controlled Perturbation Engine: `src/perturbation_engine.py`
- **Sample Generation:** Generates $N=20$ candidate vectors for a given applicant.
- **Perturbation Mechanics:** Applies bounded Gaussian and uniform noise to continuous numerical features (age, income, loan amount, interest rate, employment length, credit history length, bureau score proxy).
- **Scale:** Perturbation radius is constrained to approximately $\pm 3\%$ of the feature's baseline value, strictly bounded by domain min/max constraints.
- **Categorical Preservation:** Categorical features (home ownership, loan intent, loan grade, prior default) are held invariant to maintain structural validity.

### 2.6 Stability Engines: `src/stability.py` & `src/explanation.py`
- **Prediction Stability ($S_{\text{pred}}$):**
  - Measures the proportion of the $N=20$ perturbed inputs that yield the exact same binary classification as the baseline input:
    $$S_{\text{pred}} = \frac{1}{N} \sum_{k=1}^N \mathbb{I}\left(\hat{y}^{(k)} == \hat{y}^{(0)}\right)$$
  - Severely penalizes classification flips near the threshold.
- **Explanation Stability ($S_{\text{exp}}$):**
  - Evaluates directional and rank consistency of SHAP attribution vectors across perturbed samples:
    $$S_{\text{exp}} = 0.5 \cdot \max(0, \cos(\theta)) + 0.5 \cdot \max(0, \rho_{\text{spearman}})$$

### 2.7 Distribution Drift & Data Quality: `src/drift_detector.py`
- **Reference Baseline:** `reference_stats.json` containing pre-computed distribution parameters (means, standard deviations, quantile bins, categorical frequencies) across 32,581 training records.
- **Single-Record Mode:** When evaluated on a single applicant ($N=1$), population-level drift is mathematically unobserved. The system sets:
  - `drift_observed = False`
  - `drift_status = "UNOBSERVED"`
  - `drift_score = None` (`null`)
- **Batch Evaluation:** When $N \ge 30$, evaluates Population Stability Index (PSI), Kolmogorov-Smirnov test $p$-values, and Total Variation Distance.

### 2.8 Decision Boundary & Composite Reliability: `src/reliability_engine.py`
- **Boundary Clearance:**
  $$\Delta = |P - \tau|$$
  $$S_{\text{bound}} = \min\left(1.0, \frac{\Delta}{0.05}\right)$$
- **Composite Score Fusion ($R$):**
  - Full Batch Mode (5 dimensions):
    $$R = 0.25 \cdot S_{\text{pred}} + 0.20 \cdot S_{\text{bound}} + 0.20 \cdot S_{\text{drift}} + 0.20 \cdot S_{\text{exp}} + 0.15 \cdot S_{\text{dq}}$$
  - Single-Record Partial Mode (Drift unobserved, coverage = $80\%$):
    Weights are re-normalized across the 4 observed dimensions ($\sum w_{\text{obs}} = 0.80$):
    $$R_{\text{partial}} = \frac{0.25 \cdot S_{\text{pred}} + 0.20 \cdot S_{\text{bound}} + 0.20 \cdot S_{\text{exp}} + 0.15 \cdot S_{\text{dq}}}{0.80}$$
- **Reliability Tier:** Categorized into `HIGH` ($R \ge 0.85$), `MEDIUM` ($0.70 \le R < 0.85$), or `LOW` ($R < 0.70$).

### 2.9 Adaptive Decision Router: `src/decision_router.py`
- **Architecture:** 7-gate sequential priority architecture enforcing defense-in-depth safety overrides:
  - `GATE_1_DATA_QUALITY_OVERRIDE`: $S_{\text{dq}} < 0.60 \implies$ `DATA_VERIFICATION`
  - `GATE_2_MISSING_VITAL_FEATURES`: Missing vital fields $\implies$ `INSUFFICIENT_DATA`
  - `GATE_3_HIGH_DRIFT_OVERRIDE`: Batch drift $> 0.25 \implies$ `HUMAN_REVIEW`
  - `GATE_4_BOUNDARY_PROXIMITY_OVERRIDE`: $|P - \tau| < 0.05 \implies$ `HUMAN_REVIEW`
  - `GATE_5_PREDICTION_INSTABILITY_OVERRIDE`: $S_{\text{pred}} < 0.80 \implies$ `HUMAN_REVIEW`
  - `GATE_6_COMPOSITE_RELIABILITY_DEFICIT`: $R < 0.70 \implies$ `HUMAN_REVIEW`
  - `GATE_7_PARTIAL_MODE_POLICY_OVERRIDE`: Partial mode with `allow_automation_in_partial_mode = False` $\implies$ `HUMAN_REVIEW`
- **Operational Routes:** `AUTOMATED_LOW_RISK`, `AUTOMATED_HIGH_RISK`, `HUMAN_REVIEW`, `DATA_VERIFICATION`, `INSUFFICIENT_DATA`.

---

## 3. Frontend Architecture: `frontend/src/` & `static/`

The frontend is a modern, high-performance Single Page Application built with React 19, TypeScript, Vite, Tailwind CSS v4, Motion, and TanStack Query:
- **`ApplicantWorkspace.tsx`:** Left-pane interactive applicant form with live LTI derivation, scenario presets, and Zod client-side validation.
- **`ResultsDashboard.tsx`:** Right-pane assessment command center displaying decision banner, primary rationale, and progressive disclosure cards.
- **`WhyThisDecisionCard.tsx`:** Narrative explanation interface housing the single canonical Decision Boundary Continuum graphic and primary drivers.
- **`ReliabilityCard.tsx`:** Radar visualization and 5-dimension breakdown detailing stability, coverage, and unobserved drift handling.
- **`ShapAttributionCard.tsx`:** Interactive bar charts displaying positive and negative additive feature contributions.
- **`AdvancedDiagnosticsCard.tsx`:** Collapsible deep diagnostic telemetry for underwriter audit.
- **`DecisionPipelineExplainer.tsx`:** Compact 4-beat visual summary of the pipeline architecture.
