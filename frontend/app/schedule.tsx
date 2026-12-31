"use client";

import { type ReactNode, useState } from "react";
import { clock, pct, type Slot, type Triage } from "./lib/api";
import { riskTint } from "./ui";

const OPEN = 8 * 60;
const CLOSE = 17 * 60;
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16];
export const SWEEP_MS = 1600;

const share = (minute: number) => (minute - OPEN) / (CLOSE - OPEN);
const width = (minutes: number) => `${(minutes / (CLOSE - OPEN)) * 100}%`;
const minuteOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** Clinicians' days to scale. When `on` turns true, a light sweeps across and the second patients drop in. */
export function Schedule({
  clinicians,
  on = true,
  hint,
  label,
}: {
  clinicians: Triage["clinicians"];
  on?: boolean;
  hint: ReactNode;
  label: string;
}) {
  const [picked, setPicked] = useState<{ clinician: string; slot: Slot } | null>(null);
  const shown = picked && clinicians.some((c) => c.slots.includes(picked.slot)) ? picked : null;
  return (
    <>
      <div className="overflow-x-auto [scrollbar-width:thin]" tabIndex={0} role="region" aria-label={label}>
        <div className="relative min-w-[720px] px-0.5 pb-1 text-[0.8125rem] tabular-nums">
          <div className="pointer-events-none absolute inset-y-0 right-28 left-12 z-[1]" aria-hidden>
            <span key={String(on)} className={on ? "sweep" : "hidden"} />
          </div>
          <div className="relative mr-28 ml-12 h-7 text-muted" aria-hidden>
            {HOURS.map((hour) => (
              <span key={hour} className="absolute" style={{ left: `${share(hour * 60) * 100}%` }}>
                {hour > 12 ? hour - 12 : hour}
                {hour === 8 && " am"}
                {hour === 12 && " pm"}
              </span>
            ))}
          </div>
          {clinicians.map((c) => (
            <div key={c.clinician_id} className="flex items-start border-t border-line py-3.5">
              <div className="w-12 pt-2.5 font-medium">{c.clinician_id}</div>
              <ul className="relative h-[68px] flex-1">
                {c.slots.map((slot) => {
                  const start = share(minuteOf(slot.start_time));
                  const place = {
                    left: `${start * 100}%`,
                    width: `calc(${width(slot.visit_type === "initial_eval" ? 60 : 45)} - 3px)`,
                  };
                  const pick = () => setPicked({ clinician: c.clinician_id, slot });
                  return (
                    <li key={slot.appointment_id}>
                      <button
                        type="button"
                        onClick={pick}
                        onMouseEnter={pick}
                        onFocus={pick}
                        className={`absolute top-0 flex h-10 items-center justify-center rounded-[4px] outline-2 outline-offset-0 transition-[outline-color] duration-200 ${shown?.slot === slot ? "outline-ink" : "outline-transparent"}`}
                        style={{ ...place, ...riskTint(slot.risk) }}
                      >
                        <span className="sr-only">
                          {c.clinician_id}, {clock(slot.start_time)}, chance of falling through{" "}
                        </span>
                        {pct(slot.risk, 0)}
                      </button>
                      {slot.double_book && (
                        <span
                          className={`absolute top-[43px] flex h-6 items-center justify-center rounded-[4px] bg-accent font-medium text-page transition duration-500 ease-[cubic-bezier(0.3,1.5,0.5,1)] ${on ? "" : "-translate-y-3 scale-90 opacity-0"}`}
                          style={{ ...place, transitionDelay: on ? `${start * SWEEP_MS}ms` : "0ms" }}
                          aria-hidden={!on}
                        >
                          <span className="sr-only">Second patient</span>
                          <span aria-hidden>+1</span>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              <div className="w-28 pt-1 text-right">
                <span className="font-medium">{pct(on ? c.overtime_after : c.overtime_before)}</span>
                <span className="block text-muted">overtime risk</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 min-h-6 text-sm" aria-live="polite">
        {shown ? (
          <>
            <span className="font-medium">
              {shown.clinician} at {clock(shown.slot.start_time)}:
            </span>{" "}
            {pct(shown.slot.risk, 0)} likely to fall through.{" "}
            {shown.slot.double_book ? "Add a second patient." : "Leave as is."}
          </>
        ) : (
          <span className="text-muted">{hint}</span>
        )}
      </p>
    </>
  );
}

/** Two-way switch with a sliding thumb. */
export function Switch({
  options,
  second,
  onChange,
}: {
  options: [string, string];
  second: boolean;
  onChange: (second: boolean) => void;
}) {
  return (
    <div className="relative inline-grid grid-cols-2 rounded-[10px] bg-ink/8 p-1 text-sm">
      <span
        className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-[7px] bg-ink transition-transform duration-500 ease-out ${second ? "translate-x-full" : ""}`}
        aria-hidden
      />
      {options.map((label, i) => {
        const active = second === (i === 1);
        return (
          <button
            key={label}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(i === 1)}
            className={`relative rounded-[7px] px-4 py-2 font-medium whitespace-nowrap transition-colors duration-500 ${active ? "text-page" : "text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
