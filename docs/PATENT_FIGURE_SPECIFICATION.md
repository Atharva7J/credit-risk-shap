# PATENT FIGURE SPECIFICATION & DRAWINGS PLAN

**Document Type:** Formal Patent Drawings Specification & Numeral Legend  
**Jurisdiction Context:** Indian Patent Office (IPO) — CRI Guidelines (2025)  
**Drawing Standards:** Technical block diagrams, logic schematics, and process flowcharts utilizing reference numerals only on drawings, with comprehensive narrative explanations.  

---

## 1. Master Component Numeral Index

The following common reference numerals are assigned consistently across all nine figures:

| Reference Numeral | System Component Designation | Implementing Module / Subsystem |
| :--- | :--- | :--- |
| **100** | Applicant Input Interface | `ApplicantWorkspace.tsx`, Web Form Layer |
| **110** | Validation Module | `main.py` (Pydantic Schema Guards) |
| **120** | Feature Preparation Pipeline | `retrain_model.py` (ColumnTransformer) |
| **130** | Calibrated Prediction Engine | `credit_risk_model.pkl` (Platt Calibrated XGBoost) |
| **132** | XGBoost Tree Ensemble | Underlying uncalibrated booster |
| **134** | Platt Sigmoid Calibration Layer | 5-Fold logistic calibration mapping |
| **136** | Optimal Threshold Register | `best_threshold.pkl` ($\tau = 0.350758$) |
| **140** | SHAP Explanation Engine | `src/explanation.py` (`shap.TreeExplainer`) |
| **150** | Perturbation Engine | `src/perturbation_engine.py` (Controlled Noise) |
| **160** | Prediction Stability Module | `src/stability.py` |
| **170** | Explanation Stability Module | `src/explanation.py` (Cosine + Spearman Fusion) |
| **180** | Drift Detection Module | `src/drift_detector.py` (PSI / KS Metrics) |
| **190** | Data Quality Module | `src/reliability_engine.py` (Bounds Checking) |
| **200** | Boundary Reliability Module | `src/reliability_engine.py` ($\pm 0.05$ Buffer) |
| **210** | Composite Reliability Engine | `src/reliability_engine.py` (Weighted Fusion) |
| **220** | Adaptive Decision Router | `src/decision_router.py` (7-Gate Architecture) |
| **221** | Gate 1: Data Quality Check | Safety override for $S_{\text{dq}} < 0.60$ |
| **222** | Gate 2: Vital Completeness Check | Safety override for missing required features |
| **223** | Gate 3: Cohort Drift Check | Safety override for batch $\text{PSI} > 0.25$ |
| **224** | Gate 4: Boundary Proximity Check | Safety override for $|P - \tau| < 0.05$ |
| **225** | Gate 5: Prediction Stability Check | Safety override for $S_{\text{pred}} < 0.80$ |
| **226** | Gate 6: Composite Reliability Check | Safety override for $R < 0.70$ |
| **227** | Gate 7: Partial-Mode Policy Check | Safety override for unobserved drift policy |
| **230** | Human Review Interface | `ResultsDashboard.tsx` (Underwriter Review Queue) |
| **240** | Automated Routing Interface | Automated Approval/Rejection Dispatch |
| **250** | Audit & Explanation Interface | `WhyThisDecisionCard.tsx` (SHAP & Continuum Visuals) |

---

## 2. Detailed Technical Figure Specifications

---

### FIGURE 1: Overall System Architecture
- **Purpose:** Illustrates the interconnected functional hardware and software components of the reliability-aware assessment system.
- **What is Shown:** Block schematic diagram showing the structural relationships and communication pathways between the presentation tier, API gateway, model inference engine, explainability engine, multi-dimensional reliability evaluation engine, and adaptive decision routing subsystems.
- **Components Shown by Numeral:**
  - 100 (Applicant Input Interface)
  - 110 (Validation Module)
  - 120 (Feature Preparation Pipeline)
  - 130 (Calibrated Prediction Engine)
  - 140 (SHAP Explanation Engine)
  - 150 (Perturbation Engine)
  - 160 (Prediction Stability Module)
  - 170 (Explanation Stability Module)
  - 180 (Drift Detection Module)
  - 190 (Data Quality Module)
  - 200 (Boundary Reliability Module)
  - 210 (Composite Reliability Engine)
  - 220 (Adaptive Decision Router)
  - 230 (Human Review Interface)
  - 240 (Automated Routing Interface)
  - 250 (Audit & Explanation Interface)
