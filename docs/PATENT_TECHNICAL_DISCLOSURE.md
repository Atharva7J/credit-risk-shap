# PATENT TECHNICAL DISCLOSURE SPECIFICATION

**Document Type:** Technical Invention Disclosure & Patent Support Document  
**Status:** Software Frozen / Research Milestone Complete  
**Jurisdiction Context:** Indian Patent Office (IPO) — Computer Related Inventions (CRI) Guidelines (2025)  
**Notice:** *This document constitutes a technical invention disclosure and engineering specification prepared to support patent drafting. It does not constitute formal legal advice, an official freedom-to-operate opinion, or a guarantee of patent grant or statutory patentability.*

---

## 1. Title of the Invention
**RELIABILITY-AWARE ADAPTIVE DECISION ROUTING SYSTEM AND METHOD FOR EXPLAINABLE CREDIT RISK ASSESSMENT**

---

## 2. Technical Field
The present invention relates generally to computational decision-support systems and automated predictive modeling. More particularly, the invention relates to a computer-implemented system and method for evaluating the computational reliability, boundary sensitivity, and explainability stability of machine learning inferences to dynamically route decision outcomes between automated execution pathways and human-in-the-loop review queues.

---

## 3. Background and Prior Art Problem
Automated credit risk assessment systems conventionally apply statistical models or machine learning algorithms (such as gradient boosted decision trees or deep neural networks) to evaluate applicant data and generate a probability of default. These predictions are traditionally compared against an arbitrary scalar threshold (e.g., 0.50) to output an automated approval or rejection.

However, existing automated assessment systems suffer from fundamental technical deficiencies:
1. **Uncalibrated and Misleading Probability Margins:** Standard tree ensembles optimize classification rank loss rather than calibrated posterior probabilities, leading to distorted probability outputs.
2. **Boundary Fragility:** Predictions that land adjacent to the decision cutoff are susceptible to classification flips under minute, imperceptible input variations, yet conventional systems treat high-margin and borderline decisions identically.
3. **Explanation Instability:** Post-hoc local feature attribution methods (such as standard SHAP or LIME) can generate fluctuating attributions under micro-perturbations, providing fragile explanations to human operators.
4. **Silent Degradation Under Distribution Shift:** Production machine learning models experience performance degradation when the demographic or financial distributions of incoming populations diverge from baseline training data, often without triggering diagnostic alerts.
5. **Absence of Coordinated Safety Gating:** Existing architectures lack a multi-dimensional reliability engine that couples continuous perturbation testing, boundary proximity quantification, and drift detection to dynamically veto brittle automated decisions and enforce human oversight.

There is therefore a recognized technical need for an integrated, reliability-aware decision routing architecture that continuously qualifies inference stability and boundary safety before permitting automated execution.

---

## 4. Objectives of the Invention
1. To provide a computer-implemented credit risk assessment system that estimates a calibrated default probability using a cross-validated tree ensemble.
2. To compute exact, additive feature-level explanations in model margin space for individual predictions using tree traversal algorithms.
3. To quantify empirical prediction stability and explanation stability under controlled, bounded input perturbations.
4. To continuously assess decision-boundary clearance and penalize predictions situated within an engineered ambiguity buffer.
5. To monitor population drift across production cohorts and transparently govern single-record evaluations where macro drift is unobserved.
6. To dynamically fuse multi-dimensional diagnostic metrics into a composite reliability score.
7. To provide an adaptive, multi-gate decision router that enforces deterministic safety overrides, routing fragile inferences to human underwriter queues while permitting verified inferences to proceed through automated pathways.

---

## 5. Synopsis of the Invention
The present invention discloses a reliability-aware adaptive decision routing system and method. The system receives applicant financial and demographic parameters through a client interface and validates them against structural domain guards. A calibrated gradient boosted decision tree ensemble produces a calibrated posterior default probability. An explainability engine extracts exact additive feature attributions in model margin space. 

To evaluate computational reliability, a perturbation engine subjects continuous inputs to controlled $\pm 3\%$ micro-perturbations. The system evaluates the invariance of classification outcomes (prediction stability) and the directional and rank preservation of feature attributions (explanation stability). Concurrently, a boundary reliability module evaluates clearance from the decision threshold within an engineered buffer zone, and a drift detection module monitors population distribution stability.

