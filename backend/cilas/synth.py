"""Deterministic synthetic PT schedule. No real clinic or patient data."""

import hashlib

import numpy as np
import pandas as pd

from . import config, schema

MIN_LEAD_DAYS = 3  # everything is booked before the T-48h snapshot
OPEN_SLOT_RATE = 0.05
EARLY_CANCEL_RATE = 0.05


def _day_slots(rng):
    """Two 4-hour halves: one has 4 follow-ups and an eval, the other 5 follow-ups."""
    eval_half = rng.integers(2)
    slots = []
    for half, start in enumerate((config.OPENING_HOUR * 60, config.LUNCH_MIN[1])):
        kinds = ["follow_up"] * 5
        if half == eval_half:
            kinds[rng.integers(5)] = "initial_eval"
        for kind in kinds:
            slots.append((start, kind))
            start += config.DURATION_MIN[kind]
    return slots


def _true_risk(propensity, lead_days, kind, visit_number, weekday, minute):
    """P(no-show or cancelled after the snapshot), given still booked at the snapshot."""
    z = -2.25 + propensity
    z += 0.045 * min(lead_days, 30)
    z += 0.35 * (kind == "initial_eval")
    z += 0.05 * min(max(visit_number - 4, 0), 10)
    z += 0.25 * (weekday in (0, 4))
    z += 0.30 * (minute < 9 * 60) + 0.25 * (minute >= 16 * 60)
    return 1 / (1 + np.exp(-z))


def generate(seed=config.SEED, n_months=config.N_MONTHS):
    """Return (appointments, truth). truth is for tests and evaluation only."""
    rng = np.random.default_rng(seed)
    start = pd.Timestamp(config.START_DATE)
    days = pd.bdate_range(start, start + pd.DateOffset(months=n_months), inclusive="left")
    minute = pd.Timedelta(minutes=1)
    rows, risks = [], []
    n_patients = 0

    def new_patient():
        nonlocal n_patients
        n_patients += 1
        digest = hashlib.sha256(f"{seed}-{n_patients}".encode()).hexdigest()[:16]
        return {
            "hash": digest,
            "propensity": rng.normal(0, 0.9),
            "visits": 0,
            "planned": 2 + rng.poisson(8),
            "last_day": -10,
        }

    for c in range(config.N_CLINICIANS):
        panel = []
        for _ in range(28):  # patients already mid-treatment when the data starts
            patient = new_patient()
            patient["visits"] = int(rng.integers(1, patient["planned"]))
            panel.append(patient)
        for d, day in enumerate(days):
            snapshot = day + pd.Timedelta(hours=config.OPENING_HOUR - config.SNAPSHOT_HOURS)
            for start_min, kind in _day_slots(rng):
                if rng.random() < OPEN_SLOT_RATE:
                    continue
                if kind == "initial_eval":
                    patient = new_patient()
                    panel.append(patient)
                    lead = int(rng.integers(MIN_LEAD_DAYS, 22))
                else:
                    ready = [p for p in panel if p["visits"] and d - p["last_day"] >= 2]
                    if not ready:
                        continue
                    patient = min(ready, key=lambda p: p["last_day"])
                    lead = int(min(MIN_LEAD_DAYS + rng.exponential(9), 35))
                patient["visits"] += 1
                patient["last_day"] = d
                if patient["visits"] >= patient["planned"]:
                    panel.remove(patient)

                start_at = day + start_min * minute
                booked_at = (
                    day - pd.Timedelta(days=lead) + int(rng.integers(8 * 60, 17 * 60)) * minute
                )
                risk = _true_risk(
                    patient["propensity"], lead, kind, patient["visits"], day.weekday(), start_min
                )
                status, cancelled_at = "completed", pd.NaT
                if rng.random() < EARLY_CANCEL_RATE:
                    window = int((snapshot - booked_at) / minute)
                    status = "cancelled"
                    cancelled_at = booked_at + int(rng.integers(1, window + 1)) * minute
                elif rng.random() < risk:
                    status = "no_show"
                    if rng.random() < 0.45:
                        window = int((start_at - snapshot) / minute)
                        status = "cancelled"
                        cancelled_at = snapshot + int(rng.integers(1, window)) * minute
                rows.append(
                    (
                        patient["hash"], f"C{c + 1:02d}", f"L{c % config.N_LOCATIONS + 1}",
                        kind, patient["visits"], booked_at, start_at,
                        config.DURATION_MIN[kind], status, cancelled_at,
                    )
                )
                risks.append(risk)

    df = pd.DataFrame(rows, columns=schema.COLUMNS[1:])
    df["true_risk"] = risks
    df = df.sort_values(["start_at", "clinician_id"], ignore_index=True)
    df.insert(0, "appointment_id", [f"A{i:06d}" for i in range(len(df))])
    return schema.validate(df[schema.COLUMNS]), df[["appointment_id", "true_risk"]]
