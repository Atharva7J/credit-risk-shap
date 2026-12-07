# FINAL REPOSITORY STRUCTURE AUDIT

**System:** Reliability-Aware Adaptive Decision Routing System for Explainable Credit Risk Assessment  
**Repository State:** Software Frozen (Milestone Freeze)  
**Date of Audit:** 2026-09-29  

---

## 1. Repository Classification Summary

This document provides a comprehensive audit of all files and directories in the repository, categorizing them according to their operational, research, testing, documentation, scratch, and deployment roles.

| Category | Description | Policy & Retention Recommendation |
| :--- | :--- | :--- |
| **A. Core Production** | Active runtime modules, frozen ML artifacts, API, and compiled frontend SPA | **KEEP - FROZEN**. Required for runtime operations and inference. |
| **B. Research / Experiment** | Training scripts, EDA notebooks, raw baseline datasets, and model metadata | **KEEP - REPRODUCIBILITY**. Required to verify training pipeline and provenance. |
| **C. Tests** | Validated regression test suites and end-to-end scenario verifications | **KEEP - CONTINUOUS VALIDATION**. Required to verify deterministic system behavior. |
| **D. Documentation** | Formal technical disclosure, architecture specs, patent support, and viva guides | **KEEP - PRIMARY RESEARCH ASSETS**. The definitive record of system behavior. |
| **E. Temporary / Debug / Scratch** | Intermediate test logs, validation outputs, and legacy backups | **ARCHIVE / AUDIT LOG**. Retained as empirical audit evidence; do not modify. |
| **F. Deployment** | Container definitions, PaaS configs, runtime specifications, package lists | **KEEP - DEPLOYMENT READY**. Required for Cloud/PaaS deployment and environment setup. |

---

## 2. Comprehensive File Inventory & Classification

### A. Core Production Modules & Artifacts
| File / Directory Path | Category | Exact Purpose | Recommendation |
| :--- | :--- | :--- | :--- |
| `main.py` | A. Core Production | FastAPI application root; registers `POST /predict`, mounts SPA at `/`, handles CORS, schema validation, and endpoint orchestration. | **KEEP (FROZEN)** |
| `src/decision_router.py` | A. Core Production | Implements two-tier 7-gate adaptive routing engine, safety overrides, and underwriter triage rationale. | **KEEP (FROZEN)** |
| `src/reliability_engine.py` | A. Core Production | Evaluates 5-dimensional composite reliability score ($R$), score coverage ($80\%$ vs $100\%$), and partial-mode weighting. | **KEEP (FROZEN)** |
| `src/explanation.py` | A. Core Production | Tree SHAP explainer extraction from `CalibratedClassifierCV`, feature attribution ranking, and cosine/Spearman stability. | **KEEP (FROZEN)** |
| `src/perturbation_engine.py` | A. Core Production | Generates controlled $\pm 3\%$ Gaussian/uniform noise perturbations across continuous numerical applicant attributes. | **KEEP (FROZEN)** |
| `src/stability.py` | A. Core Production | Evaluates prediction stability ($S_{\text{pred}}$) under controlled input perturbations. | **KEEP (FROZEN)** |
| `src/drift_detector.py` | A. Core Production | Population drift detection (PSI, KS-statistic, Total Variation Distance) for cohort monitoring; enforces unobserved state for $N=1$. | **KEEP (FROZEN)** |
| `src/simulate_bureau_score.py` | A. Core Production | Algorithmic proxy generator for synthetic bureau credit score ($300 - 900$) based on applicant history. | **KEEP (FROZEN)** |
| `src/__init__.py` | A. Core Production | Python package initializer for `src/`. | **KEEP (FROZEN)** |
| `credit_risk_model.pkl` | A. Core Production | Serialized 5-fold Platt-calibrated XGBoost classifier pipeline (`XGB-RA-1.0`). | **KEEP (FROZEN)** |
| `best_threshold.pkl` | A. Core Production | Serialized decision threshold ($\tau = 0.35075788898642135$) derived from validation set $F_1$ optimization. | **KEEP (FROZEN)** |
| `reference_stats.json` | A. Core Production | Training baseline statistical distributions (means, standard deviations, categorical bins) for drift and quality scoring. | **KEEP (FROZEN)** |
| `static/` | A. Core Production | Compiled production React 19 + Vite single-page application bundle (`index.html`, assets, SVG favicons). | **KEEP (FROZEN)** |

