"use client";

import { type CSSProperties, useState } from "react";
import { clock, type Triage } from "./lib/api";
import { lengthOf, minuteOf, OPEN, play, SHIFT_END } from "./lib/day";
import { Switch } from "./schedule";
import { useTween } from "./tween";

const END = 18 * 60 + 15;
const TOP = 105; // minutes behind at the top of the chart
const x = (minute: number) => ((minute - OPEN) / (END - OPEN)) * 100;
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

/** One real day you can play out: mark who came, and see how far behind the therapist gets. */
export function PlayDay({
  clinician,
  align = "center",
}: {
  clinician: Triage["clinicians"][number];
  align?: "center" | "left";
}) {
  const { slots } = clinician;
  const ranked = slots.map((_, i) => i).sort((a, b) => slots[b].risk - slots[a].risk);
  const [missed, setMissed] = useState<number[]>([]);
  const [extraMissed, setExtraMissed] = useState<number[]>([]);

  const came = slots.map((_, i) => !missed.includes(i));
  const extraCame = slots.map((slot, i) => slot.double_book && !extraMissed.includes(i));
  const { line, over, peak } = play(slots, came, extraCame);
  const count = (list: boolean[]) => list.filter(Boolean).length;
  const seen = count(came) + count(extraCame);
  const shownPeak = useTween(peak, 500);
  const shownOver = useTween(over, 500);

  const preset = extraMissed.length
    ? -1
    : [0, 1, 2].findIndex((n) => missed.length === n && ranked.slice(0, n).every((i) => missed.includes(i)));
  const flip = (list: number[], i: number) => (list.includes(i) ? list.filter((j) => j !== i) : [...list, i]);

  const y = (behind: number) => 100 - (Math.min(behind, TOP) / TOP) * 100;
  const stroke = line.map((point, i) => `${i ? "L" : "M"}${x(point.minute) * 10} ${y(point.behind)}`).join("");
  const area = `${stroke}L${x(line.at(-1)!.minute) * 10} 100L0 100Z`;
  const place = (i: number): CSSProperties => ({
    left: `${x(minuteOf(slots[i].start_time))}%`,
    width: `calc(${(lengthOf(slots[i]) / (END - OPEN)) * 100}% - 3px)`,
  });
  const block = "absolute flex items-center justify-center rounded-[4px] text-[0.8125rem] transition duration-300";
  const gone = "border border-dashed border-axis text-muted hover:border-ink";

  return (
    <div>
      <div className={align === "center" ? "flex justify-center" : ""}>
        <Switch
          label="Who shows up"
          options={["All come", "1 no-show", "2 no-shows"]}
          chosen={preset}
          onChange={(n) => {
            setMissed(ranked.slice(0, n));
            setExtraMissed([]);
          }}
        />
      </div>
      <div className="paper lift mt-5 rounded-2xl p-4 text-left sm:p-6">
        <div
          className="overflow-x-auto [scrollbar-width:thin]"
          tabIndex={0}
          role="region"
          aria-label={`Clinician ${clinician.clinician_id}'s day, playable`}
        >
          <div className="min-w-[700px] px-1 pt-1">
            <div className="relative h-6 text-[0.8125rem] text-muted tabular-nums" aria-hidden>
              {HOURS.map((hour) => (
                <span key={hour} className="absolute" style={{ left: `${x(hour * 60)}%` }}>
                  {hour > 12 ? hour - 12 : hour}
                  {hour === 8 && " am"}
                  {(hour === 12 || hour === 17) && " pm"}
                </span>
              ))}
            </div>
            <div className="relative h-[4.6rem]">
              {slots.map((slot, i) => (
                <button
                  key={slot.appointment_id}
                  type="button"
                  aria-pressed={came[i]}
                  aria-label={`${clock(slot.start_time)} patient ${came[i] ? "came" : "missed"}`}
                  onClick={() => setMissed(flip(missed, i))}
                  className={`${block} top-0 h-9 ${came[i] ? "bg-ink/10 hover:bg-ink/16" : gone}`}
                  style={place(i)}
                >
                  {came[i] ? "Came" : "Missed"}
                </button>
              ))}
              {slots.map(
                (slot, i) =>
                  slot.double_book && (
                    <button
                      key={slot.appointment_id}
                      type="button"
                      aria-pressed={extraCame[i]}
                      aria-label={`${clock(slot.start_time)} added patient ${extraCame[i] ? "came" : "missed"}`}
                      onClick={() => setExtraMissed(flip(extraMissed, i))}
                      className={`${block} top-[2.4rem] h-7 font-medium ${extraCame[i] ? "bg-accent text-page hover:brightness-110" : gone}`}
                      style={place(i)}
                    >
                      {extraCame[i] ? "+1" : "Missed"}
                    </button>
                  ),
              )}
            </div>
            <div className="relative mt-2 h-32 border-b border-axis" aria-hidden>
              {[45, 90].map((minutes) => (
                <div
                  key={minutes}
                  className="absolute inset-x-0 border-t border-line text-right text-xs text-muted"
                  style={{ top: `${y(minutes)}%` }}
                >
                  {minutes} min behind
                </div>
              ))}
              <div
                className="absolute inset-y-0 border-l border-dashed border-axis"
                style={{ left: `${x(SHIFT_END)}%` }}
              />
              <svg
                viewBox="0 0 1000 100"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full overflow-visible"
              >
                <path className="morph fill-accent/12" d={area} style={{ d: `path("${area}")` } as CSSProperties} />
                <path
                  className="morph fill-none stroke-accent"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  d={stroke}
                  style={{ d: `path("${stroke}")` } as CSSProperties}
                />
              </svg>
            </div>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-3 gap-4 text-sm tabular-nums" aria-live="polite">
          {[
            { label: "Patients seen", value: `${seen}`, note: `${count(came)} without Cilas` },
            { label: "Most behind", value: `${Math.round(shownPeak)} min`, note: "At any point in the day" },
            {
              label: "Finishes",
              value: over ? `${Math.round(shownOver)}m late` : "On time",
              note: "Shift ends at 5:00 pm",
            },
          ].map(({ label, value, note }) => (
            <div key={label} className="border-l border-line pl-3 sm:pl-5">
              <dt className="text-muted">{label}</dt>
              <dd className="mt-0.5 text-lg font-[450] tracking-[-0.04em] sm:text-2xl">{value}</dd>
              <dd className="mt-0.5 hidden text-[0.8125rem] text-muted sm:block">{note}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
