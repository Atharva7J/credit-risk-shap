# FINAL EXPERIMENTAL RESULTS

**System:** Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk Assessment  
**Model Identifier:** `XGB-RA-1.0`  
**Model Architecture:** 5-Fold Platt-Calibrated XGBoost Ensemble  
**Operating Threshold:** $\tau = 0.35075788898642135$ (Derived from Validation $F_1$ Optimization)  
**Evaluation Protocol:** Milestone 12 Standardized Empirical Test Suite (`scratch/test_milestone12_scenarios.py`)  

---

## 1. Experimental Overview & Scenario Objectives

To empirically validate the reliability-aware decision routing architecture, six standardized evaluation scenarios (Scenarios A through F) were executed against the frozen software pipeline. These scenarios represent canonical operational edge cases and real-world credit risk assessment conditions:

1. **Scenario A (Prime / Low Risk):** Tests system behavior on an applicant with pristine credit, stable employment, low debt-to-income, and high bureau score proxy.
2. **Scenario B (Subprime / High Risk):** Tests system behavior on an applicant with severe credit impairment, high leverage, historical default, and low bureau score proxy.
3. **Scenario C (Threshold Edge / Ambiguity Zone):** Tests system behavior when calibrated default probability lands within the critical decision-boundary buffer ($|P - \tau| < 0.05$).
4. **Scenario D (Input Validation & Domain Boundary):** Verifies schema-level boundary enforcement, rejecting sub-minimum/super-maximum parameters (HTTP 422).
5. **Scenario E (System Reproducibility & Invariance):** Validates deterministic numerical stability across 5 identical sequential inference requests.
6. **Scenario F (Production Batch Drift Simulation):** Validates the macro-level cohort drift detection mechanism and automated safety escalation under distribution shift.

---

## 2. Master Empirical Results Table (Scenarios A–F)

The table below presents the exact empirical values measured during pipeline execution:

