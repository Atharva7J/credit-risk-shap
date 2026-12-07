# END-TO-END DEMONSTRATION SCRIPT

**System:** Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk Assessment  
**Presentation Target Duration:** 5–7 Minutes  
**Audience:** Technical Reviewers, Viva Examiners, Industry Evaluators  
**Core Demonstration Thesis:**  
> *"In high-stakes credit risk assessment, a model prediction is only one component of the decision. Reliability, boundary sensitivity, and decision context must determine operational routing."*

---

## 1. Demonstration Sequence & Time Allocation

| Phase | Duration | Core Action & Key Narrative Points | UI Screen / Visual Element |
| :--- | :--- | :--- | :--- |
| **1. Problem & Context** | 0:00 – 0:45 | • Traditional credit scoring produces a raw probability and makes an automated decision.<br>• Models can be miscalibrated, brittle near the cutoff, or vulnerable to unobserved shifts. | Application Landing Page / Header (`GET /`) |
| **2. What the System Adds** | 0:45 – 1:15 | • Introduce the 7-stage pipeline: Calibration + SHAP + Perturbation Stability + Drift + Boundary Reliability + Adaptive Routing.<br>• Walk through the 4-beat pipeline overview banner. | `DecisionPipelineExplainer` (Top of Dashboard) |
| **3. Enter Prime Applicant** | 1:15 – 1:45 | • Select Preset: **Scenario A (Prime Low Risk)**.<br>• Highlight live auto-derived Loan-to-Income ($11.0\%$).<br>• Point out the Synthetic Bureau Credit Score Proxy ($795$). | `ApplicantWorkspace` Form & Scenario Presets |
| **4. Run Assessment** | 1:45 – 2:30 | • Click **"Run Reliability Assessment"**.<br>• Highlight Calibrated Probability: $P = 1.26\%$.<br>• Compare against Active Threshold: $\tau = 0.3508$ ($35.08\%$).<br>• Show High Boundary Clearance ($33.8\%$) and $100\%$ Boundary Reliability. | `ResultsDashboard` Header & KPI Ribbon |
| **5. Examine Reliability** | 2:30 – 3:15 | • Inspect Composite Reliability: $R = 99.8\%$ (`HIGH`).<br>• Point out Prediction Stability ($99.9\%$) and Explanation Stability ($99.1\%$).<br>• **Single-Record Governance Note:** Show Population Drift is explicitly marked `UNOBSERVED` ($80\%$ coverage), not faked. | `ReliabilityCard` Diagnostics |
| **6. Routing & "Why This Decision?"** | 3:15 – 4:00 | • Explain Route: Assigned to `HUMAN_REVIEW` despite low risk.<br>• Reveal the rationale: `GATE_7_PARTIAL_MODE_POLICY_OVERRIDE` blocks fast-tracking when macro drift is unobserved.<br>• Inspect Decision Boundary Continuum graphic inside **"Why This Decision?"**.<br>• Review top protective SHAP drivers (CIBIL proxy, Grade A, low LTI). | `AdaptiveDecisionRouterCard` & `WhyThisDecisionCard` |
| **7. Threshold Edge Stress Test** | 4:00 – 5:00 | • Select Preset: **Scenario C (Threshold Edge)**.<br>• Run Assessment.<br>• Observe: Probability $P = 35.28\%$, Threshold $\tau = 35.08\%$.<br>• Clearance is only $0.21\%$—critically inside the $\pm 5.0\%$ boundary buffer!<br>• Show Boundary Reliability collapses to $1.4\%$; Prediction Stability drops to $0.0\%$.<br>• Highlight escalation to `HUMAN_REVIEW` via Gate 4 & Gate 5 overrides. | Decision Boundary Continuum Buffer Alert |
| **8. Validation & Input Guards** | 5:00 – 5:30 | • Enter an invalid CIBIL score ($250$ or $950$) or Age ($15$).<br>• Show immediate client-side Zod validation and server-side HTTP 422 schema rejection.<br>• Demonstrates defense-in-depth data verification. | Form Field Validation Error Badges |
| **9. Synthetic Score & Limitations** | 5:30 – 6:15 | • Clarify Bureau Score: **Synthetic Bureau Score Proxy** (algorithmic simulation, not live CIBIL).<br>• Reiterate: SHAP is **model attribution, not real-world causation**.<br>• Confirm: Decision-support routing mechanism, not a legally binding credit contract. | Footer Disclaimers & Governance Badges |
| **10. Conclusion & Q&A** | 6:15 – 7:00 | • Summarize: The system replaces opaque automation with a transparent, reliability-qualified, safety-gated underwriting partnership. | Open Floor for Examiner Questions |

---

