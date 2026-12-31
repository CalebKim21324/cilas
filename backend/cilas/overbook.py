"""Overtime probability for a clinician-day, and the choice of slots to double-book.

The day is walked in order while tracking the exact distribution of minutes
running behind: behind = max(0, behind + minutes_worked - slot_minutes).
A no-show can therefore only absorb a double-book at the same time or earlier.
"""

from itertools import combinations

import numpy as np

from . import config

GRID = config.GRID_MIN


def _idle_minutes(start, end):
    """Open working minutes in [start, end). Lunch does not count."""
    lunch_start, lunch_end = config.LUNCH_MIN
    lunch = max(0, min(end, lunch_end) - max(start, lunch_start))
    return max(0, end - start - lunch)


def _absorb(dist, minutes):
    k = min(minutes // GRID, dist.shape[1] - 1)
    if k <= 0:
        return dist
    out = np.zeros_like(dist)
    out[:, 0] = dist[:, : k + 1].sum(axis=1)
    out[:, 1 : dist.shape[1] - k] = dist[:, k + 1 :]
    return out


def _delay(dist, minutes):
    k = minutes // GRID
    out = np.zeros_like(dist)
    out[:, k:] = dist[:, : dist.shape[1] - k]
    return out


def _visit(dist, dur, p, q):
    none, both = (1 - p) * (1 - q), p * q
    out = none * _absorb(dist, dur) + (1 - none - both) * dist
    return out + both * _delay(dist, dur) if both.any() else out


def day_risks(starts, durations, show_probs, added, added_show=config.ADDED_SHOW_PROB):
    """Per plan: (P(overtime beyond the grace period), P(ever BEHIND_MIN or more behind)).

    starts: minutes after midnight, ascending. added: bool array (plans, slots).
    """
    added = np.atleast_2d(np.asarray(added, dtype=bool))
    if any(int(m) % GRID for m in (*starts, *durations)):
        raise ValueError(f"Slot times must fall on the {GRID}-minute grid")
    most_delay = int((added * np.asarray(durations)).sum(axis=1).max(initial=0))
    dist = np.zeros((len(added), most_delay // GRID + 1))
    dist[:, 0] = 1.0
    on_time = dist.copy()  # probability that has never reached BEHIND_MIN
    limit = -(-config.BEHIND_MIN // GRID)
    clock = config.OPENING_HOUR * 60
    for i, (start, dur, p) in enumerate(zip(starts, durations, show_probs)):
        start, dur = int(start), int(dur)
        idle = _idle_minutes(clock, start)
        q = np.where(added[:, i], added_show, 0.0)[:, None]
        dist = _visit(_absorb(dist, idle), dur, p, q)
        on_time = _visit(_absorb(on_time, idle), dur, p, q)
        on_time[:, limit:] = 0
        clock = start + dur
    dist = _absorb(dist, _idle_minutes(clock, config.SHIFT_END_MIN))
    overtime = dist[:, config.OVERTIME_GRACE_MIN // GRID + 1 :].sum(axis=1)
    return overtime, np.clip(1 - on_time.sum(axis=1), 0, 1)


def realized_behind(starts, durations, showed, added_visits):
    """(minutes past shift end, most minutes behind at any point) for actual outcomes."""
    behind, peak, clock = 0, 0, config.OPENING_HOUR * 60
    for start, dur, show, extra in zip(starts, durations, showed, added_visits):
        behind = max(0, behind - _idle_minutes(clock, int(start)))
        behind = max(0, behind + int(dur) * (int(show) + int(extra)) - int(dur))
        peak = max(peak, behind)
        clock = int(start) + int(dur)
    return max(0, behind - _idle_minutes(clock, config.SHIFT_END_MIN)), peak


def _back_to_back(combo, starts, durations):
    return any(starts[a] + durations[a] == starts[b] for a, b in zip(combo, combo[1:]))


def choose(starts, durations, risks, is_follow_up, min_risk=None):
    """Largest allowed set of double-books; ties go to the lowest overtime risk.

    Returns (bool array per slot, overtime risk, behind risk).
    """
    risks = np.asarray(risks, dtype=float)
    min_risk = config.MIN_SLOT_RISK if min_risk is None else min_risk
    eligible = np.flatnonzero(np.asarray(is_follow_up) & (risks >= min_risk))
    plans = [
        combo
        for size in range(min(config.MAX_ADDED_PER_DAY, len(eligible)) + 1)
        for combo in combinations(eligible, size)
        if not _back_to_back(combo, starts, durations)
    ]
    added = np.zeros((len(plans), len(risks)), dtype=bool)
    for row, combo in enumerate(plans):
        added[row, list(combo)] = True
    overtime, behind = day_risks(starts, durations, 1 - risks, added)
    within = (overtime < config.MAX_OVERTIME_RISK) & (behind <= config.MAX_BEHIND_RISK)
    allowed = np.flatnonzero(within | (added.sum(axis=1) == 0))
    best = min(allowed, key=lambda r: (-added[r].sum(), overtime[r], r))
    return added[best], float(overtime[best]), float(behind[best])