### B. Research & Experimentation Assets
| File / Directory Path | Category | Exact Purpose | Recommendation |
| :--- | :--- | :--- | :--- |
| `retrain_model.py` | B. Research / Experiment | Standalone model training, 5-fold Platt calibration, randomized hyperparameter optimization, threshold derivation, and stats export. | **KEEP (ARCHIVED / READ-ONLY)** |
| `Credit_Risk.ipynb` | B. Research / Experiment | Exploratory Data Analysis, initial logistic regression baseline, feature distributions, and XGBoost prototyping. | **KEEP (RESEARCH PROVENANCE)** |
| `credit_risk_dataset.csv` | B. Research / Experiment | Baseline credit dataset containing 32,581 applicant loan historical records used for training and validation splits. | **KEEP (DATASET REPOSITORY)** |
| `model_metadata.json` | B. Research / Experiment | Serialized model metadata, hyperparameters, feature schema, calibration parameters, and training metrics ($F_1$, ROC-AUC). | **KEEP (AUDITABLE METADATA)** |
| `best_threshold_OLD.pkl` | B. Research / Experiment | Legacy uncalibrated threshold checkpoint from initial prototyping. | **ARCHIVE CANDIDATE** (Historical reference only) |
| `credit_risk_model_OLD.pkl` | B. Research / Experiment | Legacy uncalibrated XGBoost model checkpoint prior to 5-fold Platt calibration implementation. | **ARCHIVE CANDIDATE** (Historical reference only) |
| `frontend/src/` | B. Research / Front-Source | React 19 / TypeScript source components, hooks, state machines, presets, and Zod validation logic. | **KEEP (SOURCE REPOSITORY)** |

### C. Test Suites
| File / Directory Path | Category | Exact Purpose | Recommendation |
| :--- | :--- | :--- | :--- |
| `scratch/test_api_endpoints.py` | C. Tests | Automated regression test suite for `POST /predict`, `GET /`, `GET /docs`, input validation (422), and response contracts. | **KEEP (REGRESSION SUITE)** |
| `scratch/test_decision_router.py` | C. Tests | Unit and integration test suite for the 7-gate decision router, safety overrides, and partial-mode policies. | **KEEP (ROUTER TEST SUITE)** |
| `scratch/test_reliability_engine.py` | C. Tests | Unit test suite for the 5-dimensional composite reliability engine, score coverage, and edge cases. | **KEEP (RELIABILITY TEST SUITE)** |
| `scratch/test_milestone12_scenarios.py` | C. Tests | End-to-end verification script evaluating Scenarios A–F and reproducibility runs against live/simulated components. | **KEEP (SCENARIO VALIDATION)** |

### D. Documentation Assets
| File / Directory Path | Category | Exact Purpose | Recommendation |
| :--- | :--- | :--- | :--- |
| `README.md` | D. Documentation | Primary entry point; installation, architecture, API, Windows execution, and academic disclosures. | **KEEP (PRIMARY README)** |
| `docs/FINAL_REPOSITORY_STRUCTURE.md` | D. Documentation | Complete inventory, categorization, and retention policy of all files across the project. | **KEEP (GOVERNANCE RECORD)** |
| `docs/FINAL_SYSTEM_EVIDENCE_MATRIX.md` | D. Documentation | Traceability matrix linking each system component to source files, inputs, outputs, tests, and limitations. | **KEEP (AUDIT MATRIX)** |
| `docs/FINAL_EXPERIMENTAL_RESULTS.md` | D. Documentation | Rigorous documentation of empirical results across Scenarios A through F with exact observed numerical telemetry. | **KEEP (EXPERIMENT RECORD)** |
| `docs/RESEARCH_CONTRIBUTION_MAP.md` | D. Documentation | Technical dissection of the proposed research framework: stability, explainability, boundary proximity, and routing. | **KEEP (RESEARCH SPECIFICATION)** |
| `docs/FINAL_LIMITATIONS.md` | D. Documentation | Categorized registry of data, methodology, deployment, and governance limitations. | **KEEP (GOVERNANCE SPECIFICATION)** |
| `docs/system-architecture.md` | D. Documentation | Comprehensive architectural specification of backend and frontend data flows, contracts, and lifecycle. | **KEEP (ARCHITECTURE SPECIFICATION)** |
| `docs/DEMO_SCRIPT.md` | D. Documentation | 5 to 7 minute end-to-end demonstration script walking through the live running UI and core research concepts. | **KEEP (DEMO SPECIFICATION)** |
| `docs/VIVA_QA.md` | D. Documentation | In-depth technical viva examination questions and evidence-based answers for academic defense. | **KEEP (VIVA DEFENSE SPECIFICATION)** |
| `docs/PATENT_TECHNICAL_DISCLOSURE.md` | D. Documentation | Formal 20-section technical invention disclosure drafted in accordance with Indian Patent Office CRI Guidelines (2025). | **KEEP (PATENT ASSET)** |
| `docs/PATENT_FIGURE_SPECIFICATION.md` | D. Documentation | Technical block diagram and process flow drawings specification (Figures 1–9) with standard component numerals. | **KEEP (PATENT DRAWINGS SPECIFICATION)** |
| `docs/FINAL_EVIDENCE_INDEX.md` | D. Documentation | Traceability mapping between formal requirements, source code, test suites, and empirical logs. | **KEEP (INDEX SPECIFICATION)** |
| `docs/FINAL_PROJECT_STATUS.md` | D. Documentation | Final software freeze declaration, component acceptance status, and milestone completion sign-off. | **KEEP (SIGN-OFF DECLARATION)** |

