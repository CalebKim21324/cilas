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

/** Visits likely to happen: booked patients by their risk, plus added ones at the backtest's show rate. */
export const expected = (slots: Slot[], showRate: number) => {
  const before = slots.reduce((sum, slot) => sum + 1 - slot.risk, 0);
  return { before, after: before + slots.filter((slot) => slot.double_book).length * showRate };
};
