import pandas as pd
import pytest

from cilas import backtest, cli, config, features, model, synth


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


def test_comparison_uses_the_published_results(data, tables):
    appts, truth = data
    feats = features.build(appts)
    _, test = model.split_and_fit(feats)
    plans = backtest.compare(test, truth)
    lowest, *_, no_skill = plans.itertuples(index=False)
    forecast = plans[(plans["plan"] == "forecast") & (plans["min_risk"] == config.MIN_SLOT_RISK)].iloc[0]
    published = tables["summary"].iloc[0]
    assert forecast.seen == published.added_completed
    assert forecast.overtime == pytest.approx(published.overtime_realized)
    assert forecast.opened > no_skill.opened
    assert forecast.behind_45_all_days < lowest.behind_45_all_days
