"""Read-only API over the results written by `python -m cilas.cli run`."""

import datetime as dt
import os

import duckdb
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from . import config

app = FastAPI(title="Cilas", description="Synthetic data only")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("CILAS_WEB_ORIGIN", "http://localhost:3000")],
    allow_methods=["GET"],
)


def _query(sql, params=()):
    if not config.DB_PATH.exists():
        raise HTTPException(503, "No results yet. Run: python -m cilas.cli run")
    with duckdb.connect(str(config.DB_PATH), read_only=True) as con:
        cursor = con.execute(sql, list(params))
        names = [column[0] for column in cursor.description]
        return [dict(zip(names, row)) for row in cursor.fetchall()]


@app.get("/api/summary")
def summary():
    s = _query("SELECT * FROM summary")[0]
    behind = _query(
        """SELECT coalesce(avg((peak_behind >= 45)::INT), 0) AS behind_45,
                  coalesce(avg((peak_behind >= 90)::INT), 0) AS behind_90,
                  (SELECT avg((peak_behind >= 45)::INT) FROM days) AS behind_45_all
           FROM days WHERE added > 0"""
    )[0]
    weekly = _query(
        """SELECT date_trunc('week', date)::DATE AS week_start,
                  sum(added_completed)::INT AS recovered_visits,
                  count(DISTINCT date)::INT AS clinic_days
           FROM days GROUP BY 1 ORDER BY 1"""
    )
    dates = _query("SELECT DISTINCT date::DATE AS date FROM days ORDER BY 1")
    calibration = _query("SELECT predicted, actual, n FROM calibration ORDER BY decile")
    return {
        "added_bookings": s["added"],
        "completed_visits": s["added_completed"],
        "clinician_days": s["clinician_days"],
        "double_booked_days": s["double_booked_days"],
        # The rates below cover double-booked clinician-days only.
        "overtime_rate": s["overtime_realized"],
        "overtime_predicted": s["overtime_predicted"],
        "behind_45_rate": behind["behind_45"],
        "behind_90_rate": behind["behind_90"],
        "behind_45_all_days": behind["behind_45_all"],  # every clinician-day
        "miss_rate": s["bad_rate"],
        "calls": s["calls"],
        "calls_missed": s["calls_missed"],
        "calls_share_of_misses": s["calls_share_of_misses"],
        "call_risk": config.CALL_RISK,
        "double_book_risk": config.MIN_SLOT_RISK,
        "brier_model": s["brier_model"],
        "brier_base_rate": s["brier_base_rate"],
        "max_overtime_risk": config.MAX_OVERTIME_RISK,
        "default_visit_value": config.VISIT_VALUE_USD,
        "dates": [row["date"] for row in dates],
        "weekly": weekly,
        "calibration": calibration,
    }


@app.get("/api/triage")
def triage(date: dt.date):
    days = _query(
        """SELECT clinician_id, location_id, overtime_before, overtime_after
           FROM days WHERE date = ? ORDER BY clinician_id""",
        [date],
    )
    if not days:
        raise HTTPException(404, f"No schedule for {date}")
    slots = _query(
        """SELECT clinician_id, appointment_id, strftime(start_at, '%H:%M') AS start_time,
                  visit_type, risk, double_book
           FROM slots WHERE date = ? ORDER BY clinician_id, start_at""",
        [date],
    )
    for day in days:
        day["slots"] = [
            {k: v for k, v in slot.items() if k != "clinician_id"}
            for slot in slots
            if slot["clinician_id"] == day["clinician_id"]
        ]
    return {"date": date, "clinicians": days}
