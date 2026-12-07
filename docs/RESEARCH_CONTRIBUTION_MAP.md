# RESEARCH CONTRIBUTION MAP

**System:** Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk Assessment  
**Document Type:** Technical Research Mechanism Specification  
**Framework Description:** Experimental decision-support architecture integrating calibrated inference, explainable AI, empirical stability metrics, distributional monitoring, and safety-gated routing.  

---

## 1. Overview of the Implemented Research Framework

Standard machine learning credit-scoring applications typically generate a single scalar probability and immediately apply a decision threshold to produce an automated binary outcome (approve/reject). This conventional paradigm suffers from critical deficiencies:
1. Probability outputs from complex tree ensembles are often uncalibrated, distorting real-world likelihoods.
2. Predictions near the decision boundary are fragile to minor data variations or noise.
3. Feature attributions (e.g., standard post-hoc explanations) may fluctuate under minor input perturbations.
4. Macro population shifts (distribution drift) silently degrade classifier generalization.
5. Incomplete, malformed, or out-of-distribution inputs are processed without reliability qualification.

To address these vulnerabilities, the **proposed mechanism** implements an integrated seven-stage processing pipeline:

$$\text{Applicant Input} \longrightarrow \text{Calibrated Prediction} \longrightarrow \text{Local SHAP Explanation} \longrightarrow \text{Perturbation Stability} \longrightarrow \text{Drift \& Quality Verification} \longrightarrow \text{Decision Boundary Reliability} \longrightarrow \text{Composite Reliability} \longrightarrow \text{Adaptive Decision Routing}$$

---

## 2. Component-by-Component Mechanism Breakdown

### 2.1 Calibrated Prediction Engine
- **Problem Addressed:** Raw decision tree ensemble outputs represent uncalibrated margins (log-odds) rather than true posterior probabilities. Direct thresholding of uncalibrated scores distorts risk assessment.
- **Implemented Mechanism:** Utilizes an `XGBClassifier` integrated with `CalibratedClassifierCV` employing 5-fold cross-validated Platt sigmoid calibration. A decision threshold ($\tau = 0.350758$) is optimized empirically on validation folds to maximize $F_1$-score on imbalanced default classes.
- **Output:** Calibrated default probability $P \in [0, 1]$ and binary classification (`LOW_RISK` vs `HIGH_RISK`).
- **Downstream Effect:** Provides a reliable posterior probability foundation for threshold margin calculations and downstream risk stratification.
- **Validation Evidence:** Verified in `scratch/test_milestone12_scenarios.py` and `model_metadata.json`; Brier score reduction confirmed against uncalibrated baseline.
- **Limitation:** Platt sigmoid assumes an underlying monotonic sigmoid mapping; it cannot capture complex multimodal miscalibrations.

### 2.2 Local Feature Attribution (SHAP Engine)
- **Problem Addressed:** "Black-box" predictions cannot be interrogated by underwriters, failing regulatory explainability expectations and preventing root-cause analysis.
- **Implemented Mechanism:** Extracts the underlying trained tree ensemble from the calibration wrapper and applies Tree SHAP (`shap.TreeExplainer`) to compute exact, additive feature attributions ($\phi_i$) in model margin (log-odds) space.
- **Output:** Additive feature attribution vectors decomposed into risk-increasing drivers ($+\phi$) and risk-decreasing drivers ($-\phi$).
- **Downstream Effect:** Supplies explainability context to human underwriters and provides baseline attributions for explanation stability testing.
- **Validation Evidence:** Evaluated in `src/explanation.py` and visualized in the UI dashboard; additive property $\sum \phi_i = \text{margin} - \text{base\_value}$ holds.
- **Limitation:** **Model attribution, not causation.** Attributions represent statistical associations within the tree splits, not actionable counterfactual or causal real-world effects.