These diagnostic dimensions are fused by a composite reliability engine into a single normalized reliability score. A two-tier adaptive decision router evaluates the composite score against operational thresholds and executes a sequential priority hierarchy of safety override gates. Fragile, borderline, or unverified inferences are automatically intercepted and routed to human underwriter interfaces with machine-readable diagnostic rationales, preventing erroneous automated execution.

---

## 6. System Components & Numeral Mapping
The technical system comprises cooperating functional hardware and software modules identified by consistent reference numerals:

| Reference Numeral | Functional Component | Description & File Mapping |
| :--- | :--- | :--- |
| **100** | Applicant Input Interface | Interactive client UI form and API ingestion layer (`ApplicantWorkspace.tsx`, `main.py`). |
| **110** | Validation Module | Pydantic schema validation module enforcing domain and range constraints (`main.py`). |
| **120** | Feature Preparation Pipeline | ColumnTransformer executing categorical encoding and numerical imputation (`retrain_model.py`). |
| **130** | Calibrated Prediction Engine | 5-fold Platt-calibrated XGBoost classifier (`credit_risk_model.pkl`, `best_threshold.pkl`). |
| **140** | SHAP Explanation Engine | Exact Tree SHAP explainer operating in uncalibrated margin space (`src/explanation.py`). |
| **150** | Perturbation Engine | Algorithmic generator producing $N=20$ bounded $\pm 3\%$ noise vectors (`src/perturbation_engine.py`). |
| **160** | Prediction Stability Module | Invariance evaluator measuring classification consistency under noise (`src/stability.py`). |
| **170** | Explanation Stability Module | Vector evaluator measuring Cosine and Spearman attribution consistency (`src/explanation.py`). |
| **180** | Drift Detection Module | Cohort statistical divergence evaluator measuring PSI and KS statistics (`src/drift_detector.py`). |
| **190** | Data Quality Module | Boundary and plausibility validator scoring input feature integrity (`src/reliability_engine.py`). |
| **200** | Boundary Reliability Module | Proximity calculator measuring absolute threshold clearance and buffer penalty (`src/reliability_engine.py`). |
| **210** | Composite Reliability Engine | Weighted heuristic fusion engine computing normalized reliability score $R$ (`src/reliability_engine.py`). |
| **220** | Adaptive Decision Router | 7-gate priority safety override and routing decision engine (`src/decision_router.py`). |
| **230** | Human Review Interface | Specialized underwriter triage dashboard displaying diagnostics and rationale (`ResultsDashboard.tsx`). |
| **240** | Automated Routing Interface | Fast-track automated dispatch pipeline for verified, high-reliability records (`main.py`). |
| **250** | Audit & Explanation Interface | Interactive SHAP driver and Decision Boundary visualization interface (`WhyThisDecisionCard.tsx`). |

---

## 7. System Workflow
1. An applicant input vector is received at Applicant Input Interface (100) and validated by Validation Module (110).
2. Preprocessed features are fed into Calibrated Prediction Engine (130) to compute calibrated default probability $P$ and binary classification $\hat{y}$.
3. Tree SHAP Explanation Engine (140) extracts additive feature contributions $\phi_i$ in margin space.
4. Perturbation Engine (150) generates $N=20$ candidate vectors within $\pm 3\%$ bounded noise.
5. Prediction Stability Module (160) computes prediction stability $S_{\text{pred}}$ across the perturbed inputs.
6. Explanation Stability Module (170) evaluates cosine similarity and Spearman rank correlation across perturbed attributions, outputting $S_{\text{exp}}$.
7. Boundary Reliability Module (200) measures threshold clearance $\Delta = |P - \tau|$ and computes $S_{\text{bound}}$.
8. Data Quality Module (190) and Drift Detection Module (180) assess input integrity and population stability, outputting $S_{\text{dq}}$ and $S_{\text{drift}}$.
9. Composite Reliability Engine (210) aggregates the observed dimensions into composite reliability score $R$ and assigns score coverage.
10. Adaptive Decision Router (220) executes the 7-gate safety hierarchy, routing the application to Human Review Interface (230), Automated Routing Interface (240), or auxiliary triage queues.

---

## 8. Detailed Technical Description of the Architecture

