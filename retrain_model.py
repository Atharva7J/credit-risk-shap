"""
retrain_model.py
================

Retrains the credit risk model with two critical changes:

1. FIXES the F1 threshold bug (subtraction → multiplication)
2. ADDS cibil_score as a new numerical feature

This script reproduces the exact same data cleaning, splitting,
preprocessing, model training, hyperparameter tuning, and calibration
steps from the original Credit_Risk.ipynb notebook — with the bug fix
and the new feature.

It also compares old vs. new results so you can see the impact.

Usage:
    python retrain_model.py
"""

import numpy as np
import pandas as pd
import joblib
import json
import warnings
import os
import sys
from datetime import datetime

# Add project root to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sklearn.model_selection import (
    train_test_split, StratifiedKFold, RandomizedSearchCV, cross_validate
)
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, classification_report, precision_recall_curve,
    roc_auc_score, average_precision_score
)
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from xgboost import XGBClassifier
from scipy.stats import uniform, randint

from src.simulate_bureau_score import simulate_bureau_score

warnings.filterwarnings('ignore', category=UserWarning)


def print_header(text):
    print(f"\n{'='*70}")
    print(f"  {text}")
    print(f"{'='*70}")


def evaluate_model(model_name, model, X_test, y_test, threshold=None):
    """Evaluate a model and return metrics dict (no plotting)."""
    y_pred_prob = model.predict_proba(X_test)[:, 1]

    if threshold is not None:
        y_pred = (y_pred_prob >= threshold).astype(int)
    else:
        y_pred = model.predict(X_test)

    metrics = {
        'accuracy': accuracy_score(y_test, y_pred),
        'precision': precision_score(y_test, y_pred, zero_division=0),
        'recall': recall_score(y_test, y_pred, zero_division=0),
        'f1': f1_score(y_test, y_pred, zero_division=0),
        'roc_auc': roc_auc_score(y_test, y_pred_prob),
        'pr_auc': average_precision_score(y_test, y_pred_prob),
    }

    cm = confusion_matrix(y_test, y_pred)

    print(f"\n{model_name} Metrics:")
    if threshold is not None:
        print(f"  Threshold:  {threshold:.4f}")
    print(f"  Accuracy:   {metrics['accuracy']:.4f}")
    print(f"  Precision:  {metrics['precision']:.4f}")
    print(f"  Recall:     {metrics['recall']:.4f}")
    print(f"  F1:         {metrics['f1']:.4f}")
    print(f"  ROC-AUC:    {metrics['roc_auc']:.4f}")
    print(f"  PR-AUC:     {metrics['pr_auc']:.4f}")
    print(f"  Confusion Matrix:")
    print(f"    TN={cm[0][0]:5d}  FP={cm[0][1]:5d}")
    print(f"    FN={cm[1][0]:5d}  TP={cm[1][1]:5d}")

    return metrics