- **Narrative Explanation:**  
  Raw applicant parameters are ingested via Applicant Input Interface 100, validated by Validation Module 110, and transformed by Feature Preparation Pipeline 120. Preprocessed data feeds in parallel into Calibrated Prediction Engine 130 and SHAP Explanation Engine 140. Perturbation Engine 150 generates candidate vectors that feed into Prediction Stability Module 160 and Explanation Stability Module 170. Boundary Reliability Module 200, Drift Detection Module 180, and Data Quality Module 190 evaluate boundary clearance, population shift, and input validity, respectively. All diagnostic signals converge at Composite Reliability Engine 210, which outputs to Adaptive Decision Router 220. Router 220 triages applications to either Human Review Interface 230 or Automated Routing Interface 240, while dispatching visual explanation telemetry to Audit Interface 250.

---

### FIGURE 2: End-to-End Processing Workflow
- **Purpose:** Illustrates the sequential execution order and decision nodes from initial request ingestion to final queue dispatch.
- **What is Shown:** Sequential process flowchart illustrating data transformation, branching logic, reliability calculation, safety gate checks, and output routing.
- **Components Shown by Numeral:**
  - 100 $\to$ 110 $\to$ 120 $\to$ 130 $\to$ 140 $\to$ 150 $\to$ [160, 170, 200, 180, 190] $\to$ 210 $\to$ 220 $\to$ [230, 240]
- **Narrative Explanation:**  
  The flowchart demonstrates the sequential pipeline execution: (Step 1) Ingestion at 100; (Step 2) Schema verification at 110; (Step 3) Feature encoding at 120; (Step 4) Calibrated default probability generation at 130; (Step 5) SHAP margin attribution generation at 140; (Step 6) Generation of 20 perturbation vectors at 150; (Step 7) Parallel calculation of stability metrics (160, 170), boundary clearance (200), drift (180), and data quality (190); (Step 8) Synthesis of composite score at 210; (Step 9) Evaluation of router gates at 220; and (Step 10) Terminal routing to Human Review 230 or Automated Pathway 240.

---

### FIGURE 3: Prediction Stability Mechanism
- **Purpose:** Illustrates the technical mechanism for assessing the invariance of binary classifications under controlled micro-perturbations.
- **What is Shown:** Detailed schematic diagram showing input feature perturbation, parallel model evaluations across $N=20$ candidate vectors, binary classification comparison, and stability aggregation.
- **Components Shown by Numeral:**
  - 120 (Feature Preparation Pipeline)
  - 150 (Perturbation Engine)
  - 130 (Calibrated Prediction Engine)
  - 136 (Optimal Threshold Register)
  - 160 (Prediction Stability Module)
- **Narrative Explanation:**  
  Continuous attributes from 120 enter Perturbation Engine 150, which applies zero-mean Gaussian noise bounded to $\pm 3\%$ of the baseline values, generating candidate vectors $x^{(1)}$ through $x^{(20)}$. Each candidate vector is evaluated by Calibrated Prediction Engine 130 against Optimal Threshold Register 136 ($\tau = 0.350758$) to produce binary predictions $\hat{y}^{(1)}$ through $\hat{y}^{(20)}$. Prediction Stability Module 160 executes an equality comparison against baseline classification $\hat{y}^{(0)}$ and computes the fraction of invariant classifications, outputting continuous metric $S_{\text{pred}} \in [0, 1]$.

---

### FIGURE 4: SHAP Explanation Stability Mechanism
- **Purpose:** Illustrates the mathematical evaluation of directional and rank stability for local feature attributions under perturbation.
- **What is Shown:** Flow diagram illustrating baseline SHAP vector extraction, perturbed SHAP vector computation, cosine distance calculation in vector space, Spearman rank correlation calculation, and metric fusion.
- **Components Shown by Numeral:**
  - 140 (SHAP Explanation Engine)
  - 150 (Perturbation Engine)
  - 170 (Explanation Stability Module)