### 8.1 Calibrated Inference Execution
Prediction Engine (130) utilizes an extreme gradient boosted decision tree ensemble wrapped in a 5-fold cross-validated Platt sigmoid calibration layer. The optimal operating threshold $\tau = 0.350758$ is maintained as an active system invariant. The posterior default probability satisfies:
$$P(\text{default} \mid x) = \frac{1}{1 + \exp\left(A \cdot f_{\text{XGB}}(x) + B\right)}$$
where $f_{\text{XGB}}(x)$ represents the uncalibrated margin output of the tree ensemble, and parameters $A, B$ are fitted on out-of-fold calibration data.

### 8.2 Boundary Reliability Formulation
Boundary Reliability Module (200) explicitly quantifies decision boundary clearance. Given active threshold $\tau$ and an engineered safety buffer $\delta = 0.05$, the boundary reliability metric $S_{\text{bound}}$ is formulated as:
$$S_{\text{bound}} = \min\left(1.0, \frac{|P - \tau|}{\delta}\right)$$
When predicted probability $P$ resides within the buffer zone $[ \tau - \delta, \tau + \delta ]$, $S_{\text{bound}}$ drops proportionally toward zero, reflecting heightened decision ambiguity.

---

## 9. Reliability Engine Mechanism
Composite Reliability Engine (210) synthesizes five complementary diagnostic signals using engineered design weights:
- Prediction Stability ($w_1 = 0.25$)
- Boundary Reliability ($w_2 = 0.20$)
- Population Drift ($w_3 = 0.20$)
- Explanation Stability ($w_4 = 0.20$)
- Data Quality ($w_5 = 0.15$)

In single-record evaluation mode, population drift is mathematically unobservable for $N=1$. The engine sets `drift_status = "UNOBSERVED"`, records score coverage as $0.80$, and re-weights the four observable dimensions over their normalized sum:
$$R_{\text{partial}} = \frac{0.25 \cdot S_{\text{pred}} + 0.20 \cdot S_{\text{bound}} + 0.20 \cdot S_{\text{exp}} + 0.15 \cdot S_{\text{dq}}}{0.80}$$

---

## 10. Stability Engine Mechanism
Perturbation Engine (150) subjects continuous attributes to micro-perturbations:
$$x_{i,\text{perturbed}}^{(k)} = \text{clamp}\left(x_i + \epsilon_i^{(k)}, \text{min}_i, \text{max}_i\right), \quad \epsilon_i^{(k)} \sim \mathcal{N}(0, \sigma_i^2), \quad k=1, \dots, 20$$
Prediction Stability Module (160) computes:
$$S_{\text{pred}} = \frac{1}{N} \sum_{k=1}^N \mathbb{I}\left(\hat{y}^{(k)} == \hat{y}^{(0)}\right)$$
Explanation Stability Module (170) evaluates the perturbed SHAP attribution vectors against the baseline attribution vector:
$$S_{\text{exp}} = 0.5 \cdot \max(0, \cos(\mathbf{\phi}^{(0)}, \mathbf{\phi}^{(k)})) + 0.5 \cdot \max(0, \rho_{\text{spearman}}(\mathbf{\phi}^{(0)}, \mathbf{\phi}^{(k)}))$$

---

## 11. Explanation Mechanism
Tree SHAP Explanation Engine (140) extracts the underlying tree graph and computes exact feature contributions $\phi_i$ satisfying the additive efficiency property:
$$\text{margin}(x) = \phi_0 + \sum_{i=1}^d \phi_i(x)$$
Features with positive attributions ($\phi_i > 0$) increase default risk, while negative attributions ($\phi_i < 0$) decrease default risk. The attributions reflect statistical associations within the tree ensemble rather than real-world causal mechanisms.

---

## 12. Drift & Data Quality Mechanism
Data Quality Module (190) evaluates input features against hard domain bounds and historical percentiles, deducting penalties for missingness or out-of-range anomalies. Drift Detection Module (180) monitors incoming cohorts ($N \ge 30$) against baseline distribution parameters stored in `reference_stats.json` using the Population Stability Index:
$$\text{PSI} = \sum_{j=1}^K (T_j - B_j) \cdot \ln\left(\frac{T_j}{B_j}\right)$$
A threshold of $\text{PSI} > 0.25$ triggers macro-drift safety overrides.

