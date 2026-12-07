# COMPREHENSIVE VIVA EXAMINATION Q&A COMPENDIUM

**System:** Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk Assessment  
**Academic Institution:** Vishwakarma Institute of Technology (VIT), Pune  
**Department:** Computer Science & Engineering (IoT, CS, BT)  
**Target Defense:** Final Engineering Project Review / Technical Viva Examination  

---

## SECTION 1: MODEL & TRAINING

### Q1.1: Why was XGBoost selected over standard neural networks or logistic regression?
**Answer:**  
In structured, tabular credit risk datasets characterized by mixed continuous financial ratios and discrete categorical attributes, gradient boosted decision trees (GBDT) consistently demonstrate superior empirical performance. XGBoost was chosen because:
1. It models complex, nonlinear interactions and non-monotonic risk profiles (e.g., debt-to-income thresholds) without requiring manual polynomial feature engineering.
2. It handles categorical variables efficiently through one-hot encoded tree splits.
3. It natively supports class imbalance weighting via the `scale_pos_weight` hyperparameter.
4. It provides exact, computationally tractable tree structures that permit polynomial-time Tree SHAP local attributions via the Lundberg algorithm, unlike deep neural networks which require sampling approximations (KernelSHAP).

### Q1.2: Why is probability calibration necessary, and why Platt scaling?
**Answer:**  
Standard XGBoost loss functions (such as binary cross-entropy) prioritize classification ranking (ROC-AUC) rather than absolute posterior probability calibration. Consequently, the raw sigmoid outputs often exhibit distortion—over-predicting probabilities near extremes or clustering away from intermediate ranges. In credit underwriting, an uncalibrated score of 0.40 cannot be interpreted as a true 40% expected default rate.  
We implement Platt scaling via `CalibratedClassifierCV(method='sigmoid', cv=5)` wrapping the training folds. This fits a logistic regression mapping $P(\text{default} \mid x) = \frac{1}{1 + \exp(A \cdot f(x) + B)}$ on out-of-fold predictions. Platt calibration preserves ranking while minimizing the Brier score, ensuring that predicted probabilities accurately reflect empirical default rates.

### Q1.3: Why is the threshold set to 0.3508 rather than the standard 0.50?
**Answer:**  
The standard cutoff of 0.50 assumes symmetric class distributions and symmetric misclassification costs. In credit risk, default classes are heavily imbalanced (typically ~20% default rate in benchmark credit portfolios), and the economic cost of a False Negative (granting a loan to an applicant who defaults, incurring capital write-off) is substantially higher than a False Positive (denying a creditworthy applicant, incurring opportunity cost).  
The active threshold $\tau = 0.35075788898642135$ was empirically derived in `retrain_model.py` by conducting a precision-recall sweep across validation folds to maximize the macro $F_1$-score on the default class, balancing recall (loss avoidance) and precision (portfolio yield).

