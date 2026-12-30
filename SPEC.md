# Cilas — V1 Spec

## What it does & who it's for
Dynamic schedule and capacity forecaster for multi-location outpatient clinics, starting with Physical Therapy & Rehab. Built for clinic directors and front-desk leads who lose revenue to no-shows and late cancellations but don't want to burn out clinicians with overtime.

## The one thing Version 1 must do
Take a zero-PHI clinic schedule (starting with realistic synthetic PT data), predict slot-level no-show/late-cancel probability at T-48h, and recommend which follow_up slots are safe to double-book while keeping expected clinician overtime risk under 10%—surfaced in a simple ROI & daily triage dashboard.

## What we're NOT building in V1
- No real EHR integrations, webhooks, or live APIs (CSV / synthetic data only).
- No PHI (no patient names, phone numbers, DOBs, or SSNs—hashed IDs only).
- No user auth, multi-tenant billing, or clinic onboarding flows.
- No SMS/email reminder sending or automated patient outreach.
- No clinician-facing mobile app.

## Tech Stack
- **Backend / ML:** Python 3.11+, FastAPI, LightGBM, scikit-learn (calibration), NumPy/SciPy (Poisson-Binomial overbooking math), DuckDB.
- **Frontend:** Next.js (App Router, TypeScript), Tailwind CSS, Recharts.
- **Core Rule:** Deterministic synthetic data generation (fixed random seed) and zero-PHI schema only.