---

## 13. Boundary Mechanism
The boundary mechanism enforces strict safety clearance. Because standard models can exhibit high probability confidence even when positioned adjacent to a threshold, the boundary module flags instances where $|P - \tau| < 0.05$, preventing automated approvals or denials from executing without human underwriter confirmation.

---

## 14. Adaptive Routing Mechanism (7-Gate Priority Hierarchy)
Adaptive Decision Router (220) enforces an ordered, deterministic priority gate hierarchy:
1. **Gate 1 (Data Quality Failure):** $S_{\text{dq}} < 0.60 \implies$ `DATA_VERIFICATION`
2. **Gate 2 (Missing Vital Features):** Vital features missing $\implies$ `INSUFFICIENT_DATA`
3. **Gate 3 (Elevated Population Drift):** Batch $\text{PSI} > 0.25 \implies$ `HUMAN_REVIEW`
4. **Gate 4 (Decision Boundary Proximity):** $|P - \tau| < 0.05 \implies$ `HUMAN_REVIEW`
5. **Gate 5 (Prediction Instability):** $S_{\text{pred}} < 0.80 \implies$ `HUMAN_REVIEW`
6. **Gate 6 (Composite Reliability Deficit):** $R < 0.70 \implies$ `HUMAN_REVIEW`
7. **Gate 7 (Partial-Mode Governance Policy):** Partial mode active with `allow_automation_in_partial_mode = False` $\implies$ `HUMAN_REVIEW`

If all gates clear and $R \ge 0.70$, the inference is routed to `AUTOMATED_LOW_RISK` (if $P < \tau$) or `AUTOMATED_HIGH_RISK` (if $P \ge \tau$).

---

## 15. Experimental Validation
The technical architecture was validated using standardized empirical scenarios (Scenarios A through F):
- **Scenario A (Prime Low Risk):** $P = 0.012637$, $S_{\text{bound}} = 1.0000$, $S_{\text{pred}} = 0.9999$, $S_{\text{exp}} = 0.9913$, $R = 0.9978$, Route = `HUMAN_REVIEW` (via Gate 7 single-record governance).
- **Scenario B (Subprime High Risk):** $P = 0.958892$, $S_{\text{bound}} = 1.0000$, $S_{\text{pred}} = 1.0000$, $S_{\text{dq}} = 0.8500$, $R = 0.9715$, Route = `HUMAN_REVIEW` (via Gate 7 policy-gated routing).
- **Scenario C (Threshold Edge):** $P = 0.352834$, $|P - \tau| = 0.002076 < 0.05$, $S_{\text{bound}} = 0.0138$, $S_{\text{pred}} = 0.0000$, $R = 0.3949$, Route = `HUMAN_REVIEW` (via Gates 4, 5, 6, and 7 overrides).
- **Scenario D (Schema Validation):** Out-of-bounds inputs (CIBIL 250, 950; Age 15) correctly rejected with HTTP 422.
- **Scenario E (Reproducibility):** 5 sequential executions demonstrated exact numerical determinism.
- **Scenario F (Batch Drift):** Elevated cohort drift ($\text{PSI} = 0.3812$) triggered Gate 3 human review escalation.

---

## 16. Best Method of Performance
The best method for performing the invention comprises:
1. Executing the backend as an asynchronous FastAPI application running on an ASGI server (Uvicorn).
2. Serving the compiled React 19 single-page application statically from the FastAPI server.
3. Ingesting applicant records via JSON HTTP POST requests to `/predict`.
4. Deriving loan-to-income ratio automatically from income and loan amount.
5. Evaluating calibrated predictions using a 5-fold Platt-calibrated XGBoost pipeline with decision threshold $\tau = 0.350758$.
6. Extracting additive Tree SHAP local attributions in margin space.
7. Generating $N=20$ candidate vectors with bounded $\pm 3\%$ noise to evaluate prediction stability and explanation stability.
8. Evaluating threshold distance and enforcing boundary buffer clearance $\delta = 0.05$.
9. Synthesizing composite reliability with partial-mode normalization.
10. Executing the 7-gate decision router to triage outputs between automated execution and human underwriter review queues.

---