### 2.3 Prediction Stability Engine
- **Problem Addressed:** Predictions close to the decision surface or in sparse feature regions can flip classifications under negligible measurement error or noise.
- **Implemented Mechanism:** Generates $N=20$ candidate vectors by applying controlled $\pm 3\%$ bounded Gaussian and uniform perturbation noise to continuous numerical inputs (`src/perturbation_engine.py`). Measures the fraction of perturbed predictions that preserve the baseline classification.
- **Output:** Continuous prediction stability score $S_{\text{pred}} \in [0, 1]$.
- **Downstream Effect:** Informs the composite reliability engine; drops sharply to $0.0000$ near the decision threshold (Scenario C), triggering mandatory safety overrides.
- **Validation Evidence:** Validated in `scratch/test_reliability_engine.py` (Scenario A: $S_{\text{pred}} = 0.9999$; Scenario C: $S_{\text{pred}} = 0.0000$).
- **Limitation:** Perturbation radius ($\pm 3\%$) is an engineered heuristic; categorical variables are not perturbed to preserve structural domain validity.

### 2.4 Explanation Stability Engine
- **Problem Addressed:** Explanations that fluctuate wildly under negligible input changes erode operator trust and indicate local model instability.
- **Implemented Mechanism:** Computes SHAP attribution vectors across all $N=20$ perturbed inputs. Evaluates cosine similarity (measuring directional stability in $\mathbb{R}^d$) and Spearman rank correlation (measuring feature importance ranking stability). Fuses both metrics: $S_{\text{exp}} = 0.5 \cdot \max(0, \cos(\theta)) + 0.5 \cdot \max(0, \rho_{\text{spearman}})$.
- **Output:** Continuous explanation stability score $S_{\text{exp}} \in [0, 1]$.
- **Downstream Effect:** Ensures that an applicant is not routed based on an explanation that is fragile or mathematically unstable.
- **Validation Evidence:** Validated in `src/explanation.py` (Scenario A: $S_{\text{exp}} = 0.9913$; Scenario C: $S_{\text{exp}} = 0.8195$).
- **Limitation:** Spearman correlation can exhibit numerical sensitivity when several features have near-zero SHAP values.

### 2.5 Population Drift & Data Quality Verification
- **Problem Addressed:** Machine learning models degrade silently when production data distributions drift away from baseline training distributions, or when incoming inputs contain anomalous values.
- **Implemented Mechanism:**
  - *Data Quality ($S_{\text{dq}}$):* Evaluates inputs against physical/economic domain boundaries, extreme percentile outliers, and missingness.
  - *Population Drift ($S_{\text{drift}}$):* Employs Population Stability Index (PSI) and Kolmogorov-Smirnov (KS) tests on batch cohorts ($N \ge 30$) against `reference_stats.json`. In single-record mode ($N=1$), population drift is explicitly flagged as `UNOBSERVED` with score `null`.
- **Output:** $S_{\text{dq}} \in [0, 1]$; $S_{\text{drift}} \in [0, 1]$ (or `null` when unobserved); Score Coverage metric ($80\%$ vs $100\%$).
- **Downstream Effect:** Prevents fabrication of macro statistical claims from individual records; triggers safety re-weighting in partial mode.
- **Validation Evidence:** Validated in `src/drift_detector.py` and `scratch/test_decision_router.py` (Scenario F demonstrates batch drift detection triggering Gate 3).
- **Limitation:** Population drift cannot be evaluated on single transactions; requires an operational streaming buffer or cohort batch.

### 2.6 Decision Boundary Reliability Engine
- **Problem Addressed:** High classification probability confidence far from the threshold differs fundamentally from marginal decisions adjacent to the threshold cutoff. Standard classifiers do not formally quantify boundary clearance.
- **Implemented Mechanism:** Measures absolute probability distance to active threshold: $\Delta = |P - \tau|$. Applies a linear ramp function within a safety buffer zone $\delta = 0.05$:
  $$S_{\text{bound}} = \min\left(1.0, \frac{|P - \tau|}{\delta}\right)$$
- **Output:** Boundary clearance distance $\Delta$ and continuous boundary reliability score $S_{\text{bound}} \in [0, 1]$.
- **Downstream Effect:** Provides explicit boundary awareness; triggers Gate 4 override whenever $|P - \tau| < 0.05$.
- **Validation Evidence:** Validated in `scratch/test_reliability_engine.py` (Scenario A: $|P - \tau| = 0.3381 \implies S_{\text{bound}} = 1.0000$; Scenario C: $|P - \tau| = 0.0021 \implies S_{\text{bound}} = 0.0138$).
- **Limitation:** Linear penalty function within a fixed $\pm 0.05$ buffer is an engineered heuristic rather than an empirical density estimate.

