import { pct, type Triage } from "./lib/api";
import saved from "./lib/saved-results.json";
import { riskTint } from "./ui";

const hashes: Record<string, string> = saved.hashes;

/** One clinician's real day, shown three times. Rows line up across the steps. */
export function Steps({ clinician, limit }: { clinician: Triage["clinicians"][number]; limit: number }) {
  const { slots } = clinician;
  const row = "flex h-9 items-center gap-4 border-t border-line text-sm tabular-nums";
  const time = "w-11 shrink-0";
  const steps = [
    {
      title: "Ingest",
      body: "Start from a zero-PHI schedule export: hashed patient IDs, visit types and times.",
      rows: slots.map((slot) => (
        <li key={slot.appointment_id} className={row}>
          <span className={time}>{slot.start_time}</span>
          <span className="flex-1 truncate text-muted">{hashes[slot.appointment_id]?.slice(0, 8)}</span>
          <span className="text-muted">{slot.visit_type === "follow_up" ? "Follow-up" : "Initial eval"}</span>
        </li>
      )),
      result: <p>No names, dates of birth or phone numbers.</p>,
    },
    {
      title: "Forecast",
      body: "Each booked slot gets a no-show and late-cancel risk, 48 hours before the clinic opens.",
      rows: slots.map((slot) => (
        <li key={slot.appointment_id} className={row}>
          <span className={`${time} lg:hidden`}>{slot.start_time}</span>
          <span className="h-5 flex-1">
            <span
              className="block h-full rounded-[3px]"
              style={{ width: pct(slot.risk), ...riskTint(slot.risk + 0.3) }}
            />
          </span>
          <span className="w-9 text-right">{pct(slot.risk, 0)}</span>
        </li>
      )),
      result: <p>Longer bars are likelier to open up.</p>,
    },
    {
      title: "Optimize",
      body: "The front desk sees exactly which follow-up slots are cleared to double-book that day.",
      rows: slots.map((slot) => (
        <li key={slot.appointment_id} className={row}>
          <span className={`${time} lg:hidden`}>{slot.start_time}</span>
          {slot.double_book ? (
            <span className="flex h-7 flex-1 items-center rounded-[3px] bg-accent px-3 font-medium text-page">
              +1 Double-book
            </span>
          ) : (
            <span className="text-muted">Keep as is</span>
          )}
        </li>
      )),
      result: (
        <p>
          Predicted overtime <span className="font-medium text-ink">{pct(clinician.overtime_after)}</span>, under the{" "}
          {pct(limit, 0)} limit.
        </p>
      ),
    },
  ];
  return (
    <ol className="grid gap-y-16 lg:grid-cols-3">
      {steps.map((step, i) => (
        <li
          key={step.title}
          className={`flex flex-col ${i ? "lg:border-l lg:border-line lg:pl-8" : ""} ${i < 2 ? "lg:pr-8" : ""}`}
        >
          <h3 className="text-2xl font-[450] tracking-[-0.035em] tabular-nums">
            <span className="mr-2.5 text-muted">{`0${i + 1}.`}</span>
            {step.title}
          </h3>
          <p className="mt-3 max-w-sm leading-relaxed text-pretty text-muted lg:min-h-[5.5rem]">{step.body}</p>
          <ul className="mt-8 border-b border-line">{step.rows}</ul>
          <div className="mt-4 text-sm text-muted">{step.result}</div>
        </li>
      ))}
    </ol>
  );
}