## 17. Industrial Applicability
The invention possesses concrete industrial applicability across commercial banking, microfinance, digital lending platforms, peer-to-peer lending exchanges, and regulatory audit compliance systems. By providing an automated mechanism to detect fragile, borderline, or out-of-distribution inferences and route them to human underwriters, financial institutions can reduce credit default losses, maintain regulatory compliance with fair lending explainability mandates, and optimize human labor allocation.

---

## 18. Recognized Limitations
1. Credit score data is generated via an algorithmic proxy (`src/simulate_bureau_score.py`), not a live credit bureau API.
2. Local feature attributions represent internal tree model attributions, not real-world causal mechanisms.
3. Dimension weights ($25/20/20/20/15\%$) and boundary buffer ($\pm 0.05$) are engineered heuristics.
4. Macro population drift cannot be computed for single-record evaluations ($N=1$).
5. The system serves as an assistive decision-support tool and does not issue legally binding loan contracts.

---

## 19. Candidate Technical Claim Concepts (For Patent Counsel Review)

### Claim Concept 1 (System Claim):
A reliability-aware adaptive decision routing system for explainable credit risk assessment, comprising:
- an applicant input interface configured to receive applicant financial attributes;
- a calibrated prediction engine comprising a tree ensemble and a probability calibration layer, configured to generate a calibrated posterior default probability;
- an explainability engine configured to extract additive feature attribution vectors in model margin space;
- a perturbation engine configured to generate a plurality of perturbed feature vectors by applying bounded micro-perturbations to continuous numerical attributes;
- a stability evaluation engine configured to evaluate prediction stability and explanation stability across the perturbed feature vectors;
- a boundary reliability module configured to quantify probability clearance relative to a predetermined decision threshold within an engineered safety buffer zone;
- a composite reliability engine configured to synthesize prediction stability, explanation stability, boundary reliability, and data quality into a composite reliability score; and
- an adaptive decision router configured to execute an ordered hierarchy of safety override gates, wherein an inference landing within said safety buffer zone or exhibiting degraded stability is automatically intercepted and routed to a human review queue.

### Claim Concept 2 (Method Claim):
A computer-implemented method for reliability-aware adaptive decision routing, comprising:
- receiving and validating an applicant financial data record;
- computing a calibrated default probability utilizing a calibrated gradient boosted decision tree ensemble;
- computing local feature attributions using a tree traversal algorithm;
- perturbing continuous attributes of said record to generate a plurality of candidate records;
- computing a prediction stability metric measuring classification invariance across said candidate records;
- computing an explanation stability metric measuring directional and rank consistency of feature attributions across said candidate records;
- computing a boundary reliability score based on absolute probability distance to an active decision threshold;
- synthesizing said stability metrics and boundary reliability score into a composite reliability score; and
- adaptively routing said applicant record to either an automated execution queue or a human inspection queue based on said composite score and a plurality of deterministic safety override gates.

---

## 20. Figure Reference Table
Consistent component reference numerals mapped across all technical drawings:

| Numeral | Component Designation | Description |
| :--- | :--- | :--- |
| **100** | Applicant Input Interface | Input collection and web form layer |
| **110** | Validation Module | Pydantic schema validation and bounds checker |
| **120** | Feature Preparation Pipeline | Imputation and one-hot encoding transformer |
| **130** | Calibrated Prediction Engine | 5-fold Platt-calibrated XGBoost classifier |
| **140** | SHAP Explanation Engine | Local TreeExplainer attribution generator |
| **150** | Perturbation Engine | Micro-perturbation generator ($\pm 3\%$ noise) |
| **160** | Prediction Stability Module | Classification consistency evaluator |
| **170** | Explanation Stability Module | Cosine and Spearman attribution stability evaluator |
| **180** | Drift Detection Module | PSI and KS cohort distribution shift monitor |
| **190** | Data Quality Module | Bounds and economic plausibility validator |
| **200** | Boundary Reliability Module | Threshold proximity and clearance evaluator |
| **210** | Composite Reliability Engine | Multi-dimensional heuristic reliability fusion |
| **220** | Adaptive Decision Router | 7-gate safety override and routing engine |
| **230** | Human Review Interface | Underwriter review and diagnostic display |
| **240** | Automated Routing Interface | Automated approval/rejection pipeline |
| **250** | Audit & Explanation Interface | Interactive visualization of SHAP and boundary continuum |
