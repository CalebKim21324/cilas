"use client";

import { type ReactNode, useState } from "react";
import { clock, pct, type Triage } from "./lib/api";
import saved from "./lib/saved-results.json";

const hashes: Record<string, string> = saved.hashes;

/** Three answers to "why trust it?", as panels that open sideways. Each shows the product over the picture. */
export function Reasons({ clinician, limit }: { clinician: Triage["clinicians"][number]; limit: number }) {
  const [open, setOpen] = useState(0);
  const { slots } = clinician;
  const row = "flex items-center justify-between gap-4 border-t border-line py-2";

  const panels: { title: string; body: string; image?: ReactNode; card: ReactNode }[] = [
    {
      title: "Overtime has a limit",
      body: "At most two extra patients a day, never back to back.",
      image: (
        <img
          src="/media/balance.jpg"
          alt="A therapist steadies a patient during a balance exercise"
          className="h-full w-full object-cover object-[42%_12%]"
        />
      ),
      card: (
        <>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-muted">Predicted overtime risk</span>
            <span className="text-xl font-[450] tracking-[-0.04em]">{pct(clinician.overtime_after)}</span>
          </div>
          <div className="mt-2.5 mb-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
            <div className="h-full bg-accent" style={{ width: `${(clinician.overtime_after / limit) * 100}%` }} />
          </div>
          <div className="mb-3 text-right text-[0.8125rem] text-muted">Limit {pct(limit, 0)}</div>
          <div className={row}>
            <span className="text-muted">Added today</span>
            <span>{slots.filter((slot) => slot.double_book).length} of 2</span>
          </div>
        </>
      ),
    },
    {
      title: "Reminders can't plan ahead",
      body: "Reminders can't tell you which slots will open up. Cilas scores each one 48 hours out.",
      image: (
        <img
          src="/media/shoulder.jpg"
          alt="A therapist works on a patient's shoulder in a sunlit room"
          className="h-full w-full object-cover object-[52%_40%]"
        />
      ),
      card: (
        <>
          <div className="pb-2 font-medium">Two days before</div>
          {slots.slice(0, 4).map((slot) => (
            <div key={slot.appointment_id} className={row}>
              <span className="w-16 text-muted">{clock(slot.start_time)}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
                <span className="block h-full bg-accent" style={{ width: pct(slot.risk) }} />
              </span>
              <span className="w-8 text-right">{pct(slot.risk, 0)}</span>
            </div>
          ))}
        </>
      ),
    },
    {
      title: "No EHR integration needed",
      body: "A schedule export is enough. No names, dates of birth or phone numbers.",
      card: (
        <>
          <div className="pb-2 font-medium">A few rows from the export</div>
          {slots.slice(0, 4).map((slot) => (
            <div key={slot.appointment_id} className={row}>
              <span className="w-16 text-muted">{clock(slot.start_time)}</span>
              <span className="flex-1">{hashes[slot.appointment_id]?.slice(0, 8)}</span>
              <span className="text-muted">{slot.visit_type === "follow_up" ? "Follow-up" : "Initial eval"}</span>
            </div>
          ))}
        </>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-3 md:h-[25rem] md:flex-row">
      {panels.map(({ title, body, image, card }, i) => {
        const active = open === i;
        return (
          <div
            key={title}
            onMouseEnter={() => matchMedia("(hover: hover) and (min-width: 768px)").matches && setOpen(i)}
            className={`night relative min-w-0 overflow-hidden rounded-2xl transition-[flex-grow,height] duration-700 ease-[cubic-bezier(0.3,0.8,0.2,1)] md:h-auto md:basis-0 ${image ? "" : "glow"} ${active ? "h-[23rem] md:grow-[3]" : "h-20 md:grow"}`}
          >
            {image && (
              <div className={`absolute inset-0 transition-opacity duration-700 ${active ? "" : "opacity-55"}`}>
                {image}
              </div>
            )}
            {image && <div className="panel-shade absolute inset-0" aria-hidden />}
            <div
              className={`paper lift absolute top-5 right-5 w-[17rem] max-w-[calc(100%-2.5rem)] rounded-xl p-4 text-sm tabular-nums transition duration-500 ${active ? "delay-200" : "translate-y-4 opacity-0"}`}
              inert={!active}
            >
              {card}
            </div>
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
              <h3>
                <button
                  type="button"
                  aria-expanded={active}
                  onClick={() => setOpen(i)}
                  className="text-left text-lg leading-snug font-[450] tracking-[-0.03em] text-balance after:absolute after:inset-0 sm:text-xl"
                >
                  {title}
                </button>
              </h3>
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-500 ${active ? "grid-rows-[1fr] delay-150" : "grid-rows-[0fr] opacity-0"}`}
                inert={!active}
              >
                <p className="overflow-hidden">
                  <span className="block w-[26rem] max-w-full pt-1.5 leading-relaxed text-pretty text-white/85">
                    {body}
                  </span>
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