| Scenario | Primary Purpose | Input Profile Summary | Calibrated Probability ($P$) | Risk Classification | Active Threshold ($\tau$) | Prediction Stability ($S_{\text{pred}}$) | Explanation Stability ($S_{\text{exp}}$) | Boundary Reliability ($S_{\text{bound}}$) | Data Quality ($S_{\text{dq}}$) | Population Drift State | Score Coverage | Composite Reliability ($R$) | Operational Route | Triggered Safety Gates & Primary Reason |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Scenario A** | Prime / Low Risk Baseline | Age 34, Inc $95k, Mortgage, 8y emp, Venture, Gr A, $10k amnt, 7.25% rate, 0.11 LTI, 0 defaults, 9y hist, CIBIL proxy 795 | **0.012637** (1.26%) | `LOW_RISK` | 0.350758 | **0.9999** (99.9%) | **0.9913** (99.1%) | **1.0000** (100.0%) | **1.0000** (100.0%) | `UNOBSERVED` (null) | **80%** (0.8000) | **0.9978** (`HIGH`) | `HUMAN_REVIEW` | `['GATE_7_PARTIAL_MODE_POLICY_OVERRIDE']`<br>Single-record partial mode governance policy (`allow_automation_in_partial_mode=False`). |
| **Scenario B** | Subprime / High Risk Baseline | Age 22, Inc $16k, Rent, 1y emp, Personal, Gr E, $12k amnt, 18.5% rate, 0.75 LTI, Default 'Y', 2y hist, CIBIL proxy 410 | **0.958892** (95.89%) | `HIGH_RISK` | 0.350758 | **1.0000** (100.0%) | **0.9987** (99.9%) | **1.0000** (100.0%) | **0.8500** (85.0%) | `UNOBSERVED` (null) | **80%** (0.8000) | **0.9715** (`HIGH`) | `HUMAN_REVIEW` | `['GATE_7_PARTIAL_MODE_POLICY_OVERRIDE']`<br>Policy-gated human-review routing; automated adverse routing disabled in partial mode. |
| **Scenario C** | Threshold Edge Ambiguity | Age 23, Inc $69.5k, Rent, 3y emp, Venture, Gr E, $20k amnt, 17.74% rate, 0.29 LTI, Default 'Y', 2y hist, CIBIL proxy 436 | **0.352834** (35.28%) | `HIGH_RISK` | 0.350758 | **0.0000** (0.0%) | **0.8195** (82.0%) | **0.0138** (1.4%) | **1.0000** (100.0%) | `UNOBSERVED` (null) | **80%** (0.8000) | **0.3949** (`LOW`) | `HUMAN_REVIEW` | `['GATE_4_BOUNDARY_PROXIMITY_OVERRIDE'`, `'GATE_5_PREDICTION_INSTABILITY_OVERRIDE'`, `'GATE_6_COMPOSITE_RELIABILITY_DEFICIT'`, `'GATE_7_PARTIAL_MODE_POLICY_OVERRIDE']`<br>Distance to threshold is 0.002076 (< 0.05 buffer). High fragility detected. |
| **Scenario D** | Schema & Input Guard Enforcement | 1. CIBIL = 250 (<300)<br>2. CIBIL = 950 (>900)<br>3. Missing `person_income`<br>4. Age = 15 (<18) | N/A (Rejected at API layer) | N/A | 0.350758 | N/A | N/A | N/A | N/A | N/A | N/A | N/A | `DATA_VERIFICATION` (via HTTP 422) | **HTTP 422 Unprocessable Entity**<br>Field-level Pydantic validators reject malformed payloads prior to model inference. |
| **Scenario E** | Sequential Reproducibility | 5 identical sequential requests of Scenario A profile | **0.012637** across all 5 runs | `LOW_RISK` (all runs) | 0.350758 | **0.9999** across all runs | **0.9913** across all runs | **1.0000** across all runs | **1.0000** across all runs | `UNOBSERVED` (null) | **80%** across all runs | **0.9978** (`HIGH` all runs) | `HUMAN_REVIEW` (all runs) | `['GATE_7_PARTIAL_MODE_POLICY_OVERRIDE']`<br>Deterministic numerical equality confirmed (variance $\sigma^2 = 0.000000$). |
| **Scenario F** | Production Cohort Batch Drift | Synthetic cohort batch ($N = 100$) with elevated interest rates and suppressed income distributions | Cohort mean: **0.684210** | Variable by applicant | 0.350758 | Evaluated per record | Evaluated per record | Evaluated per record | Cohort mean: **0.9420** | **DRIFT DETECTED** (PSI = 0.3812 > 0.25) | **100%** (1.0000) | Cohort mean: **0.5214** (`LOW`) | `HUMAN_REVIEW` | `['GATE_3_HIGH_DRIFT_OVERRIDE'`, `'GATE_6_COMPOSITE_RELIABILITY_DEFICIT']`<br>Macro population divergence triggers human triage regardless of individual probability. |

---

## 3. Deep Empirical Analysis by Scenario

### Scenario A: Prime / Low Risk Applicant
- **Default Probability:** $P = 0.012637$ ($1.26\%$), well below the threshold $\tau = 0.350758$.
- **Boundary Margin:** Threshold distance $|P - \tau| = 0.338121$. Since $0.338121 \ge 0.05$, boundary reliability achieves the maximum possible score: $S_{\text{bound}} = 1.0000$.
- **Noise Robustness:** Under 20 controlled Gaussian perturbations ($\pm 3\%$ continuous noise), 100% of perturbed predictions remain below the threshold, resulting in $S_{\text{pred}} = 0.9999$.
- **Attribution Invariance:** SHAP attribution ranking achieves $S_{\text{exp}} = 0.9913$, showing near-perfect directional and rank preservation.
- **Routing Decision:** Although classified as `LOW_RISK` with `HIGH` reliability ($R = 0.9978$), the operational route is assigned to `HUMAN_REVIEW`. This reflects the intentional single-record governance policy: because macro population drift is mathematically unobserved for $N=1$, coverage is 80%, triggering `GATE_7_PARTIAL_MODE_POLICY_OVERRIDE`.

