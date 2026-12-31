"""Features built only from what is known at each appointment's T-48h snapshot."""

import pandas as pd

from . import config

FEATURES = [
    "lead_days", "is_eval", "visit_number", "weekday", "hour", "location",
    "prior_n", "prior_bad", "prior_bad_rate", "prior_early_cancel",
]


def snapshot_at(start_at):
    return start_at.dt.normalize() + pd.Timedelta(
        hours=config.OPENING_HOUR - config.SNAPSHOT_HOURS
    )


def build(appts):
    """One row per appointment still booked at its snapshot, with features and `bad`."""
    df = appts.copy()
    for col in ("booked_at", "start_at", "cancelled_at"):
        df[col] = df[col].astype("datetime64[us]")
    df["snapshot"] = snapshot_at(df["start_at"]).astype("datetime64[us]")
    early = df["cancelled_at"] <= df["snapshot"]
    df["bad"] = (df["status"].ne("completed") & ~early).astype(int)

    # Patient history: an outcome counts only from the moment it is known.
    ended = df["start_at"] + pd.to_timedelta(df["duration_min"], unit="min")
    history = pd.DataFrame(
        {
            "patient_hash": df["patient_hash"],
            "known_at": df["cancelled_at"].fillna(ended).astype("datetime64[us]"),
            "prior_n": (~early).astype(int),
            "prior_bad": df["bad"],
            "prior_early_cancel": early.astype(int),
        }
    ).sort_values("known_at", kind="stable")
    counts = ["prior_n", "prior_bad", "prior_early_cancel"]
    history[counts] = history.groupby("patient_hash")[counts].cumsum()

    df = df[~early & (df["booked_at"] <= df["snapshot"])]
    df = pd.merge_asof(
        df.sort_values("snapshot", kind="stable"), history,
        left_on="snapshot", right_on="known_at", by="patient_hash",
    )
    df[counts] = df[counts].fillna(0)
    # Shrink towards 0.2 so one missed visit does not read as a 100% rate.
    df["prior_bad_rate"] = (df["prior_bad"] + 0.2 * 4) / (df["prior_n"] + 4)

    day = df["start_at"].dt.normalize()
    df["lead_days"] = (day - df["booked_at"].dt.normalize()).dt.days
    df["is_eval"] = df["visit_type"].eq("initial_eval").astype(int)
    df["weekday"] = df["start_at"].dt.day_of_week
    df["hour"] = df["start_at"].dt.hour
    df["location"] = df["location_id"].astype("category").cat.codes
    first = pd.Timestamp(config.START_DATE)
    df["month"] = (
        (df["start_at"].dt.year - first.year) * 12 + df["start_at"].dt.month - first.month + 1
    )
    df["date"] = day
    return df.sort_values(["start_at", "clinician_id"], ignore_index=True)
