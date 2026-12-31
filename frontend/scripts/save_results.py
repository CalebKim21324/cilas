"""Save the backtest as files, so the website runs without the API: the landing page's numbers and
pictures, and the demo's summary and daily schedules.

Run after `python -m cilas.cli run`, from frontend/:
    ..\\.venv\\Scripts\\python scripts\\save_results.py
"""

import json
from collections import defaultdict
from pathlib import Path

import pandas as pd
from fastapi.encoders import jsonable_encoder

from cilas import api, cli, config

ROOT = Path(__file__).resolve().parents[1]
PREVIEW_DATE = "2025-11-21"
PREVIEW_LOCATION = "L3"
SUMMARY_KEYS = (
    "completed_visits", "overtime_rate", "overtime_predicted", "behind_45_rate", "behind_90_rate",
    "behind_45_all_days", "miss_rate", "calls", "calls_missed", "calls_share_of_misses",
    "call_risk", "double_book_risk",
    "max_overtime_risk", "default_visit_value", "weekly",
    "brier_model", "brier_base_rate",
)

# Hero field: three bands of three weeks, one row per clinician, one tile per booked slot.
WEEKS_PER_BAND = 3
QUARTER, TILE_GAP, DAY_GAP, WEEK_GAP = 8, 3, 14, 26
ROW, ROW_GAP, BAND_GAP = 26, 6, 22


def write(path, text):
    path.write_text(text, encoding="utf-8", newline="\n")


def svg(width, height, paths):
    body = "".join(f'<path fill="{fill}" d="{"".join(d)}"/>' for fill, d in paths.items())
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'preserveAspectRatio="none">{body}</svg>\n'
    )


summary = jsonable_encoder(api.summary())
days = {date: jsonable_encoder(api.triage(date)) for date in summary["dates"]}
week_width = 5 * 36 * QUARTER + 4 * DAY_GAP + WEEK_GAP
first = pd.Timestamp(summary["dates"][0])
first -= pd.Timedelta(days=first.weekday())
booked, added = defaultdict(list), defaultdict(list)
n_rows = max(len(day["clinicians"]) for day in days.values())
n_slots = n_added = bands = 0
for date, day in days.items():
    offset = (pd.Timestamp(date) - first).days
    band, week = divmod(offset // 7, WEEKS_PER_BAND)
    bands = max(bands, band + 1)
    x0 = week * week_width + (offset % 7) * (36 * QUARTER + DAY_GAP)
    for row, clinician in enumerate(day["clinicians"]):
        y = band * (n_rows * (ROW + ROW_GAP) + BAND_GAP) + row * (ROW + ROW_GAP)
        for slot in clinician["slots"]:
            hour, minute = map(int, slot["start_time"].split(":"))
            x = x0 + ((hour - config.OPENING_HOUR) * 4 + minute // 15) * QUARTER
            w = config.DURATION_MIN[slot["visit_type"]] // 15 * QUARTER - TILE_GAP
            tile = f"M{x} {y}h{w}v{ROW}h-{w}z"
            # The likelier a slot is to open up, the brighter the tile.
            level = min(9, int(slot["risk"] * 10))
            booked[f"rgba(255,255,255,{0.1 + 0.085 * level:.3f})"].append(tile)
            n_slots += 1
            if slot["double_book"]:
                added["#6aabf1"].append(tile)
                n_added += 1
width = WEEKS_PER_BAND * week_width - WEEK_GAP
height = bands * (n_rows * (ROW + ROW_GAP) + BAND_GAP) - BAND_GAP - ROW_GAP
write(ROOT / "public" / "field-booked.svg", svg(width, height, booked))
write(ROOT / "public" / "field-added.svg", svg(width, height, added))

backtest = ROOT / "public" / "backtest"
backtest.mkdir(exist_ok=True)
for name, content in {"summary": summary, **days}.items():
    write(backtest / f"{name}.json", json.dumps(content, separators=(",", ":")) + "\n")

clinicians = [c for c in days[PREVIEW_DATE]["clinicians"] if c["location_id"] == PREVIEW_LOCATION]
ids = {slot["appointment_id"] for c in clinicians for slot in c["slots"]}
appts = pd.read_csv(config.DATA_DIR / "appointments.csv", usecols=["appointment_id", "patient_hash"])
appts = appts[appts["appointment_id"].isin(ids)]
saved = {
    "summary": {key: summary[key] for key in SUMMARY_KEYS},
    "clinicians": clinicians,
    "day": [[s["risk"], s["double_book"]] for c in days[PREVIEW_DATE]["clinicians"] for s in c["slots"]],

    "compare": cli.compare().to_dict("records"),
    "hashes": dict(zip(appts["appointment_id"], appts["patient_hash"])),
    "field": {"slots": n_slots, "added": n_added, "clinicians": n_rows, "days": len(days)},
}
write(ROOT / "app" / "lib" / "saved-results.json", json.dumps(saved, indent=2) + "\n")
print(saved["field"], len(saved["day"]), saved["summary"])
