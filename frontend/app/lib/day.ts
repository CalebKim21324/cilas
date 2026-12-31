/** How a day plays out. The same rule as realized_behind() in backend/cilas/overbook.py. */
import type { Slot } from "./api";

export const OPEN = 8 * 60;
const LUNCH = [12 * 60, 13 * 60];
export const SHIFT_END = 17 * 60;

export const minuteOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const lengthOf = (slot: Pick<Slot, "visit_type">) => (slot.visit_type === "initial_eval" ? 60 : 45);

/** Open working minutes between two times. Lunch doesn't count, so it never absorbs a delay. */
const idle = (from: number, to: number) =>
  Math.max(0, to - from - Math.max(0, Math.min(to, LUNCH[1]) - Math.max(from, LUNCH[0])));

/** Minutes behind through the day, given which booked and which added patients came. */
export function play(slots: Pick<Slot, "start_time" | "visit_type">[], came: boolean[], extraCame: boolean[]) {
  let behind = 0;
  let clock = OPEN;
  const line: { minute: number; behind: number }[] = [{ minute: OPEN, behind: 0 }];
  slots.forEach((slot, i) => {
    const start = minuteOf(slot.start_time);
    const length = lengthOf(slot);
    behind = Math.max(0, behind - idle(clock, start));
    line.push({ minute: start, behind });
    behind = Math.max(0, behind + length * (Number(came[i]) + Number(extraCame[i])) - length);
    clock = start + length;
    line.push({ minute: clock, behind });
  });
  const over = Math.max(0, behind - idle(clock, SHIFT_END));
  line.push({ minute: Math.max(clock, SHIFT_END), behind: over });
  return { line, over, peak: Math.max(...line.map((point) => point.behind)) };
}

const GRID = 15;
const GRACE = 15;
const FAR_BEHIND = 90;

/**
 * Chance of overtime, and of ever running 90+ minutes behind. The same maths as day_risks() in overbook.py:
 * walk the day, tracking how likely each number of minutes behind is.
 */
export function dayRisks(
  slots: Pick<Slot, "start_time" | "visit_type">[],
  comes: number[],
  added: boolean[],
  addedComes = 0.9,
) {
  const size = slots.reduce((sum, slot, i) => sum + (added[i] ? lengthOf(slot) / GRID : 0), 0) + 1;
  const absorb = (dist: number[], minutes: number) => {
    const k = Math.min(Math.floor(minutes / GRID), size - 1);
    const out = dist.map((_, i) => dist[i + k] ?? 0);
    for (let i = 0; i < k; i++) out[0] += dist[i];
    return out;
  };
  const visit = (dist: number[], length: number, p: number, q: number) => {
    const none = (1 - p) * (1 - q);
    const both = p * q;
    const caughtUp = absorb(dist, length);
    return dist.map((d, i) => none * caughtUp[i] + (1 - none - both) * d + both * (dist[i - length / GRID] ?? 0));
  };
  let dist: number[] = Array.from({ length: size }, (_, i) => (i ? 0 : 1));
  let fine = dist;
  let clock = OPEN;
  slots.forEach((slot, i) => {
    const start = minuteOf(slot.start_time);
    const length = lengthOf(slot);
    const gap = idle(clock, start);
    const q = added[i] ? addedComes : 0;
    dist = visit(absorb(dist, gap), length, comes[i], q);
    fine = visit(absorb(fine, gap), length, comes[i], q).map((d, j) => (j * GRID >= FAR_BEHIND ? 0 : d));
    clock = start + length;
  });
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  return {
    overtime: sum(absorb(dist, idle(clock, SHIFT_END)).slice(GRACE / GRID + 1)),
    farBehind: Math.max(0, 1 - sum(fine)),
  };
}
