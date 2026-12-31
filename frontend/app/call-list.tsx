"use client";

import { useState } from "react";
import { clock, pct, type Triage } from "./lib/api";
import { type Answer, type Answers, callList, DOUBLE_BOOK_RISK, doubleBooks } from "./lib/plan";

const CHOICES: { answer: Answer; label: string }[] = [
  { answer: "coming", label: "Coming" },
  { answer: "cancelled", label: "Can't come" },
  { answer: "silent", label: "No answer" },
];

/** The front desk's list for one day. Log each call and the next step appears. */
export function CallList({ clinicians, rows = 6 }: { clinicians: Triage["clinicians"]; rows?: number }) {
  const [answers, setAnswers] = useState<Answers>({});
  const [all, setAll] = useState(false);
  const list = callList(clinicians);
  const shown = all ? list : list.slice(0, rows);
  const booked = new Map(clinicians.map((c) => [c.clinician_id, doubleBooks(c, answers)]));

  const step = ({ clinician, slot }: (typeof list)[number]) => {
    const answer = answers[slot.appointment_id];
    const plan = booked.get(clinician.clinician_id)!;
    if (!answer) return { title: "Call", note: "Two days ahead" };
    if (answer === "coming") return { title: "Leave as is", note: "Confirmed" };
    if (answer === "cancelled") return { title: "Offer to the waitlist", note: "No overlap, no delay", tone: "fill" };
    if (plan.ids.includes(slot.appointment_id))
      return {
        title: "Double-book",
        note: `If ${clinician.clinician_id} agrees. Overtime risk ${pct(plan.overtime)}`,
        tone: "add",
      };
    return {
      title: "Leave as is",
      note:
        slot.visit_type === "initial_eval"
          ? "Evaluations are never double-booked"
          : slot.risk < DOUBLE_BOOK_RISK
            ? `Under ${pct(DOUBLE_BOOK_RISK, 0)} risk, not worth a double-book`
            : "A double-book would break a limit",
    };
  };

  const given = (answer: Answer) => list.filter(({ slot }) => answers[slot.appointment_id] === answer).length;
  const left = list.filter(({ slot }) => !answers[slot.appointment_id]).length;
  const adds = [...booked.values()].reduce((sum, plan) => sum + plan.ids.length, 0);
  const tally = [
    { label: "Left to call", value: left },
    { label: "Confirmed", value: given("coming") },
    { label: "For the waitlist", value: given("cancelled") },
    { label: "To double-book", value: adds },
  ];

  return (
    <div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4" aria-live="polite">
        {tally.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse border-l border-line pl-4">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-2xl font-[450] tracking-[-0.045em] tabular-nums sm:text-3xl">{value}</dd>
          </div>
        ))}
      </dl>
      {list.length === 0 && <p className="mt-6 border-t border-line pt-5 text-muted">Nobody to call today.</p>}
      <ul className="mt-6 text-sm tabular-nums">
        {shown.map((row) => {
          const { slot, clinician } = row;
          const id = slot.appointment_id;
          const { title, note, tone } = step(row);
          return (
            <li
              key={id}
              className="grid grid-cols-[3rem_1fr] items-center gap-x-4 gap-y-3 border-t border-line py-3 md:grid-cols-[3rem_8.5rem_1fr_auto]"
            >
              <span
                className="rounded-md bg-ink/8 py-1.5 text-center font-medium"
                aria-label={`${pct(slot.risk, 0)} risk`}
              >
                {pct(slot.risk, 0)}
              </span>
              <span>
                <span className="font-medium">{clock(slot.start_time)}</span>
                <span className="ml-2 text-muted">{clinician.clinician_id}</span>
              </span>
              <span className="flex items-center gap-3 max-md:col-span-2" aria-live="polite">
                <span
                  className={`h-8 w-1 shrink-0 rounded-full transition-colors duration-300 ${tone === "add" ? "bg-accent" : tone === "fill" ? "bg-ink" : "bg-line"}`}
                  aria-hidden
                />
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="block text-[0.8125rem] text-muted">{note}</span>
                </span>
              </span>
              <span
                role="group"
                aria-label={`Answer for ${clock(slot.start_time)}, ${clinician.clinician_id}`}
                className="grid grid-cols-3 gap-1.5 max-md:col-span-2"
              >
                {CHOICES.map(({ answer, label }) => {
                  const on = answers[id] === answer;
                  return (
                    <button
                      key={answer}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setAnswers({ ...answers, [id]: on ? undefined : answer })}
                      className={`h-9 rounded-lg border px-3 font-medium whitespace-nowrap transition-colors duration-200 ${on ? "border-ink bg-ink text-page" : "border-line text-muted hover:border-axis hover:text-ink"}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </span>
            </li>
          );
        })}
      </ul>
      {list.length > rows && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          aria-expanded={all}
          className="w-full border-t border-line pt-4 text-sm font-medium text-muted transition-colors hover:text-ink"
        >
          {all ? "Show fewer" : `Show all ${list.length}`}
        </button>
      )}
    </div>
  );
}
