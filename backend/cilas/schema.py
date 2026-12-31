"""Zero-PHI appointment schema. Anything not on the allowlist is rejected."""

import pandas as pd

COLUMNS = [
    "appointment_id",
    "patient_hash",
    "clinician_id",
    "location_id",
    "visit_type",
    "visit_number",
    "booked_at",
    "start_at",
    "duration_min",
    "status",
    "cancelled_at",
]
DATE_COLUMNS = ["booked_at", "start_at", "cancelled_at"]
VISIT_TYPES = {"follow_up", "initial_eval"}
STATUSES = {"completed", "no_show", "cancelled"}
HASH_PATTERN = r"[0-9a-f]{16}"


class SchemaError(ValueError):
    pass


def validate(df: pd.DataFrame) -> pd.DataFrame:
    # Report column names only, never values: a rejected file may contain PHI.
    extra = sorted(set(df.columns) - set(COLUMNS))
    if extra:
        raise SchemaError(f"Columns not on the zero-PHI allowlist: {extra}")
    missing = sorted(set(COLUMNS) - set(df.columns))
    if missing:
        raise SchemaError(f"Missing columns: {missing}")
    if not df["patient_hash"].astype(str).str.fullmatch(HASH_PATTERN).all():
        raise SchemaError("patient_hash must be 16 lowercase hex characters")
    if not set(df["visit_type"]) <= VISIT_TYPES:
        raise SchemaError(f"visit_type must be one of {sorted(VISIT_TYPES)}")
    if not set(df["status"]) <= STATUSES:
        raise SchemaError(f"status must be one of {sorted(STATUSES)}")
    if df["appointment_id"].duplicated().any():
        raise SchemaError("appointment_id must be unique")
    if (df["status"].eq("cancelled") != df["cancelled_at"].notna()).any():
        raise SchemaError("cancelled_at must be set exactly when status is cancelled")
    return df[COLUMNS]


def load_csv(path) -> pd.DataFrame:
    header = pd.read_csv(path, nrows=0)
    extra = sorted(set(header.columns) - set(COLUMNS))
    if extra:  # reject before reading any rows
        raise SchemaError(f"Columns not on the zero-PHI allowlist: {extra}")
    df = pd.read_csv(path, dtype={"patient_hash": str})
    for col in set(DATE_COLUMNS) & set(df.columns):
        df[col] = pd.to_datetime(df[col])
    return validate(df)
