/** What to do about each appointment: call first, fill second, double-book last. */
import type { Triage } from "./api";
import { dayRisks, lengthOf, minuteOf } from "./day";
import saved from "./saved-results.json";

export const CALL_RISK = saved.summary.call_risk;
export const DOUBLE_BOOK_RISK = saved.summary.double_book_risk;
const OVERTIME_LIMIT = saved.summary.max_overtime_risk;
const FAR_BEHIND_LIMIT = 0.05;
const MOST_PER_DAY = 2;

export type Answer = "coming" | "cancelled" | "silent";
export type Answers = Record<string, Answer | undefined>;

/** Patients to call, riskiest first. */
export const callList = (clinicians: Triage["clinicians"]) =>
  clinicians
    .flatMap((clinician) =>
      clinician.slots.filter((slot) => slot.risk >= CALL_RISK).map((slot) => ({ clinician, slot })),
    )
    .sort((a, b) => b.slot.risk - a.slot.risk);

/**
 * A clinician's double-books once some calls are answered. A patient who confirmed is sure to come, and an opened slot
 * counts as refilled, so the limits are checked again and the riskiest day is assumed.
 */
export function doubleBooks({ slots }: Triage["clinicians"][number], answers: Answers) {
  const comes = slots.map((slot) => {
    const answer = answers[slot.appointment_id];
    return answer === "coming" || answer === "cancelled" ? 1 : 1 - slot.risk;
  });
  const added = slots.map(() => false);
  let overtime = 0;
  const waiting = slots
    .map((slot, i) => ({ slot, i }))
    .filter(
      ({ slot }) =>
        slot.visit_type === "follow_up" && slot.risk >= DOUBLE_BOOK_RISK && answers[slot.appointment_id] === "silent",
    )
    .sort((a, b) => Number(b.slot.double_book) - Number(a.slot.double_book) || b.slot.risk - a.slot.risk);
  const touches = (a: number, b: number) =>
    minuteOf(slots[a].start_time) + lengthOf(slots[a]) === minuteOf(slots[b].start_time);
  for (const { i } of waiting) {
    if (added.filter(Boolean).length === MOST_PER_DAY || added.some((on, j) => on && (touches(i, j) || touches(j, i))))
      continue;
    added[i] = true;
    const risk = dayRisks(slots, comes, added);
    if (risk.overtime < OVERTIME_LIMIT && risk.farBehind <= FAR_BEHIND_LIMIT) overtime = risk.overtime;
    else added[i] = false;
  }
  return { ids: slots.filter((_, i) => added[i]).map((slot) => slot.appointment_id), overtime };
}