- **Narrative Explanation:**  
  Baseline feature attribution vector $\mathbf{\phi}^{(0)} = [\phi_1^{(0)}, \dots, \phi_d^{(0)}]$ is generated by 140. Perturbation Engine 150 provides $N=20$ perturbed inputs, from which 140 derives perturbed attribution vectors $\mathbf{\phi}^{(1)}$ through $\mathbf{\phi}^{(20)}$. Explanation Stability Module 170 evaluates: (1) Cosine similarity measuring directional orientation in $\mathbb{R}^d$, and (2) Spearman rank-order correlation measuring preservation of feature importance ranking. The module computes the fused stability metric $S_{\text{exp}} = 0.5 \cdot \max(0, \cos \theta) + 0.5 \cdot \max(0, \rho_{\text{spearman}})$, outputting $S_{\text{exp}} \in [0, 1]$.

---

### FIGURE 5: Population Drift and Data Quality Assessment
- **Purpose:** Illustrates the dual evaluation of input domain validity and macro-level population distribution shifts.
- **What is Shown:** Block diagram contrasting single-record transaction handling against cohort batch processing, reference baseline distribution comparison, and data quality scoring.
- **Components Shown by Numeral:**
  - 110 (Validation Module)
  - 180 (Drift Detection Module)
  - 190 (Data Quality Module)
  - 210 (Composite Reliability Engine)
- **Narrative Explanation:**  
  Incoming data from 110 is inspected by Data Quality Module 190 for domain range violations, producing $S_{\text{dq}}$. Concurrently, Drift Detection Module 180 assesses sample size $N$: if $N=1$ (single-record mode), macro drift is designated as unobserved, setting `"drift_status": "UNOBSERVED"` and `"drift_score": null`; if $N \ge 30$ (batch cohort mode), empirical distributions are compared against pre-computed baseline statistics using Population Stability Index (PSI) and Kolmogorov-Smirnov tests. Outputs feed into Composite Reliability Engine 210 with appropriate score coverage weighting.

---

### FIGURE 6: Decision-Boundary Reliability Mechanism
- **Purpose:** Illustrates the quantification of decision-boundary clearance and the application of an engineered ambiguity buffer.
- **What is Shown:** Geometric continuum schematic depicting calibrated default probability $P$, active threshold $\tau$, safety buffer zone $[\tau - \delta, \tau + \delta]$, boundary distance $\Delta$, and linear ramp mapping to $S_{\text{bound}}$.
- **Components Shown by Numeral:**
  - 130 (Calibrated Prediction Engine)
  - 136 (Optimal Threshold Register)
  - 200 (Boundary Reliability Module)
- **Narrative Explanation:**  
  Calibrated default probability $P$ from 130 and threshold $\tau = 0.350758$ from Register 136 are compared by Boundary Reliability Module 200. The module calculates absolute clearance distance $\Delta = |P - \tau|$. If $\Delta \ge \delta$ (where $\delta = 0.05$ defines the safety buffer zone), boundary reliability is maximum ($S_{\text{bound}} = 1.0000$). If $\Delta < \delta$, the module applies a linear ramp $S_{\text{bound}} = \Delta / 0.05$, penalizing predictions landing inside the ambiguity buffer zone.

---

### FIGURE 7: Composite Reliability Engine
- **Purpose:** Illustrates the weighted heuristic synthesis of the five diagnostic dimensions and dynamic partial-mode re-normalization.
- **What is Shown:** Multi-channel weighted summation architecture showing weight inputs, mode branching (full batch vs. single-record partial mode), and categorical reliability level binning.
- **Components Shown by Numeral:**
  - 160 (Prediction Stability Module)
  - 170 (Explanation Stability Module)
  - 180 (Drift Detection Module)
  - 190 (Data Quality Module)
  - 200 (Boundary Reliability Module)
  - 210 (Composite Reliability Engine)