### Q1.4: How was dataset class imbalance handled during training?
**Answer:**  
Class imbalance was addressed at two levels:
1. **Algorithmic Weighting:** The underlying `XGBClassifier` was configured with `scale_pos_weight = \frac{N_{\text{negative}}}{N_{\text{positive}}}$, which scales the gradient of the loss function for positive (default) instances during tree boosting.
2. **Stratified Sampling:** 5-fold stratified cross-validation was enforced during both model training and probability calibration, ensuring identical default/non-default proportions across all training and holdout folds.

---

## SECTION 2: SHAP & EXPLAINABLE AI

### Q2.1: What is SHAP, and how does it compute feature attributions?
**Answer:**  
SHAP (SHapley Additive exPlanations) is a game-theoretic approach to explaining machine learning predictions. Based on classic Shapley values from cooperative game theory, it allocates a fair payout (credit attribution) to each feature by measuring its marginal contribution across all possible feature subsets (coalitions):
$$\phi_i(x) = \sum_{S \subseteq F \setminus \{i\}} \frac{|S|!(|F| - |S| - 1)!}{|F|!} \left[ f(S \cup \{i\}) - f(S) \right]$$
SHAP is uniquely characterized by four fundamental mathematical properties: Local Accuracy (efficiency), Missingness, Consistency, and Additivity.

### Q2.2: Why TreeExplainer instead of KernelSHAP or LIME?
**Answer:**  
`shap.TreeExplainer` computes exact Shapley values by traversing the tree ensemble graph structure in $\mathcal{O}(T \cdot L \cdot D^2)$ time (where $T$ is the number of trees, $L$ is maximum leaves, and $D$ is tree depth), rather than exponential time. KernelSHAP and LIME rely on heuristic sampling perturbations in the input space, which introduce sampling variance, require thousands of model queries, and violate the consistency property. TreeExplainer provides exact, deterministic local attributions directly compatible with real-time API latency requirements.

### Q2.3: In what mathematical space do our SHAP values reside?
**Answer:**  
In our pipeline, `TreeExplainer` operates on the raw underlying `XGBClassifier` extracted from the `CalibratedClassifierCV` wrapper. Consequently, the SHAP values $\phi_i$ reside in **uncalibrated model margin (log-odds) space**, satisfying:
$$\text{margin}(x) = \text{base\_value} + \sum_{i=1}^d \phi_i$$
They represent additive contributions to the uncalibrated tree margin prior to logistic sigmoid transformation and Platt calibration. They must never be interpreted as additive percentages of calibrated probability.

### Q2.4: Why is it critical to state: "Model attribution, not causation"?
**Answer:**  
SHAP values describe statistical associations learned by the tree splits; they do **not** reflect real-world causal mechanisms. For example, if a high loan interest rate receives a large positive SHAP value, it means the model associates higher interest rates with default. It does **not** mean that if the lender artificially lowers the interest rate for that borrower, the borrower's true real-world default probability will drop by that exact margin. Confusing attribution with causation can lead to dangerous counterfactual recommendations.

---

## SECTION 3: STABILITY & PERTURBATION ENGINE

### Q3.1: Why do we perturb inputs, and why specifically ±3%?
**Answer:**  
Real-world credit data is subject to minor reporting variations, measurement latency, and temporary balance fluctuations (e.g., an applicant's reported income or bank balance varying slightly between reporting cycles). A robust credit-scoring model should produce stable classifications and stable explanations under minor, realistic variations.  
The $\pm 3\%$ perturbation radius is an engineered heuristic chosen because it reflects realistic micro-variations without altering the fundamental economic identity of the applicant. Perturbations are restricted to continuous numerical attributes and bounded strictly within domain min/max constraints.

### Q3.2: What is Prediction Stability ($S_{\text{pred}}$)?
**Answer:**  
Prediction stability measures the invariance of the binary classification decision under controlled input noise. The system generates $N=20$ candidate vectors within $\pm 3\%$ bounded noise and computes:
$$S_{\text{pred}} = \frac{1}{N} \sum_{k=1}^N \mathbb{I}\left(\hat{y}^{(k)} == \hat{y}^{(0)}\right)$$
If an applicant is well separated from the threshold, $S_{\text{pred}} \approx 1.0000$ (Scenario A & B). If the applicant is situated directly on the threshold boundary, perturbations cause the predictions to oscillate across the cutoff, causing $S_{\text{pred}} \to 0.0000$ (Scenario C).

### Q3.3: What is Explanation Stability ($S_{\text{exp}}$)?
**Answer:**  
Explanation stability evaluates whether the model's rationale remains consistent under micro-perturbations. If an applicant's prediction remains unchanged but the underlying SHAP attribution flips completely (e.g., income was the top protective factor, but under 2% noise interest rate becomes the sole driver), the explanation is fragile.  
We measure explanation stability by fusing two complementary geometric and statistical metrics:
1. **Cosine Similarity ($\cos \theta$):** Evaluates directional alignment of the $d$-dimensional attribution vector in $\mathbb{R}^d$.
2. **Spearman Rank Correlation ($\rho_{\text{spearman}}$):** Evaluates the ordering preservation of the top feature importance rankings.
$$S_{\text{exp}} = 0.5 \cdot \max(0, \cos \theta) + 0.5 \cdot \max(0, \rho_{\text{spearman}})$$

---

## SECTION 4: POPULATION DRIFT & DATA QUALITY

### Q4.1: What are PSI and KS tests, and how do they detect drift?
**Answer:**  
1. **Population Stability Index (PSI):** Quantifies the shift between a reference baseline distribution $B$ and a target production distribution $T$ across binned intervals:
   $$\text{PSI} = \sum_{j=1}^K (T_j - B_j) \cdot \ln\left(\frac{T_j}{B_j}\right)$$
   Standard industry thresholds dictate: $\text{PSI} < 0.10$ indicates stability, $0.10 \le \text{PSI} \le 0.25$ indicates moderate shift, and $\text{PSI} > 0.25$ indicates significant population drift.
2. **Kolmogorov-Smirnov (KS) Test:** A non-parametric two-sample test that measures the maximum vertical distance between the empirical cumulative distribution functions (ECDF) of the reference and target continuous features:
   $$D = \sup_x |F_{\text{target}}(x) - F_{\text{reference}}(x)|$$
   A low $p$-value ($p < 0.01$) indicates statistically significant distributional divergence.

### Q4.2: Why can't population drift be calculated for a single applicant ($N=1$)?
**Answer:**  
Distributional concepts such as empirical distributions, quantiles, variance, and cumulative distributions require sample aggregates. A single observation ($N=1$) has no distribution; it is a Dirac delta spike. Attempting to compute PSI or a KS statistic on an individual transaction would produce mathematical artifacts.  
Therefore, our architecture explicitly designates single-record drift as `UNOBSERVED`, emits `"drift_score": null`, and adjusts score coverage to $80\%$. Faking a zero drift score for a single applicant would represent statistical fraud.

### Q4.3: How does the system handle data quality scoring ($S_{\text{dq}}$)?
**Answer:**  
Data quality scoring evaluates whether an incoming record violates physical, regulatory, or economic plausibility rules. It checks feature values against baseline bounds (e.g., employment length cannot exceed age minus 14, loan-to-income ratio cannot exceed 1.0, interest rates must be non-negative). Penalties are deducted for out-of-range bounds, yielding $S_{\text{dq}} \in [0, 1]$. Severe violations ($S_{\text{dq}} < 0.60$) trigger Gate 1 to redirect the application to `DATA_VERIFICATION`.

---

## SECTION 5: RELIABILITY ENGINE & BOUNDARY SENSITIVITY

### Q5.1: Why five dimensions, and why these specific weights?
**Answer:**  
The five dimensions cover the five essential vulnerabilities of machine learning in regulated decision-making:
1. **Prediction Stability ($25\%$):** Protects against local decision flip fragility.
2. **Boundary Reliability ($20\%$):** Protects against ambiguity near the threshold cutoff.
3. **Population Drift ($20\%$):** Protects against out-of-distribution model degradation.
4. **Explanation Stability ($20\%$):** Ensures trust and auditable consistency of explanations.
5. **Data Quality ($15\%$):** Prevents inference on anomalous or corrupt inputs.  
These weights are **engineering design heuristics** established to balance local stability with population validity. They are not claimed to be a mathematically unique optimum.

### Q5.2: What is Boundary Reliability ($S_{\text{bound}}$) and why is it needed?
**Answer:**  
Standard classifiers treat all predictions on one side of a threshold identically: a predicted default probability of $0.349$ is classified as `LOW_RISK` exactly like a probability of $0.012$, even though $0.349$ is infinitesimally close to the cutoff $\tau = 0.3508$.  
Boundary reliability quantifies clearance margin from the threshold: $\Delta = |P - \tau|$. Applying an engineered buffer $\delta = 0.05$:
$$S_{\text{bound}} = \min\left(1.0, \frac{|P - \tau|}{0.05}\right)$$
This provides an explicit continuous metric of boundary safety. When an applicant is within $0.05$ of the threshold (Scenario C), $S_{\text{bound}}$ drops toward zero, triggering safety gate overrides.

### Q5.3: How does the engine score reliability in single-record mode?
**Answer:**  
In single-record mode, Population Drift is unobserved. The engine sets `score_coverage = 0.80` and re-normalizes the composite reliability score across the four observed dimensions:
$$R = \frac{0.25 \cdot S_{\text{pred}} + 0.20 \cdot S_{\text{bound}} + 0.20 \cdot S_{\text{exp}} + 0.15 \cdot S_{\text{dq}}}{0.80}$$
This re-weighting preserves the scale $R \in [0, 1]$ while transparently tracking that only $80\%$ of diagnostic dimensions were observable.

---

## SECTION 6: ADAPTIVE DECISION ROUTER

### Q6.1: Why not route solely based on the Composite Reliability Score $R$?
**Answer:**  
Composite scores are weighted averages. A weighted average can mask a catastrophic failure in an individual critical dimension. For instance, an applicant could have perfect data quality ($1.0$), perfect prediction stability ($1.0$), and perfect explanation stability ($1.0$), but have a default probability lying $0.001$ from the threshold ($S_{\text{bound}} \approx 0.02$). The composite score would still be $R \approx 0.80$ (`MEDIUM`/`HIGH`).  
Allowing a composite score alone to dictate routing would allow ambiguous borderline cases to be automated. Therefore, our architecture implements a two-tier system: a composite score qualified by a priority hierarchy of **deterministic safety overrides** that can veto automation.

### Q6.2: What are the 7 Gates of the Decision Router in order of precedence?
**Answer:**  
1. **Gate 1 (Critical Data Quality Failure):** $S_{\text{dq}} < 0.60 \implies$ `DATA_VERIFICATION`
2. **Gate 2 (Missing Vital Features):** Critical attributes omitted $\implies$ `INSUFFICIENT_DATA`
3. **Gate 3 (Severe Population Drift Override):** Cohort $\text{PSI} > 0.25 \implies$ `HUMAN_REVIEW`
4. **Gate 4 (Decision Boundary Proximity Override):** $|P - \tau| < 0.05 \implies$ `HUMAN_REVIEW`
5. **Gate 5 (Prediction Instability Override):** $S_{\text{pred}} < 0.80 \implies$ `HUMAN_REVIEW`
6. **Gate 6 (Composite Reliability Deficit):** $R < 0.70 \implies$ `HUMAN_REVIEW`
7. **Gate 7 (Partial-Mode Governance Policy Override):** Single-record mode with `allow_automation_in_partial_mode = False` $\implies$ `HUMAN_REVIEW`

### Q6.3: Why does Scenario A route to HUMAN_REVIEW despite having 99.8% reliability?
**Answer:**  
Scenario A represents a single-record web request. Because it is evaluated individually, macro population drift is unobserved ($80\%$ coverage). Under our strict regulatory governance policy (`allow_automation_in_partial_mode = False`), automated fast-tracking is disabled unless complete population context is established. This triggers `GATE_7_PARTIAL_MODE_POLICY_OVERRIDE`, routing the prime applicant to human review. If the policy flag is set to `True` (e.g., in a trusted batch pipeline), Scenario A immediately routes to `AUTOMATED_LOW_RISK`.

---

## SECTION 7: SOFTWARE & SYSTEM ENGINEERING

### Q7.1: Why FastAPI for the backend architecture?
**Answer:**  
FastAPI provides high-performance asynchronous request handling based on Starlette and Pydantic v2. Key architectural advantages include:
1. **Strict Type Safety:** Request payloads are validated against declarative Pydantic schemas before reaching the ML inference layer.
2. **Automatic OpenAPI/Swagger Generation:** Serves standards-compliant API documentation at `/docs`.
3. **Low Latency:** Asynchronous ASGI event loop with minimal overhead compared to legacy WSGI frameworks like Flask or Django.
4. **Static Single-Page Application Mounting:** Directly mounts the compiled Vite React frontend at `/` without requiring a separate web server in local research setups.

### Q7.2: Why React 19, TypeScript, and Tailwind CSS v4 for the frontend?
**Answer:**  
1. **React 19:** Utilizes modern functional components, hooks, and clean state machine management to prevent stale result renders.
2. **TypeScript:** Enforces compile-time type contracts between backend JSON responses and frontend state interfaces, eliminating runtime `undefined` errors.
3. **Tailwind CSS v4:** Modern, utility-first CSS framework enabling high-performance styling without heavy runtime CSS-in-JS overhead.

---

## SECTION 8: LIMITATIONS & REGULATORY REALITIES

### Q8.1: Is the CIBIL score in this project real?
**Answer:**  
**No.** The credit score utilized in this system is an algorithmic simulation proxy generated in `src/simulate_bureau_score.py`. It is derived deterministically from the applicant's historical default status, credit history length, loan interest rate, and age. It is **NOT** a live pull from TransUnion CIBIL or any accredited credit bureau.

### Q8.2: Can this system legally issue loan approvals or rejections?
**Answer:**  
**No.** The system is an academic research demonstration prototype designed for assistive decision-support and underwriter triage. It does **NOT** issue legally binding credit contracts, formal loan approval commitments, or adverse action notices compliant with financial regulations (such as ECOA or the RBI Fair Practices Code).

### Q8.3: What would be required to transition this system to enterprise production?
**Answer:**  
Enterprise production deployment would require:
1. Direct integration with accredited credit bureau APIs (TransUnion, Experian).
2. Distributed message queuing and caching (e.g., Kafka, Celery, Redis) to handle asynchronous SHAP computations at scale.
3. Continuous streaming database storage (e.g., PostgreSQL) to persist audit trails and maintain sliding-window cohort buffers for continuous population drift detection.
4. Formal institutional model risk validation, fair lending compliance audits, and regulatory certification.

---

## SECTION 9: PATENT & TECHNICAL DISCLOSURE INQUIRIES

### Q9.1: What is the core technical problem addressed by the system?
**Answer:**  
Conventional automated decision systems fail to evaluate the **computational reliability and boundary stability** of machine learning inferences before routing decisions through automated processing channels, resulting in silent failures near decision boundaries and vulnerability to minor input variations and distribution shifts.

### Q9.2: What is the cooperating technical mechanism?
**Answer:**  
The technical mechanism integrates calibrated probability estimation, additive local feature attribution (SHAP), empirical perturbation stability testing, decision-boundary clearance quantification, and population drift verification into a 5-dimensional composite reliability engine, which coordinates with a multi-gate priority safety override router to adaptively triage inferences between automated execution channels and human inspection queues.
