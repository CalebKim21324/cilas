"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { API, pct, usd, type Summary, type Triage, type Week } from "../lib/api";
import { Figure, heading, riskTint, shell, SiteFooter, SiteHeader, SyntheticBadge } from "../ui";

const day = (iso: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, { signal });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error(`Can't reach the API at ${API}. Is it running?`);
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(typeof body?.detail === "string" ? body.detail : `API error ${response.status}`);
  }
  return body as T;
}

const field =
  "rounded-md border border-axis bg-page px-2.5 py-1.5 text-ink tabular-nums transition-colors hover:border-ink";
const title = "text-2xl font-[450] tracking-[-0.035em] sm:text-3xl";

function WeekTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: Week }[] }) {
  const week = payload?.[0]?.payload;
  if (!active || !week) return null;
  return (
    <div className="rounded-md bg-ink px-3 py-2 text-sm text-page">
      <div className="font-medium">{week.recovered_visits} recovered visits</div>
      <div className="text-page/75">
        Week of {day(week.week_start)}, {week.clinic_days} clinic days
      </div>
    </div>
  );
}

function WeeklyChart({ weekly }: { weekly: Week[] }) {
  const partial = weekly.filter((week) => week.clinic_days < 5);
  return (
    <section className="pt-20 sm:pt-28">
      <h2 className={title}>Recovered visits per week</h2>
      <p className="mt-2 max-w-2xl text-pretty text-muted">
        Completed visits from added bookings, by week starting Monday.
        {partial.map((w) => ` The week of ${day(w.week_start)} has only ${w.clinic_days} clinic days.`)}
      </p>
      <div className="mt-8 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weekly} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="week_start"
              tickFormatter={(iso: string) => day(iso)}
              tick={{ fill: "var(--muted)", fontSize: 13 }}
              tickLine={false}
              axisLine={{ stroke: "var(--axis)" }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "var(--muted)", fontSize: 13 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<WeekTooltip />} cursor={{ fill: "var(--surface)", stroke: "none" }} />
            <Bar
              dataKey="recovered_visits"
              fill="var(--accent)"
              maxBarSize={24}
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-4 text-sm">
        <summary className="w-fit cursor-pointer text-muted transition-colors hover:text-ink">Show as table</summary>
        <table className="mt-2 tabular-nums">
          <thead className="text-left text-muted">
            <tr>
              <th className="pr-6 font-normal">Week of</th>
              <th className="pr-6 text-right font-normal">Recovered visits</th>
              <th className="text-right font-normal">Clinic days</th>
            </tr>
          </thead>
          <tbody>
            {weekly.map((week) => (
              <tr key={week.week_start}>
                <td className="pr-6">{day(week.week_start)}</td>
                <td className="pr-6 text-right">{week.recovered_visits}</td>
                <td className="text-right">{week.clinic_days}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function TriageTable({ triage }: { triage: Triage }) {
  const head = "pb-3 pr-4 align-bottom font-normal sm:pr-6 sm:whitespace-nowrap";
  return (
    <div
      className="mt-8 overflow-x-auto [scrollbar-width:thin]"
      tabIndex={0}
      role="region"
      aria-label="Daily triage table"
    >
      <table className="w-full text-[0.9375rem] tabular-nums">
        <thead className="text-left text-sm text-muted">
          <tr>
            <th className={head}>Clinician</th>
            <th className={head}>Slot</th>
            <th className={`${head} hidden sm:table-cell`}>Visit</th>
            <th className={head}>No-show / late-cancel risk</th>
            <th className={head}>Recommendation</th>
            <th className={`${head} text-right`}>Predicted overtime before</th>
            <th className="pb-3 text-right align-bottom font-normal">After</th>
          </tr>
        </thead>
        {triage.clinicians.map((c) => (
          <tbody key={c.clinician_id} className="border-t border-line">
            {c.slots.map((slot, i) => {
              const edge = `${i === 0 ? "pt-4" : "pt-1"} ${i === c.slots.length - 1 ? "pb-4" : "pb-1"}`;
              return (
                <tr key={slot.appointment_id}>
                  {i === 0 && (
                    <th
                      scope="rowgroup"
                      rowSpan={c.slots.length}
                      className="pt-5 pr-4 sm:pr-6 text-left align-top font-medium whitespace-nowrap"
                    >
                      {c.clinician_id} <span className="ml-1 font-normal text-muted">{c.location_id}</span>
                    </th>
                  )}
                  <td className={`${edge} pr-4 sm:pr-6 ${slot.double_book ? "font-medium" : ""}`}>{slot.start_time}</td>
                  <td className={`${edge} hidden pr-6 whitespace-nowrap text-muted sm:table-cell`}>
                    {slot.visit_type === "follow_up" ? "Follow-up" : "Initial eval"}
                  </td>
                  <td className={`${edge} pr-4 sm:pr-6`}>
                    <span
                      className="inline-block w-16 rounded-[3px] py-1 text-center text-sm"
                      style={riskTint(slot.risk)}
                    >
                      {pct(slot.risk, 0)}
                    </span>
                  </td>
                  <td className={`${edge} pr-4 sm:pr-6 whitespace-nowrap`}>
                    {slot.double_book ? (
                      <span className="inline-block rounded-[3px] bg-accent px-2.5 py-1 text-sm font-medium text-page">
                        +1 Double-book
                      </span>
                    ) : (
                      <span className="text-sm text-muted">Keep as is</span>
                    )}
                  </td>
                  {i === 0 && (
                    <>
                      <td rowSpan={c.slots.length} className="pt-5 pr-4 sm:pr-6 text-right align-top text-muted">
                        {pct(c.overtime_before)}
                      </td>
                      <td rowSpan={c.slots.length} className="pt-5 text-right align-top font-medium">
                        {pct(c.overtime_after)}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [summaryError, setSummaryError] = useState("");
  const [visitValue, setVisitValue] = useState("100");
  const [date, setDate] = useState("");
  const [triage, setTriage] = useState<Triage | null>(null);
  const [triageError, setTriageError] = useState("");

  useEffect(() => {
    const request = new AbortController();
    get<Summary>("/api/summary", request.signal)
      .then((s) => {
        setSummary(s);
        setVisitValue(String(s.default_visit_value));
        setDate(s.dates[0] ?? "");
      })
      .catch((e: Error) => request.signal.aborted || setSummaryError(e.message));
    return () => request.abort();
  }, []);

  useEffect(() => {
    setTriage(null);
    setTriageError("");
    if (!date) return;
    const request = new AbortController();
    get<Triage>(`/api/triage?date=${date}`, request.signal)
      .then(setTriage)
      .catch((e: Error) => request.signal.aborted || setTriageError(e.message));
    return () => request.abort();
  }, [date]);

  const value = Number(visitValue);
  const validValue = visitValue.trim() !== "" && Number.isFinite(value) && value >= 0;
  const first = summary?.dates[0];
  const last = summary?.dates.at(-1);

  return (
    <>
      <SiteHeader demo />
      <main>
        <div className="night">
          <div className={`${shell} pt-12 pb-14 sm:pt-16 sm:pb-20`}>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <div>
                <h1 className={heading}>Held-out backtest</h1>
                {first && last && (
                  <p className="mt-3 text-lg text-muted">
                    {day(first)} to {day(last, { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                )}
              </div>
              <SyntheticBadge>Synthetic data</SyntheticBadge>
            </div>
            {summary && (
              <div className="flex flex-wrap items-end justify-between mt-14 gap-x-12 gap-y-8 sm:mt-20">
                <div>
                  <div className="text-muted">Gross recovered revenue</div>
                  <div
                    className="mt-2 text-[clamp(3.5rem,9vw,7rem)] leading-none font-[450] tracking-[-0.055em] tabular-nums"
                    aria-live="polite"
                  >
                    {validValue ? (
                      usd(summary.completed_visits * value)
                    ) : (
                      <span className="text-3xl tracking-[-0.03em]">Enter a visit value</span>
                    )}
                  </div>
                </div>
                <div>
                  <label className="flex items-center gap-2.5">
                    Assumed value per visit $
                    <input
                      type="number"
                      min="0"
                      step="5"
                      value={visitValue}
                      onChange={(e) => setVisitValue(e.target.value)}
                      className={`${field} w-24`}
                    />
                  </label>
                  <p className="mt-2 text-sm text-muted">Before overtime and other costs</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className={`${shell} pb-28 sm:pb-40`}>
          {summaryError && (
            <p role="alert" className="mt-12 border-t border-ink pt-5 text-lg">
              {summaryError}
            </p>
          )}
          {!summary && !summaryError && <p className="mt-12 text-muted">Loading…</p>}

          {summary && (
            <>
              <section className="pt-12 sm:pt-16">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-5">
                  <Figure
                    label="Recovered visits"
                    value={summary.completed_visits.toLocaleString("en-US")}
                    note={`Completed, from ${summary.added_bookings.toLocaleString("en-US")} added bookings`}
                  />
                  <Figure
                    label="Realized overtime"
                    value={pct(summary.overtime_rate)}
                    note={`Predicted ${pct(summary.overtime_predicted)}; daily predicted-risk limit ${pct(summary.max_overtime_risk, 0)}`}
                  />
                  <Figure
                    label="Ever 45+ min behind"
                    value={pct(summary.behind_45_rate)}
                    note="At some point in the day"
                  />
                  <Figure
                    label="Ever 90+ min behind"
                    value={pct(summary.behind_90_rate)}
                    note="At some point in the day"
                  />
                  <Figure
                    label="Brier score"
                    value={summary.brier_model.toFixed(3)}
                    note={`Lower is better; ${summary.brier_base_rate.toFixed(3)} using the average rate alone`}
                  />
                </dl>
                <p className="mt-8 text-sm text-muted">
                  Overtime and delay rates cover the {summary.double_booked_days} double-booked clinician-days out of{" "}
                  {summary.clinician_days}.
                </p>
              </section>

              <WeeklyChart weekly={summary.weekly} />

              <section className="pt-20 sm:pt-28">
                <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                  <div>
                    <h2 className={title}>Daily triage</h2>
                    <p className="mt-2 text-muted">Risk as predicted 48 hours before the clinic opens.</p>
                  </div>
                  <label className="flex items-center gap-2.5">
                    Date
                    <input
                      type="date"
                      min={first}
                      max={last}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className={field}
                    />
                  </label>
                </div>
                {triage && <TriageTable triage={triage} />}
                {triageError && (
                  <p role="alert" className="mt-8 border-t border-line pt-5">
                    {triageError}
                  </p>
                )}
                {!date && <p className="mt-8 text-muted">Choose a date.</p>}
                {date && !triage && !triageError && <p className="mt-8 text-muted">Loading…</p>}
              </section>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