- **Narrative Explanation:**  
  Composite Reliability Engine 210 receives input signals $S_{\text{pred}}$ (160), $S_{\text{bound}}$ (200), $S_{\text{drift}}$ (180), $S_{\text{exp}}$ (170), and $S_{\text{dq}}$ (190). In full batch mode, weights $w = [0.25, 0.20, 0.20, 0.20, 0.15]$ sum to $1.00$. In single-record partial mode, $S_{\text{drift}}$ is omitted, and the remaining four weights are scaled by $1 / 0.80$, producing normalized composite reliability score $R \in [0, 1]$. Score $R$ is categorized into `HIGH` ($\ge 0.85$), `MEDIUM` ($0.70 - 0.85$), or `LOW` ($< 0.70$).

---

### FIGURE 8: Adaptive Decision-Routing Gate Hierarchy
- **Purpose:** Illustrates the priority-ranked deterministic safety override architecture of the adaptive router.
- **What is Shown:** Hierarchical cascade flowchart depicting sequential evaluation of Gates 1 through 7, override trip triggers, underwriter escalation paths, and terminal route assignments.
- **Components Shown by Numeral:**
  - 220 (Adaptive Decision Router)
  - 221 (Gate 1: Data Quality Check)
  - 222 (Gate 2: Vital Completeness Check)
  - 223 (Gate 3: Cohort Drift Check)
  - 224 (Gate 4: Boundary Proximity Check)
  - 225 (Gate 5: Prediction Stability Check)
  - 226 (Gate 6: Composite Reliability Check)
  - 227 (Gate 7: Partial-Mode Policy Check)
  - 230 (Human Review Interface)
  - 240 (Automated Routing Interface)
- **Narrative Explanation:**  
  Inference and diagnostic signals enter Adaptive Decision Router 220 and pass through sequential priority gates:
  - Gate 1 (221): If $S_{\text{dq}} < 0.60 \implies$ Routes to `DATA_VERIFICATION`.
  - Gate 2 (222): If vital fields are missing $\implies$ Routes to `INSUFFICIENT_DATA`.
  - Gate 3 (223): If batch $\text{PSI} > 0.25 \implies$ Overrides to Human Review 230.
  - Gate 4 (224): If $|P - \tau| < 0.05 \implies$ Overrides to Human Review 230.
  - Gate 5 (225): If $S_{\text{pred}} < 0.80 \implies$ Overrides to Human Review 230.
  - Gate 6 (226): If $R < 0.70 \implies$ Overrides to Human Review 230.
  - Gate 7 (227): If in partial mode and automation is disallowed by policy $\implies$ Overrides to Human Review 230.
  Only if all gates pass without override is the transaction dispatched to Automated Routing Interface 240.

---

### FIGURE 9: Integrated System Flow from Applicant Input to Final Route
- **Purpose:** Illustrates the complete unified end-to-end signal flow uniting applicant ingestion, model inference, stability testing, explainability, reliability qualification, safety gating, and operational queue dispatch.
- **What is Shown:** Comprehensive end-to-end dataflow and signal path diagram detailing every interaction between applicant input, backend algorithms, and user-facing dashboards.
- **Components Shown by Numeral:**
  - Complete integration of numerals 100 through 250 in a single unified system map.
- **Narrative Explanation:**  
  Figure 9 depicts the complete lifecycle of a credit assessment transaction. An applicant enters parameters at Input Interface 100. Data flows through Schema Guards 110 and Preprocessing 120. Prediction Engine 130 computes calibrated probability $P$, while Explainer 140 derives additive margin attributions. Perturbation Engine 150 triggers candidate evaluations through Prediction Stability 160 and Explanation Stability 170. Boundary Module 200 checks threshold clearance, while Drift Module 180 and Quality Module 190 verify data distribution integrity. All five dimensions converge at Composite Engine 210. Adaptive Router 220 evaluates safety gates 221–227, dispatching the file to Automated Interface 240 or escalating to Human Review Interface 230, while simultaneously transmitting diagnostic and SHAP attributions to Explanation Interface 250 for interactive auditability.
