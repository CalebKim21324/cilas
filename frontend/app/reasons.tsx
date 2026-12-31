"use client";

import { useState } from "react";
import { clock, type Slot } from "./lib/api";
import saved from "./lib/saved-results.json";

const hashes: Record<string, string> = saved.hashes;

const REASONS = [
  {
    title: "Overtime has a limit",
    body: "Predicted overtime risk stays under 10%. At most two extra patients a day, never back to back.",
  },
  {
    title: "Reminders can't plan ahead",
    body: "Reminders can't tell you which slots will open up. Cilas scores each one 48 hours out.",
  },
  {
    title: "No EHR integration needed",
    body: "A schedule export is enough. No names, dates of birth or phone numbers.",
  },
];

/** Three answers to "why trust it?". Opening one changes the picture beside it. */
export function Reasons({ slots }: { slots: Slot[] }) {
  const [open, setOpen] = useState(0);
  const layer = (i: number) =>
    `absolute inset-0 h-full w-full transition-[opacity,scale] duration-[900ms] ease-out ${open === i ? "" : "scale-[1.06] opacity-0"}`;
  return (
    <div className="grid items-start gap-x-20 gap-y-10 lg:grid-cols-2">
      <div className="border-b border-line">
        {REASONS.map((reason, i) => (
          <div key={reason.title} className="border-t border-line">
            <h3>
              <button
                type="button"
                aria-expanded={open === i}
                aria-controls={`reason-${i}`}
                onClick={() => setOpen(i)}
                className={`flex w-full items-center justify-between gap-6 py-5 text-left text-lg font-[450] tracking-[-0.03em] transition-colors duration-300 sm:text-xl ${open === i ? "" : "text-muted hover:text-ink"}`}
              >
                {reason.title}
                <svg
                  viewBox="0 0 14 14"
                  className="h-3.5 w-3.5 shrink-0"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden
                >
                  <path d="M0 7h14" />
                  <path
                    d="M7 0v14"
                    className={`origin-center transition-transform duration-500 ${open === i ? "scale-y-0" : ""}`}
                  />
                </svg>
              </button>
            </h3>
            <div
              id={`reason-${i}`}
              inert={open !== i}
              className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
            >
              <div className="overflow-hidden">
                <p className="max-w-lg pb-7 leading-relaxed text-pretty text-muted">{reason.body}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="relative aspect-[4/3] lift overflow-hidden rounded-2xl bg-surface lg:aspect-[5/6] lg:max-h-[36rem] lg:w-full">
        <img
          src="/media/balance.jpg"
          alt="A therapist steadies a patient during a balance exercise"
          className={`${layer(0)} object-cover object-[42%_0%]`}
          aria-hidden={open !== 0}
        />
        <img
          src="/media/table.jpg"
          alt="A therapist treats a patient on a treatment table"
          className={`${layer(1)} object-cover object-[55%_50%]`}
          aria-hidden={open !== 1}
        />
        <div className={`${layer(2)} flex flex-col justify-center p-6 sm:p-10`} aria-hidden={open !== 2}>
          <p className="font-medium">A few rows from the export</p>
          <table className="mt-4 w-full text-left text-sm tabular-nums">
            <thead className="text-muted">
              <tr>
                <th className="py-2 font-normal">Time</th>
                <th className="py-2 font-normal">Patient ID</th>
                <th className="py-2 text-right font-normal">Visit</th>
              </tr>
            </thead>
            <tbody>
              {slots.slice(0, 6).map((slot) => (
                <tr key={slot.appointment_id} className="border-t border-line">
                  <td className="py-2.5">{clock(slot.start_time)}</td>
                  <td className="py-2.5">{hashes[slot.appointment_id]?.slice(0, 8)}</td>
                  <td className="py-2.5 text-right">
                    {slot.visit_type === "follow_up" ? "Follow-up" : "Initial eval"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
