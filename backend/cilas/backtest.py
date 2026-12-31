"""Apply recommendations to the held-out months and measure what would have happened."""

import numpy as np
import pandas as pd

from . import config, model, overbook


def recommend(test):
    """Choose double-books for every clinician-day. Returns (slots, days)."""
    slots, days = [], []
    for (date, clinician), day in test.groupby(["date", "clinician_id"], sort=True):
        day = day.sort_values("start_at").copy()
        starts = (day["start_at"].dt.hour * 60 + day["start_at"].dt.minute).to_numpy()
        durations = day["duration_min"].to_numpy()
        added, risk, behind = overbook.choose(
            starts, durations, day["risk"].to_numpy(), day["visit_type"].eq("follow_up").to_numpy()
        )
        before = overbook.day_risks(
            starts, durations, 1 - day["risk"].to_numpy(), np.zeros(len(day), dtype=bool)
        )[0][0]
        day["double_book"] = added
        slots.append(day)
        days.append(
            {
                "date": date, "clinician_id": clinician, "location_id": day["location_id"].iloc[0],
                "booked": len(day), "added": int(added.sum()),
                "overtime_before": float(before), "overtime_after": risk,
                "behind_after": behind,
            }
        )
    return pd.concat(slots, ignore_index=True), pd.DataFrame(days)


def replay(slots, days, truth, seed=config.SEED):
    """Add realized outcomes to `days`, plus the risk under the generator's true odds."""
    rng = np.random.default_rng(seed)
    slots = slots.merge(truth, on="appointment_id", validate="one_to_one")
    slots["added_visit"] = slots["double_book"] & (rng.random(len(slots)) < config.ADDED_SHOW_PROB)
    rows = []
    for (date, clinician), day in slots.groupby(["date", "clinician_id"], sort=True):
        starts = (day["start_at"].dt.hour * 60 + day["start_at"].dt.minute).to_numpy()
        durations = day["duration_min"].to_numpy()
        minutes_over, peak_behind = overbook.realized_behind(
            starts, durations, day["bad"].eq(0), day["added_visit"]
        )
        rows.append(
            {
                "date": date, "clinician_id": clinician,
                "added_completed": int(day["added_visit"].sum()),
                "minutes_over": minutes_over,
                "peak_behind": peak_behind,
                "overtime_true_odds": float(
                    overbook.day_risks(
                        starts, durations, 1 - day["true_risk"].to_numpy(), day["double_book"]
                    )[0][0]
                ),
            }
        )
    days = days.merge(pd.DataFrame(rows), on=["date", "clinician_id"], validate="one_to_one")
    days["overtime"] = days["minutes_over"] > config.OVERTIME_GRACE_MIN
    return days


def summarize(feats, test, days):
    booked = days[days["added"] > 0]
    base_rate = feats.loc[feats["month"].isin(config.TRAIN_MONTHS), "bad"].mean()
    n = len(booked)
    realized = float(booked["overtime"].mean()) if n else 0.0
    return {
        "first_day": str(days["date"].min().date()),
        "last_day": str(days["date"].max().date()),
        "slots": len(test),
        "bad_rate": float(test["bad"].mean()),
        "brier_model": model.brier(test["risk"], test["bad"]),
        "brier_base_rate": model.brier(base_rate, test["bad"]),
        "clinician_days": len(days),
        "double_booked_days": n,
        "added": int(days["added"].sum()),
        "added_completed": int(days["added_completed"].sum()),
        "behind_predicted": float(booked["behind_after"].mean()) if n else 0.0,
        "behind_realized": float((booked["peak_behind"] >= config.BEHIND_MIN).mean()) if n else 0.0,
        "overtime_predicted": float(booked["overtime_after"].mean()) if n else 0.0,
        "overtime_true_odds": float(booked["overtime_true_odds"].mean()) if n else 0.0,
        "overtime_realized": realized,
        "overtime_realized_se": float(np.sqrt(realized * (1 - realized) / n)) if n else 0.0,
    }