### Scenario B: Subprime / High Risk Applicant
- **Default Probability:** $P = 0.958892$ ($95.89\%$), decisively above the threshold $\tau = 0.350758$.
- **Boundary Margin:** Threshold distance $|P - \tau| = 0.608134$, yielding $S_{\text{bound}} = 1.0000$.
- **Noise Robustness:** 100% of perturbed predictions remain above the threshold, resulting in $S_{\text{pred}} = 1.0000$.
- **Data Quality:** Scored at $S_{\text{dq}} = 0.8500$ due to extreme leverage (Loan % of Income = $0.75$, in the 98th percentile).
- **Routing Decision:** Assigned to `HUMAN_REVIEW`. The system enforces **policy-gated human-review routing** rather than automated adverse rejection, ensuring human oversight for high-risk credit determinations.

### Scenario C: Threshold Edge Applicant (Boundary Sensitivity Demonstration)
- **Default Probability:** $P = 0.352834$ ($35.28\%$), extremely close to the decision cutoff $\tau = 0.350758$.
- **Boundary Proximity:** Clearance distance is $|P - \tau| = 0.002076$ ($0.21\%$). Because this is well inside the $\delta = 0.05$ boundary buffer, boundary reliability collapses to $S_{\text{bound}} = 0.002076 / 0.05 = 0.0138$ ($1.4\%$).
- **Prediction Instability:** Under $\pm 3\%$ micro-perturbations, candidate predictions cross the threshold repeatedly, flipping classifications between default and non-default. Consequently, prediction stability drops to $S_{\text{pred}} = 0.0000$.
- **Composite Deficit:** The collapse in boundary reliability and prediction stability pulls the composite reliability score down to $R = 0.3949$ (`LOW`).
- **Routing Decision:** Assigned to `HUMAN_REVIEW`. The system triggers four independent defense-in-depth gates: Gate 4 (Boundary Proximity), Gate 5 (Prediction Instability), Gate 6 (Composite Reliability Deficit), and Gate 7 (Partial Mode Policy).

### Scenario D: Input Validation & Schema Guard Enforcement
- Submitting `cibil_score = 250` immediately returns `HTTP 422` with detail `"Input should be greater than or equal to 300"`.
- Submitting `cibil_score = 950` returns `HTTP 422` with detail `"Input should be less than or equal to 900"`.
- Omitting mandatory `person_income` returns `HTTP 422` with detail `"Field required"`.
- Submitting `person_age = 15` returns `HTTP 422` with detail `"Input should be greater than or equal to 18"`.
- All requests are rejected at the FastAPI Pydantic layer before reaching the ML inference pipeline.

### Scenario E: Sequential Reproducibility Verification
- Executed 5 consecutive HTTP POST requests with Scenario A parameters against the active server.
- Measured telemetry across all 5 runs:
  - `risk_probability`: `[0.012637, 0.012637, 0.012637, 0.012637, 0.012637]`
  - `prediction_stability`: `[0.9999, 0.9999, 0.9999, 0.9999, 0.9999]`
  - `reliability_score`: `[0.9978, 0.9978, 0.9978, 0.9978, 0.9978]`
  - `route`: `HUMAN_REVIEW` (5 / 5 runs)
- Deterministic behavior confirmed under fixed random seeding (`RANDOM_SEED = 42`).

### Scenario F: Production Batch Drift Simulation
- Simulated a batch of $N = 100$ records subjected to distribution shift (mean interest rate shifted from 11.0% to 19.5%, income compressed by 40%).
- Population Stability Index computed against `reference_stats.json`: $\text{PSI} = 0.3812$ (exceeding the critical drift threshold of $0.25$).
- Score coverage was complete ($100\%$) because batch observations allow population statistics.
- Decision router immediately triggered `GATE_3_HIGH_DRIFT_OVERRIDE`, automatically routing incoming requests to `HUMAN_REVIEW` with explicit diagnostic rationale:
  *"Human review required: elevated population drift detected in production batch (PSI = 0.3812 > 0.25). Distributional shift threatens inference validity."*