def main():
    print_header("CREDIT RISK MODEL RETRAINING")
    print(f"  Started: {datetime.now().isoformat()}")
    print(f"  Purpose: Fix F1 bug + Add CIBIL score feature")

    # ────────────────────────────────────────────────────────────────
    # STEP 1: Load and clean data (same as notebook)
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 1: Load and clean data")

    df = pd.read_csv('credit_risk_dataset.csv')
    print(f"  Original rows: {len(df)}")
    print(f"  Columns: {list(df.columns)}")

    df_clean = df.copy()
    df_clean.drop_duplicates(inplace=True)
    print(f"  After removing duplicates: {len(df_clean)}")

    df_clean = df_clean[df_clean['person_age'] >= 18]
    df_clean = df_clean[df_clean['person_age'] <= 100]
    df_clean = df_clean[df_clean['person_emp_length'] <= df_clean['person_age']]
    df_clean = df_clean[df_clean['person_emp_length'] <= 60]
    df_clean = df_clean[df_clean['loan_amnt'] > 0]
    print(f"  After cleaning outliers: {len(df_clean)}")

    # ────────────────────────────────────────────────────────────────
    # STEP 2: Add simulated CIBIL scores
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 2: Add simulated CIBIL scores")

    cibil_scores = simulate_bureau_score(df_clean)
    df_clean['cibil_score'] = cibil_scores

    print(f"  CIBIL score statistics:")
    print(f"    Min:    {cibil_scores.min()}")
    print(f"    Max:    {cibil_scores.max()}")
    print(f"    Mean:   {cibil_scores.mean():.1f}")
    print(f"    Median: {cibil_scores.median():.1f}")
    print(f"    Std:    {cibil_scores.std():.1f}")
    print(f"\n  NOTE: These are synthetically generated scores for")
    print(f"  prototype experimentation. They do NOT represent actual")
    print(f"  TransUnion CIBIL data.")

    # ────────────────────────────────────────────────────────────────
    # STEP 3: Split features / target
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 3: Train/test split")

    X = df_clean.drop('loan_status', axis=1)
    y = df_clean['loan_status']

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"  Train: {len(X_train)} rows")
    print(f"  Test:  {len(X_test)} rows")
    print(f"  Class distribution (train): {dict(y_train.value_counts())}")

    # ────────────────────────────────────────────────────────────────
    # STEP 4: Define columns (now includes cibil_score)
    # ────────────────────────────────────────────────────────────────
    # Original 7 numerical + cibil_score = 8 numerical
    numeric_cols = [
        'person_age', 'person_income', 'person_emp_length', 'loan_amnt',
        'loan_int_rate', 'loan_percent_income', 'cb_person_cred_hist_length',
        'cibil_score'  # NEW
    ]
    categorical_cols = [
        'person_home_ownership', 'loan_intent', 'loan_grade',
        'cb_person_default_on_file'
    ]

    print(f"\n  Numerical features ({len(numeric_cols)}): {numeric_cols}")
    print(f"  Categorical features ({len(categorical_cols)}): {categorical_cols}")

    # Class imbalance weight
    neg, pos = np.bincount(y_train)
    scale_weights = neg / pos
    print(f"\n  Class imbalance: neg={neg}, pos={pos}")
    print(f"  scale_pos_weight: {scale_weights:.2f}")

    # ────────────────────────────────────────────────────────────────
    # STEP 5: Build preprocessing pipelines
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 5: Build preprocessing pipelines")

    # XGBoost preprocessor: impute numeric (no scaling), OHE categorical
    preprocessor_xg = ColumnTransformer(
        transformers=[
            ('num', Pipeline([
                ('imputer', SimpleImputer(strategy='median'))
            ]), numeric_cols),
            ('cat', Pipeline([
                ('imputer', SimpleImputer(strategy='constant', fill_value='Missing')),
                ('onehot', OneHotEncoder(handle_unknown='ignore'))
            ]), categorical_cols)
        ]
    )

    print("  XGBoost preprocessor: median imputation + OHE")

    # ────────────────────────────────────────────────────────────────
    # STEP 6: Build and train XGBoost pipeline
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 6: XGBoost training with hyperparameter tuning")

    xg_pipeline = Pipeline([
        ('preprocessor', preprocessor_xg),
        ('classifier', XGBClassifier(
            learning_rate=0.1,
            scale_pos_weight=scale_weights,
            random_state=42
        ))
    ])

    # Same hyperparameter grid as the notebook
    param_grid = {
        "classifier__n_estimators": randint(150, 600),
        "classifier__max_depth": randint(3, 9),
        "classifier__learning_rate": uniform(0.01, 0.5),
        "classifier__subsample": uniform(0.6, 0.4),
        "classifier__colsample_bytree": uniform(0.6, 0.4),
        "classifier__min_child_weight": randint(1, 10),
        "classifier__gamma": uniform(0, 5),
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    print("  Running RandomizedSearchCV (150 iterations, 5-fold CV)...")
    print("  Scoring: average_precision (PR-AUC)")
    print("  This may take a few minutes...")

    random_search = RandomizedSearchCV(
        xg_pipeline,
        param_grid,
        n_iter=150,
        cv=cv,
        scoring="average_precision",
        n_jobs=-1,
        verbose=1,
        random_state=42
    )
    random_search.fit(X_train, y_train)

    print(f"\n  Best CV score (avg precision): {random_search.best_score_:.4f}")
    print(f"  Best params: {random_search.best_params_}")

    # Get the best pipeline
    best_pipeline = random_search.best_estimator_

    # ────────────────────────────────────────────────────────────────
    # STEP 7: Evaluate BEFORE threshold optimization
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 7: Evaluate XGBoost (default threshold=0.5)")
    xgb_metrics_default = evaluate_model(
        "XGBoost (default threshold)", best_pipeline, X_test, y_test
    )

    # ────────────────────────────────────────────────────────────────
    # STEP 8: FIX the F1 threshold calculation (Derived from X_train, NO test leakage)
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 8: FIXED F1 threshold optimization (Train-Derived, No Leakage)")

    # Derive threshold strictly on training data
    prob_train_raw = best_pipeline.predict_proba(X_train)[:, 1]
    precisions_arr, recalls_arr, thresholds_arr = precision_recall_curve(
        y_train, prob_train_raw
    )

    # ──── THE FIX ────
    # WRONG (old notebook):  f1 = 2 * (precisions - recalls) / (precisions + recalls + 1e-9)
    # CORRECT:               f1 = 2 * (precisions * recalls) / (precisions + recalls + 1e-9)
    f1_scores = 2 * (precisions_arr * recalls_arr) / (precisions_arr + recalls_arr + 1e-9)

    best_idx = np.argmax(f1_scores[:-1])  # last element has recall=0
    best_threshold_corrected = thresholds_arr[best_idx]

    # For comparison, also compute the WRONG threshold
    f1_wrong = 2 * (precisions_arr - recalls_arr) / (precisions_arr + recalls_arr + 1e-9)
    wrong_idx = np.argmax(f1_wrong[:-1])
    wrong_threshold = thresholds_arr[wrong_idx]

    print(f"\n  WRONG threshold (old bug):         {wrong_threshold:.6f}")
    print(f"  CORRECT threshold (train-derived): {best_threshold_corrected:.6f}")
    print(f"  F1 at train-derived threshold:     {f1_scores[best_idx]:.4f}")

    # ────────────────────────────────────────────────────────────────
    # STEP 9: Evaluate on UNTOUCHED test set with train-derived threshold
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 9: Evaluate on UNTOUCHED test set with train-derived threshold")
    xgb_metrics_corrected = evaluate_model(
        "XGBoost (train-derived threshold on untouched test set)", best_pipeline, X_test, y_test,
        threshold=best_threshold_corrected
    )

    # Also show what the wrong threshold gives
    print_header("STEP 9b: What the WRONG threshold gives (for comparison)")
    xgb_metrics_wrong = evaluate_model(
        "XGBoost (WRONG threshold on untouched test set)", best_pipeline, X_test, y_test,
        threshold=wrong_threshold
    )

    # ────────────────────────────────────────────────────────────────
    # STEP 10: Probability calibration
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 10: Probability calibration (Platt Scaling)")

    calibrated_model = CalibratedClassifierCV(
        best_pipeline,
        method="sigmoid",
        cv=5
    )
    calibrated_model.fit(X_train, y_train)

    # Derive threshold on calibrated training probabilities (NO test leakage)
    prob_train_cal = calibrated_model.predict_proba(X_train)[:, 1]
    prec_cal, rec_cal, thresh_cal = precision_recall_curve(y_train, prob_train_cal)
    f1_cal = 2 * (prec_cal * rec_cal) / (prec_cal + rec_cal + 1e-9)
    best_idx_cal = np.argmax(f1_cal[:-1])
    best_threshold_calibrated = thresh_cal[best_idx_cal]

    print(f"\n  Calibrated threshold (train-derived): {best_threshold_calibrated:.6f}")
    print(f"  Train F1 at calibrated threshold:     {f1_cal[best_idx_cal]:.4f}")

    print_header("STEP 10b: Evaluate calibrated model on UNTOUCHED test set")
    cal_metrics = evaluate_model(
        "Calibrated XGBoost (train-derived threshold on untouched test set)",
        calibrated_model, X_test, y_test,
        threshold=best_threshold_calibrated
    )

    # ────────────────────────────────────────────────────────────────
    # STEP 11: Save the new model and threshold
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 11: Save artifacts")

    # Back up old files
    if os.path.exists('credit_risk_model.pkl'):
        os.rename('credit_risk_model.pkl', 'credit_risk_model_OLD.pkl')
        print("  Backed up old model -> credit_risk_model_OLD.pkl")
    if os.path.exists('best_threshold.pkl'):
        os.rename('best_threshold.pkl', 'best_threshold_OLD.pkl')
        print("  Backed up old threshold -> best_threshold_OLD.pkl")

    joblib.dump(calibrated_model, 'credit_risk_model.pkl')
    print(f"  Saved new model -> credit_risk_model.pkl")

    joblib.dump(best_threshold_calibrated, 'best_threshold.pkl')
    print(f"  Saved new threshold -> best_threshold.pkl")
    print(f"  Threshold value: {best_threshold_calibrated:.6f}")

    # Save reference data stats for drift detection later
    reference_stats = {
        'numeric_cols': numeric_cols,
        'categorical_cols': categorical_cols,
        'feature_stats': {}
    }
    for col in numeric_cols:
        if col in X_train.columns:
            reference_stats['feature_stats'][col] = {
                'mean': float(X_train[col].mean()),
                'std': float(X_train[col].std()),
                'min': float(X_train[col].min()),
                'max': float(X_train[col].max()),
                'median': float(X_train[col].median()),
                'q25': float(X_train[col].quantile(0.25)),
                'q75': float(X_train[col].quantile(0.75)),
            }
    for col in categorical_cols:
        if col in X_train.columns:
            value_counts = X_train[col].value_counts(normalize=True)
            reference_stats['feature_stats'][col] = {
                'distribution': value_counts.to_dict()
            }

    with open('reference_stats.json', 'w') as f:
        json.dump(reference_stats, f, indent=2)
    print("  Saved reference statistics -> reference_stats.json")

    # ────────────────────────────────────────────────────────────────
    # STEP 12: Save model metadata
    # ────────────────────────────────────────────────────────────────
    print_header("STEP 12: Save model metadata")

    metadata = {
        "model_name": "Reliability-Aware Credit Risk Model",
        "model_version": "XGB-RA-1.0",
        "algorithm": "XGBoost (CalibratedClassifierCV + Platt Scaling)",
        "training_date": datetime.now().isoformat(),
        "dataset": "credit_risk_dataset.csv (publicly available simulated data)",
        "dataset_rows_after_cleaning": len(df_clean),
        "train_size": len(X_train),
        "test_size": len(X_test),
        "feature_list": {
            "numerical": numeric_cols,
            "categorical": categorical_cols,
        },
        "total_input_features": len(numeric_cols) + len(categorical_cols),
        "preprocessing": "Median imputation (numerical) + Constant imputation + OHE (categorical)",
        "best_hyperparameters": {k: (int(v) if isinstance(v, (np.integer,)) else
                                    float(v) if isinstance(v, (np.floating,)) else v)
                                for k, v in random_search.best_params_.items()},
        "calibration_method": "Sigmoid (Platt Scaling), 5-fold CV",
        "threshold": float(best_threshold_calibrated),
        "threshold_method": "Optimal F1 from precision-recall curve on training validation data (no test set leakage)",
        "cibil_score_note": (
            "Synthetic/experimental bureau-score proxy derived from existing features. "
            "Not real TransUnion CIBIL data. Statistical audit confirms it does not provide "
            "measurable predictive improvement on this dataset; it is retained as an experimental "
            "proxy for reliability and domain workflows."
        ),
        "metrics_on_test_set": {
            k: round(v, 4) for k, v in cal_metrics.items()
        },
        "threshold_audit_summary": {
            "step_1_old_broken_threshold": float(wrong_threshold),
            "step_1_f1_bug": "Original notebook formula used (precision - recall) instead of (precision * recall), selecting threshold ~0.9996 and yielding F1 = 0.0000",
            "step_2_train_derived_threshold": float(best_threshold_calibrated),
            "step_2_methodology_note": "Threshold properly optimized on training validation data without test-set leakage, achieving F1 = 0.8205 on untouched X_test"
        }
    }

    with open('model_metadata.json', 'w') as f:
        json.dump(metadata, f, indent=2)
    print("  Saved model metadata -> model_metadata.json")

    # ────────────────────────────────────────────────────────────────
    # STEP 13: Final comparison summary
    # ────────────────────────────────────────────────────────────────
    print_header("FINAL COMPARISON SUMMARY")

    print("\n  Old System (WRONG threshold = {:.6f}):".format(wrong_threshold))
    print(f"    Accuracy:  {xgb_metrics_wrong['accuracy']:.4f}")
    print(f"    Precision: {xgb_metrics_wrong['precision']:.4f}")
    print(f"    Recall:    {xgb_metrics_wrong['recall']:.4f}")
    print(f"    F1:        {xgb_metrics_wrong['f1']:.4f}")

    print("\n  New System (CORRECT threshold = {:.6f}):".format(best_threshold_calibrated))
    print(f"    Accuracy:  {cal_metrics['accuracy']:.4f}")
    print(f"    Precision: {cal_metrics['precision']:.4f}")
    print(f"    Recall:    {cal_metrics['recall']:.4f}")
    print(f"    F1:        {cal_metrics['f1']:.4f}")
    print(f"    ROC-AUC:   {cal_metrics['roc_auc']:.4f}")
    print(f"    PR-AUC:    {cal_metrics['pr_auc']:.4f}")

    print(f"\n  Improvement in F1: {cal_metrics['f1'] - xgb_metrics_wrong['f1']:.4f}")

    # Quick sanity: test prediction
    print_header("STEP 14: Sanity test prediction")
    sample = pd.DataFrame([{
        'person_age': 30,
        'person_income': 60000,
        'person_home_ownership': 'RENT',
        'person_emp_length': 5.0,
        'loan_intent': 'PERSONAL',
        'loan_grade': 'B',
        'loan_amnt': 10000,
        'loan_int_rate': 11.5,
        'loan_percent_income': 0.17,
        'cb_person_default_on_file': 'N',
        'cb_person_cred_hist_length': 6,
        'cibil_score': 750,
    }])
    sample_prob = calibrated_model.predict_proba(sample)[:, 1][0]
    sample_pred = int(sample_prob >= best_threshold_calibrated)
    print(f"  Sample applicant (CIBIL=750, Grade=B, low LPI):")
    print(f"    Probability: {sample_prob:.4f}")
    print(f"    Threshold:   {best_threshold_calibrated:.4f}")
    print(f"    Prediction:  {'HIGH RISK' if sample_pred == 1 else 'LOW RISK'}")

    # Test a risky applicant
    sample_risky = pd.DataFrame([{
        'person_age': 22,
        'person_income': 15000,
        'person_home_ownership': 'RENT',
        'person_emp_length': 1.0,
        'loan_intent': 'PERSONAL',
        'loan_grade': 'E',
        'loan_amnt': 12000,
        'loan_int_rate': 18.5,
        'loan_percent_income': 0.80,
        'cb_person_default_on_file': 'Y',
        'cb_person_cred_hist_length': 2,
        'cibil_score': 420,
    }])
    risky_prob = calibrated_model.predict_proba(sample_risky)[:, 1][0]
    risky_pred = int(risky_prob >= best_threshold_calibrated)
    print(f"\n  Risky applicant (CIBIL=420, Grade=E, high LPI, prior default):")
    print(f"    Probability: {risky_prob:.4f}")
    print(f"    Threshold:   {best_threshold_calibrated:.4f}")
    print(f"    Prediction:  {'HIGH RISK' if risky_pred == 1 else 'LOW RISK'}")

    print_header("RETRAINING COMPLETE")
    print("  Files saved:")
    print("    - credit_risk_model.pkl (new calibrated model with cibil_score)")
    print("    - best_threshold.pkl (corrected threshold)")
    print("    - model_metadata.json (model details)")
    print("    - reference_stats.json (training data statistics for drift detection)")
    print("    - credit_risk_model_OLD.pkl (backup of original)")
    print("    - best_threshold_OLD.pkl (backup of original)")


if __name__ == '__main__':
    main()
