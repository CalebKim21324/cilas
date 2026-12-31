import pandas as pd
import pytest

from cilas import features, schema, synth


@pytest.fixture(scope="module")
def appts():
    return synth.generate(n_months=2)[0]


def test_same_seed_gives_identical_csv(appts):
    assert synth.generate(n_months=2)[0].to_csv() == appts.to_csv()
    assert synth.generate(seed=7, n_months=2)[0].to_csv() != appts.to_csv()


def test_phi_column_rejected_without_leaking_values(appts, tmp_path):
    path = tmp_path / "bad.csv"
    appts.head().assign(patient_name="Jane Example").to_csv(path, index=False)
    with pytest.raises(schema.SchemaError, match="patient_name") as err:
        schema.load_csv(path)
    assert "Jane" not in str(err.value)


def test_csv_round_trip(appts, tmp_path):
    path = tmp_path / "ok.csv"
    appts.to_csv(path, index=False)
    pd.testing.assert_frame_equal(schema.load_csv(path), appts, check_dtype=False)


def test_no_overlapping_slots(appts):
    ordered = appts.sort_values(["clinician_id", "start_at"])
    end = ordered["start_at"] + pd.to_timedelta(ordered["duration_min"], unit="min")
    previous_end = end.groupby(ordered["clinician_id"]).shift()
    assert not (ordered["start_at"] < previous_end).any()


def test_outcomes_after_snapshot_do_not_change_features(appts):
    before = features.build(appts)
    cutoff = before["snapshot"].iloc[len(before) // 2]
    ended = appts["start_at"] + pd.to_timedelta(appts["duration_min"], unit="min")
    known = appts["cancelled_at"].fillna(ended) <= cutoff
    changed = appts.copy()
    flip = ~known & changed["status"].isin(["completed", "no_show"])
    changed.loc[flip, "status"] = changed.loc[flip, "status"].map(
        {"completed": "no_show", "no_show": "completed"}
    )
    after = features.build(changed)
    rows = before["snapshot"] <= cutoff
    assert rows.sum() > 100 and flip.sum() > 100
    pd.testing.assert_frame_equal(
        before.loc[rows, features.FEATURES], after.loc[rows, features.FEATURES]
    )
    # Guard against a vacuous test: later snapshots must see the change.
    assert not before["prior_bad"].equals(after["prior_bad"])
