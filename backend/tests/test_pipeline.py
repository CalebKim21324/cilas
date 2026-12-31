import pandas as pd
import pytest

from cilas import cli, config, synth


@pytest.fixture(scope="module")
def data():
    return synth.generate()


@pytest.fixture(scope="module")
def tables(data):
    return cli.pipeline(*data)


def test_recommendations_are_deterministic(data, tables):
    again = cli.pipeline(*data)
    for name in tables:
        pd.testing.assert_frame_equal(tables[name], again[name])


def test_every_recommendation_is_within_limits(tables):
    slots, days = tables["slots"], tables["days"]
    chosen = slots[slots["double_book"]]
    assert (days["overtime_after"] < config.MAX_OVERTIME_RISK).all()
    assert (days["behind_after"] <= config.MAX_BEHIND_RISK).all()
    assert days["added"].max() <= config.MAX_ADDED_PER_DAY
    assert chosen["visit_type"].eq("follow_up").all()
    assert (chosen["risk"] >= config.MIN_SLOT_RISK).all()


def test_model_beats_base_rate(tables):
    s = tables["summary"].iloc[0]
    assert s.brier_model < s.brier_base_rate