### E. Scratch, Logs & Historical Backups
| File / Directory Path | Category | Exact Purpose | Recommendation |
| :--- | :--- | :--- | :--- |
| `scratch/milestone12_test_results.json` | E. Scratch / Audit Log | Serialized machine-readable outputs for Scenarios A, B, and C used for numerical ground-truth verification. | **KEEP (HISTORICAL AUDIT EVIDENCE)** |
| `scratch/MILESTONE_12_DEMO_VALIDATION.md` | E. Scratch / Audit Log | Markdown validation log from Milestone 12 test execution and scenario validation runs. | **KEEP (HISTORICAL AUDIT EVIDENCE)** |
| `scratch/audit_milestone7_quality.py` | E. Scratch / Debug | Intermediate quality check script created during Milestone 7 audit. | **ARCHIVE CANDIDATE** (Diagnostic utility) |
| `static_legacy_backup/` | E. Scratch / Backup | Legacy HTML/JS frontend assets preserved as a fallback during the Milestone 10 Vite migration. | **ARCHIVE CANDIDATE** (Safe to archive) |

### F. Deployment & Environment Configuration
| File / Directory Path | Category | Exact Purpose | Recommendation |
| :--- | :--- | :--- | :--- |
| `requirements.txt` | F. Deployment | Python package dependencies for backend runtime (FastAPI, Uvicorn, Pydantic, Scikit-Learn, XGBoost, SHAP, SciPy). | **KEEP (CORE DEPENDENCIES)** |
| `runtime.txt` | F. Deployment | Python environment declaration (`python-3.11.9`) for PaaS deployment runners. | **KEEP (RUNTIME CONFIG)** |
| `render.yaml` | F. Deployment | Render.com web service blueprint specification (build and start commands). | **KEEP (DEPLOYMENT BLUEPRINT)** |
| `frontend/package.json` | F. Deployment | Node.js package manifests, dependencies (React 19, Motion, Recharts, Vite 8, Tailwind v4), and build scripts. | **KEEP (BUILD SPECIFICATION)** |
| `frontend/vite.config.ts` | F. Deployment | Vite compilation configuration, React plugin integration, and proxy configurations. | **KEEP (BUILD SPECIFICATION)** |
| `frontend/tsconfig.json` | F. Deployment | TypeScript compiler options, type checking rules, and project references. | **KEEP (BUILD SPECIFICATION)** |
| `.gitignore` | F. Deployment | Specifies files excluded from version control (node_modules, caches, logs). | **KEEP (VERSION CONTROL)** |

---

## 3. Retention & Archival Protocol

1. **Production Freeze:** No edits are permitted to files in Category A (`src/`, `main.py`, `credit_risk_model.pkl`, `best_threshold.pkl`, `reference_stats.json`, `static/`).
2. **Archival Staging:** Category E files designated as `ARCHIVE CANDIDATE` (`best_threshold_OLD.pkl`, `credit_risk_model_OLD.pkl`, `static_legacy_backup/`, `scratch/audit_milestone7_quality.py`) should be preserved in cold storage or an archive subdirectory for clean repository hygiene without impacting runtime or reproducibility.
3. **Reproducibility Guarantee:** All dependencies required to execute the test suite, compile the UI, and start the inference server are completely declared in Category F.
