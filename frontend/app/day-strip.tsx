import { pct, type Triage } from "./lib/api";
import { riskTint } from "./ui";

const OPEN = 8 * 60;
const CLOSE = 17 * 60;
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16];

const left = (minute: number) => `${((minute - OPEN) / (CLOSE - OPEN)) * 100}%`;
const width = (minutes: number) => `${(minutes / (CLOSE - OPEN)) * 100}%`;
const minuteOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** One day per clinician: booked slots to scale, holes left empty, double-books below in blue. */
export function DayStrip({ clinicians }: { clinicians: Triage["clinicians"] }) {
  return (
    <div
      className="overflow-x-auto [scrollbar-width:thin]"
      tabIndex={0}
      role="region"
      aria-label="Example schedule for three clinicians"
    >
      <div className="min-w-[760px] pb-1 text-[0.8125rem] tabular-nums">
        <div className="relative mr-36 ml-14 h-7 text-muted" aria-hidden>
          {HOURS.map((hour) => (
            <span key={hour} className="absolute" style={{ left: left(hour * 60) }}>
              {hour > 12 ? hour - 12 : hour}
              {hour === 8 && " am"}
              {hour === 12 && " pm"}
            </span>
          ))}
        </div>
        {clinicians.map((c) => (
          <div key={c.clinician_id} className="flex items-start border-t border-line py-4">
            <div className="w-14 pt-3 font-medium">{c.clinician_id}</div>
            <ul className="relative h-[76px] flex-1">
              {c.slots.map((slot) => {
                const place = {
                  left: left(minuteOf(slot.start_time)),
                  width: `calc(${width(slot.visit_type === "initial_eval" ? 60 : 45)} - 3px)`,
                };
                return (
                  <li key={slot.appointment_id}>
                    <span
                      className="absolute top-0 flex h-11 items-center justify-center rounded-[3px]"
                      style={{ ...place, ...riskTint(slot.risk) }}
                    >
                      <span className="sr-only">{slot.start_time}, no-show or late-cancel risk </span>
                      {pct(slot.risk, 0)}
                    </span>
                    {slot.double_book && (
                      <span
                        className="settle absolute top-[47px] flex h-7 items-center justify-center rounded-[3px] bg-accent font-medium text-page"
                        style={place}
                      >
                        <span className="sr-only">, double-book</span>
                        <span aria-hidden>+1</span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="w-36 pt-3 text-right">
              <span className="font-medium">{pct(c.overtime_after)}</span>
              <span className="block text-muted">predicted overtime</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