### 2.7 Composite Reliability Engine
- **Problem Addressed:** Individual diagnostic dimensions provide fragmented signals; a unified, calibrated reliability measure is necessary to qualify inference certainty.
- **Implemented Mechanism:** Fuses five complementary diagnostic dimensions using engineered heuristic weights:
  - Prediction Stability: $25\%$ ($w_1 = 0.25$)
  - Boundary Reliability: $20\%$ ($w_2 = 0.20$)
  - Population Drift: $20\%$ ($w_3 = 0.20$)
  - Explanation Stability: $20\%$ ($w_4 = 0.20$)
  - Data Quality: $15\%$ ($w_5 = 0.15$)
  When drift is unobserved (single-record mode, coverage $80\%$), the remaining weights are normalized over observed axes ($\sum w_j = 0.80$).
- **Output:** Composite reliability score $R \in [0, 1]$, categorized into `HIGH` ($\ge 0.85$), `MEDIUM` ($0.70 - 0.85$), and `LOW` ($< 0.70$).
- **Downstream Effect:** Acts as a continuous qualifying score for the decision router; scores $< 0.70$ trip Gate 6.
- **Validation Evidence:** Validated in `scratch/test_reliability_engine.py` (Scenario A: $R = 0.9978$; Scenario C: $R = 0.3949$).
- **Limitation:** Weight allocation reflects engineering judgment and domain risk prioritization, not a scientifically proved universal optimum.

### 2.8 Adaptive Decision Router (7-Gate Architecture)
- **Problem Addressed:** Raw model automation risks deploying brittle or high-consequence decisions without safety constraints, while routing everything to humans creates operational bottlenecks.
- **Implemented Mechanism:** A two-tier architecture combining composite reliability thresholds with seven sequential deterministic safety override gates:
  1. *Gate 1 (Critical Data Quality Failure):* $S_{\text{dq}} < 0.60 \implies$ `DATA_VERIFICATION`
  2. *Gate 2 (Missing Vital Features):* Key attributes omitted $\implies$ `INSUFFICIENT_DATA`
  3. *Gate 3 (Severe Population Drift):* $\text{PSI} > 0.25 \implies$ `HUMAN_REVIEW`
  4. *Gate 4 (Decision Boundary Proximity):* $|P - \tau| < 0.05 \implies$ `HUMAN_REVIEW`
  5. *Gate 5 (Prediction Instability):* $S_{\text{pred}} < 0.80 \implies$ `HUMAN_REVIEW`
  6. *Gate 6 (Composite Reliability Deficit):* $R < 0.70 \implies$ `HUMAN_REVIEW`
  7. *Gate 7 (Partial-Mode Governance Policy):* Single-record mode with `allow_automation_in_partial_mode = False` $\implies$ `HUMAN_REVIEW`
- **Output:** Operational Route (`AUTOMATED_LOW_RISK`, `AUTOMATED_HIGH_RISK`, `HUMAN_REVIEW`, `DATA_VERIFICATION`, `INSUFFICIENT_DATA`), triggered gate list, and human-readable underwriter rationale.
- **Downstream Effect:** Enforces strict defense-in-depth governance; safely separates automated fast-track workflows from manual underwriting queues.
- **Validation Evidence:** 100% test pass in `scratch/test_decision_router.py`.
- **Limitation:** Prototype decision-support mechanism only; does NOT generate legally binding credit contracts or adverse action notices.

---

## 3. Summary of Research Insights

The implemented framework demonstrates that:
1. **Prediction confidence is insufficient without stability:** A high-confidence model prediction can be completely unstable under trivial noise if situated near an inflection point.
2. **Explainability must be qualified by reliability:** Providing an unverified SHAP attribution can mislead operators if the attribution vector is unstable across local perturbations.
3. **Single-record governance requires transparent modesty:** Claiming zero drift on a single record is statistically unsound; explicitly acknowledging `UNOBSERVED` status and gating automation maintains regulatory and mathematical integrity.
