import numpy as np
import pytest

from cilas import config, overbook

# A full day with no gaps: 4 follow-ups and an eval each side of lunch.
DUR = np.array([45, 45, 45, 45, 60] * 2)
STARTS = np.array([480, 525, 570, 615, 660, 780, 825, 870, 915, 960])
END = 1020


def overtime(*args):
    return overbook.day_risks(*args)[0]


def plan(*slots, n=10):
    added = np.zeros(n, dtype=bool)
    added[list(slots)] = True
    return added


def test_no_double_books_means_no_overtime():
    assert overtime(STARTS, DUR, np.full(10, 0.8), plan())[0] == 0


def test_last_slot_double_book_by_hand():
    p = np.full(10, 0.8)
    assert overtime(STARTS, DUR, p, plan(9), 0.9)[0] == pytest.approx(0.8 * 0.9)


def test_only_later_no_shows_absorb():
    p = np.ones(10)
    p[0] = 0.0  # certain 8:00 no-show
    assert overtime(STARTS, DUR, p, plan(8), 1.0)[0] == pytest.approx(1)
    p = np.ones(10)
    p[9] = 0.0  # certain no-show in the last slot
    assert overtime(STARTS, DUR, p, plan(8), 1.0)[0] == pytest.approx(0)


def test_lunch_does_not_absorb_but_open_slot_does():
    p = np.ones(10)
    assert overtime(STARTS, DUR, p, plan(3), 1.0)[0] == pytest.approx(1)
    keep = np.arange(10) != 6
    risk = overtime(STARTS[keep], DUR[keep], p[keep], plan(3, n=9), 1.0)
    assert risk[0] == pytest.approx(0)


@pytest.mark.parametrize("slots", [(1,), (0, 5), (2, 3, 8)])
def test_matches_monte_carlo(slots):
    rng = np.random.default_rng(0)
    p = rng.uniform(0.5, 0.95, 10)
    added = plan(*slots)
    n = 20_000
    showed = rng.random((n, 10)) < p
    extra = added & (rng.random((n, 10)) < 0.9)
    ends, peaks = np.array(
        [overbook.realized_behind(STARTS, DUR, s, e) for s, e in zip(showed, extra)]
    ).T
    over, behind = overbook.day_risks(STARTS, DUR, p, added, 0.9)
    tolerance = 4 * np.sqrt(0.25 / n)
    assert np.mean(ends > config.OVERTIME_GRACE_MIN) == pytest.approx(over[0], abs=tolerance)
    assert np.mean(peaks >= config.BEHIND_MIN) == pytest.approx(behind[0], abs=tolerance)


def test_behind_risk_by_hand(monkeypatch):
    # One double-book is 45 min behind exactly when both patients show, and never 90.
    p = np.full(10, 0.8)
    both = 0.8 * 0.9
    assert overbook.day_risks(STARTS, DUR, p, plan(0), 0.9)[1][0] == pytest.approx(0)
    # Two of them reach 90 only if both pairs show and nobody misses the slot between.
    behind = overbook.day_risks(STARTS, DUR, p, plan(0, 2), 0.9)[1]
    assert behind[0] == pytest.approx(both * 0.8 * both)
    monkeypatch.setattr(config, "BEHIND_MIN", 45)
    assert overbook.day_risks(STARTS, DUR, p, plan(0), 0.9)[1][0] == pytest.approx(both)


@pytest.mark.parametrize("behind_min, behind_cap", [(90, 0.05), (45, 0.25), (90, 1.0)])
def test_choose_matches_brute_force(monkeypatch, behind_min, behind_cap):
    monkeypatch.setattr(config, "BEHIND_MIN", behind_min)
    monkeypatch.setattr(config, "MAX_BEHIND_RISK", behind_cap)
    rng = np.random.default_rng(1)
    follow_up = DUR == 45
    sizes = set()
    for _ in range(30):
        risks = rng.uniform(0.05, 0.95, 10)
        added, over, behind = overbook.choose(STARTS, DUR, risks, follow_up)
        allowed = [0]
        for i in range(10):
            for j in range(i, 10):
                picked = [i] if i == j else [i, j]
                if not all(follow_up[k] and risks[k] >= config.MIN_SLOT_RISK for k in picked):
                    continue
                if j == i + 1 and i != 4:  # slots 4 and 5 have lunch between them
                    continue
                o, b = overbook.day_risks(STARTS, DUR, 1 - risks, plan(*picked))
                if o[0] < config.MAX_OVERTIME_RISK and b[0] <= behind_cap:
                    allowed.append(len(picked))
        assert added.sum() == max(allowed)
        assert over < config.MAX_OVERTIME_RISK and behind <= behind_cap
        assert (follow_up & (risks >= config.MIN_SLOT_RISK))[added].all()
        chosen = np.flatnonzero(added)
        assert not any(STARTS[a] + DUR[a] == STARTS[b] for a, b in zip(chosen, chosen[1:]))
        sizes.add(int(added.sum()))
    assert max(sizes) > 0
