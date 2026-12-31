"""python -m cilas.cli run | compare | report --date YYYY-MM-DD"""

import argparse

import duckdb
import pandas as pd

from . import backtest, config, features, model, schema, synth

SLOT_COLUMNS = [
    "appointment_id", "date", "start_at", "clinician_id", "location_id",
    "visit_type", "risk", "double_book",
]


def pipeline(appts, truth):
    feats = features.build(appts)
    _, test = model.split_and_fit(feats)
    slots, days = backtest.recommend(test)
    days = backtest.replay(slots, days, truth)
    return {
        "slots": slots[SLOT_COLUMNS],
        "days": days,
        "calibration": model.calibration_table(test),
        "summary": pd.DataFrame([backtest.summarize(feats, test, days)]),
    }


def run():
    config.DATA_DIR.mkdir(exist_ok=True)
    appts, truth = synth.generate()
    csv = config.DATA_DIR / "appointments.csv"
    appts.to_csv(csv, index=False)
    truth.to_csv(config.DATA_DIR / "truth_eval_only.csv", index=False)
    tables = pipeline(schema.load_csv(csv), truth)
    with duckdb.connect(str(config.DB_PATH)) as con:
        for name, frame in tables.items():
            con.register("frame", frame)
            con.execute(f"CREATE OR REPLACE TABLE {name} AS SELECT * FROM frame")
            con.unregister("frame")
    print(f"Wrote {len(appts):,} synthetic appointments and results to {config.DATA_DIR}\n")
    print_summary(tables["summary"].iloc[0], tables["calibration"])


def compare():
    appts, truth = synth.generate()
    feats = features.build(appts)
    _, test = model.split_and_fit(feats)
    return backtest.compare(test, truth)


def print_summary(s, calibration):
    print(f"SYNTHETIC DATA - held-out test period {s.first_day} to {s.last_day}")
    print(f"  Slots scored             {s.slots:,} ({s.bad_rate:.1%} no-show or late cancel)")
    print(f"  Brier score              {s.brier_model:.4f} (base rate alone: {s.brier_base_rate:.4f})")
    print(f"  Patients to call         {s.calls} ({s.calls_missed:.1%} would have missed)")
    print(f"  Double-booked days       {s.double_booked_days} of {s.clinician_days} clinician-days")
    print(f"  Added bookings           {s.added} ({s.added_completed} completed)")
    print(
        f"  Added gross revenue      ${s.added_completed * config.VISIT_VALUE_USD:,.0f}"
        f" (assumes ${config.VISIT_VALUE_USD:,.0f} per visit)"
    )
    print("  Overtime on double-booked days")
    print(f"    predicted              {s.overtime_predicted:.1%}")
    print(f"    under true odds        {s.overtime_true_odds:.1%}")
    print(f"    realized               {s.overtime_realized:.1%} (+/- {1.96 * s.overtime_realized_se:.1%})")
    print(f"  Ever {config.BEHIND_MIN}+ min behind on double-booked days")
    print(f"    predicted              {s.behind_predicted:.1%}")
    print(f"    realized               {s.behind_realized:.1%}")
    print("\nCalibration by predicted-risk decile")
    print(
        calibration.to_string(
            index=False, formatters={"predicted": "{:.1%}".format, "actual": "{:.1%}".format}
        )
    )


def report(date):
    if not config.DB_PATH.exists():
        raise SystemExit("No results yet. Run: python -m cilas.cli run")
    with duckdb.connect(str(config.DB_PATH), read_only=True) as con:
        summary = con.execute("SELECT * FROM summary").df().iloc[0]
        calibration = con.execute("SELECT * FROM calibration ORDER BY decile").df()
        days = con.execute(
            "SELECT * FROM days WHERE date = ? ORDER BY clinician_id", [date]
        ).df()
        slots = con.execute(
            "SELECT * FROM slots WHERE date = ? AND risk >= ? ORDER BY clinician_id, start_at",
            [date, config.CALL_RISK],
        ).df()
    if days.empty:
        raise SystemExit(
            f"No schedule for {date.date()}. Pick a weekday from {summary.first_day} to {summary.last_day}."
        )
    print_summary(summary, calibration)
    print(f"\nTriage for {date:%a %Y-%m-%d}")
    for day in days.itertuples():
        print(
            f"  {day.clinician_id} ({day.location_id})  {day.booked} booked, "
            f"overtime risk {day.overtime_before:.1%} -> {day.overtime_after:.1%}, "
            f"{config.BEHIND_MIN}+ min behind risk {day.behind_after:.1%}"
        )
        for slot in slots[slots["clinician_id"] == day.clinician_id].itertuples():
            step = "call, then double-book" if slot.double_book else "call"
            print(f"      {step} {slot.start_at:%H:%M}  no-show/late-cancel risk {slot.risk:.0%}")


def main():
    parser = argparse.ArgumentParser(prog="cilas")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("run", help="generate data, train, recommend and backtest")
    sub.add_parser("compare", help="test other minimum risks, and a forecast with no skill")
    rep = sub.add_parser("report", help="print the summary and one day's recommendations")
    rep.add_argument("--date", type=pd.Timestamp, required=True)
    args = parser.parse_args()
    if args.command == "run":
        run()
    elif args.command == "compare":
        print(compare().round(3).to_string(index=False))
    else:
        report(args.date)


if __name__ == "__main__":
    main()