## 2. Spoken Walkthrough Transcript (Presenter Script)

### Step 1: Problem & System Motivation (0:00 – 0:45)
> *"Good morning, examiners and reviewers. Standard machine learning models in banking typically generate a raw default probability, apply an arbitrary 0.50 cutoff, and automatically approve or reject applicants. This creates severe operational vulnerabilities. The probabilities are often miscalibrated, decisions near the threshold are extremely fragile to trivial noise, and models fail silently under distribution shift.*  
>  
> *Today, we present **Credit Ledger Intelligence**, a Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk Assessment. Our core thesis is simple: **Prediction is only one component of the system. Reliability and decision context must determine operational routing.**"*

### Step 2: What the System Adds Beyond Raw Prediction (0:45 – 1:15)
> *"Looking at our compact pipeline banner at the top, you can see the architecture. We do not stop at XGBoost prediction. We perform 5-fold Platt calibration, extract local Tree SHAP attributions, apply controlled input perturbations to evaluate prediction and explanation stability, check domain data quality and macro drift, compute boundary clearance, fuse these into a composite reliability score, and pass everything through a deterministic 7-gate safety router."*

### Step 3 & 4: Prime Applicant Evaluation (1:15 – 2:30)
> *"Let us demonstrate Scenario A by loading the Prime Low Risk preset. Notice our applicant has an annual income of $95,000 and is requesting a $10,000 loan. The interface automatically calculates a Loan-to-Income ratio of 11.0%. The synthetic bureau proxy score is 795.*  
>  
> *When we click 'Run Reliability Assessment', the FastAPI backend processes the request. The calibrated default probability is **1.26%**, far below our active threshold of **35.08%**. Because the applicant is separated from the cutoff by 33.8%, our boundary reliability is a perfect **100%**."*

### Step 5: Reliability Breakdown & Single-Record Governance (2:30 – 3:15)
> *"Now observe our Reliability Engine card. The composite score is **99.8%**, or HIGH. Under controlled $\pm 3\%$ micro-perturbations, the prediction stability is **99.9%** and the SHAP explanation stability is **99.1%**.*  
>  
> *Notice an important methodological integrity feature: **Population Drift is explicitly marked UNOBSERVED**. Statistically, population drift requires a cohort of records—it cannot be fabricated from a single applicant. The system transparently reports 80% score coverage rather than inventing a zero drift score."*

### Step 6: Safety-Gated Decision Routing (3:15 – 4:00)
> *"Now look at the Operational Route: the system routes this prime applicant to **HUMAN_REVIEW**. Why? Because under our single-record governance policy, automated fast-tracking is intentionally gated whenever macro drift is unobserved. This triggers Gate 7, ensuring that unverified automated approvals do not bypass human oversight.*  
>  
> *Opening 'Why This Decision?', underwriters see the Decision Boundary Continuum showing the applicant safely outside the $\pm 5\%$ ambiguity buffer, along with the top protective SHAP drivers: low interest rate, high income, and pristine credit history."*

### Step 7: The Threshold Edge Stress Test (4:00 – 5:00)
> *"Now, let us examine what happens when a model is pushed to its limits. I load Scenario C: the Threshold Edge profile.*  
>  
> *When we run the assessment, the default probability is **35.28%** against the threshold of **35.08%**. The distance is just **0.21%**! Look at the Decision Boundary Continuum: the applicant is inside the red $\pm 5\%$ boundary buffer.*  
>  
> *Under trivial $\pm 3\%$ perturbations, the prediction stability collapses to **0.0%** because the model constantly flips its binary verdict. Boundary reliability plummets to **1.4%**, dragging composite reliability down to **39.5%**. Even though the raw probability leans toward default, our router triggers Gate 4, Gate 5, and Gate 6 overrides, escalating the file to senior human underwriters with explicit machine-readable rationale."*

### Step 8 & 9: Input Guards, Synthetic Proxy & Limitations (5:00 – 6:15)
> *"If an applicant enters an invalid CIBIL score of 250 or an age of 15, the Pydantic schema immediately intercepts the request with an HTTP 422 error, protecting the pipeline.*  
>  
> *To maintain strict academic integrity, we emphasize three limitations:  
> 1. The credit score is a **Synthetic Bureau Credit Score Proxy**, not a live pull from TransUnion or Experian.  
> 2. SHAP attributions represent **model attribution, not real-world causation**.  
> 3. The router is an **assistive decision-support triage tool**, not a legally binding lending decision."*

### Step 10: Conclusion (6:15 – 7:00)
> *"In summary, Credit Ledger Intelligence demonstrates that explainability and reliability engineering can transform brittle machine learning predictions into resilient, auditable decision-support systems. Thank you, and we welcome your questions."*
