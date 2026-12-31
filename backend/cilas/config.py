"""Every V1 assumption lives here."""

from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
DB_PATH = DATA_DIR / "cilas.duckdb"

SEED = 42

# Synthetic clinic
N_LOCATIONS = 3
N_CLINICIANS = 12
START_DATE = "2025-01-01"
N_MONTHS = 12
DURATION_MIN = {"follow_up": 45, "initial_eval": 60}

# Time split, by month number from the start of the data
TRAIN_MONTHS = range(1, 9)
CALIBRATION_MONTHS = range(9, 11)
TEST_MONTHS = range(11, 13)

# Snapshot: the whole day is scored once, this long before clinic opening
SNAPSHOT_HOURS = 48
OPENING_HOUR = 8

# Calls: at or above this risk, the front desk phones the patient first
CALL_RISK = 0.30

# Overbooking
GRID_MIN = 15
OVERTIME_GRACE_MIN = 15
MAX_OVERTIME_RISK = 0.10  # strict: P(overtime) must be below this
MIN_SLOT_RISK = 0.40  # double-booking is the last resort; see `cli compare` for why not lower
MAX_ADDED_PER_DAY = 2  # and never in back-to-back slots
BEHIND_MIN = 90  # wait limit: chance of running this far behind at any point in the day
MAX_BEHIND_RISK = 0.05
ADDED_SHOW_PROB = 0.90

# ROI: a placeholder assumption, not a benchmark
VISIT_VALUE_USD = 100.0

# Working day, in minutes after midnight. Lunch does not absorb delay.
LUNCH_MIN = (12 * 60, 13 * 60)
SHIFT_END_MIN = 17 * 60
