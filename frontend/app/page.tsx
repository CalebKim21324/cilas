"use client";

import { Fragment, useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

type Week = { week_start: string; recovered_visits: number; clinic_days: number };

type Summary = {
  added_bookings: number;
  completed_visits: number;
  clinician_days: number;
  double_booked_days: number;
  overtime_rate: number;
  overtime_predicted: number;
  behind_45_rate: number;
  behind_90_rate: number;
  brier_model: number;
  brier_base_rate: number;
  max_overtime_risk: number;
  default_visit_value: number;
  dates: string[];
  weekly: Week[];
};

type Slot = {
  appointment_id: string;
  start_time: string;
  visit_type: string;
  risk: number;
  double_book: boolean;
};

type Triage = {
  date: string;
  clinicians: {
    clinician_id: string;
    location_id: string;
    overtime_before: number;
    overtime_after: number;
    slots: Slot[];
  }[];
};

const pct = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;
const usd = (x: number) =>
  x.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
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

const card = "rounded-lg border border-line bg-surface p-4";
const field = "rounded-md border border-line bg-surface px-2 py-1 text-ink";

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className={card}>
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      <div className="mt-1 text-sm text-muted">{note}</div>
    </div>
  );
}

function WeekTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: Week }[] }) {
  const week = payload?.[0]?.payload;
  if (!active || !week) return null;
  return (
    <div className="rounded-md border border-line bg-surface px-3 py-2 text-sm">
      <div className="font-semibold">{week.recovered_visits} recovered visits</div>
      <div className="text-muted">
        Week of {day(week.week_start)}, {week.clinic_days} clinic days
      </div>
    </div>
  );
}

function WeeklyChart({ weekly }: { weekly: Week[] }) {
  const partial = weekly.filter((week) => week.clinic_days < 5);
  return (
    <section className={card}>
      <h2 className="font-semibold">Recovered visits per week</h2>
      <p className="text-sm text-muted">
        Completed visits from added bookings, by week starting Monday.
        {partial.map((w) => ` The week of ${day(w.week_start)} has only ${w.clinic_days} clinic days.`)}
      </p>
      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weekly} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="week_start"
              tickFormatter={(iso: string) => day(iso)}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "var(--axis)" }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<WeekTooltip />} cursor={{ fill: "var(--line)", opacity: 0.5 }} />
            <Bar
              dataKey="recovered_visits"
              fill="var(--series)"
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted">Show as table</summary>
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
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-sm tabular-nums">
        <thead className="text-left text-muted">
          <tr>
            <th className="py-2 pr-4 font-normal">Clinician</th>
            <th className="py-2 pr-4 font-normal">Slot</th>
            <th className="py-2 pr-4 font-normal">Visit</th>
            <th className="py-2 pr-4 text-right font-normal">No-show / late-cancel risk</th>
            <th className="py-2 pr-4 font-normal">Recommendation</th>
            <th className="py-2 pr-4 text-right font-normal">Day overtime risk before</th>
            <th className="py-2 text-right font-normal">After</th>
          </tr>
        </thead>
        <tbody>
          {triage.clinicians.map((c) => (
            <Fragment key={c.clinician_id}>
              {c.slots.map((slot, i) => (
                <tr key={slot.appointment_id} className={i === 0 ? "border-t border-line" : ""}>
                  {i === 0 && (
                    <th scope="rowgroup" rowSpan={c.slots.length} className="py-1.5 pr-4 text-left align-top font-semibold">
                      {c.clinician_id} <span className="font-normal text-muted">{c.location_id}</span>
                    </th>
                  )}
                  <td className={`py-1.5 pr-4 ${slot.double_book ? "font-semibold" : ""}`}>{slot.start_time}</td>
                  <td className="py-1.5 pr-4 text-muted">
                    {slot.visit_type === "follow_up" ? "Follow-up" : "Initial eval"}
                  </td>
                  <td className="py-1.5 pr-4 text-right">{pct(slot.risk, 0)}</td>
                  <td className="py-1.5 pr-4">
                    {slot.double_book ? (
                      <span className="rounded bg-series/15 px-2 py-0.5 font-semibold">+ Double-book</span>
                    ) : (
                      <span className="text-muted">Keep as is</span>
                    )}
                  </td>
                  {i === 0 && (
                    <>
                      <td rowSpan={c.slots.length} className="py-1.5 pr-4 text-right align-top">
                        {pct(c.overtime_before)}
                      </td>
                      <td rowSpan={c.slots.length} className="py-1.5 text-right align-top font-semibold">
                        {pct(c.overtime_after)}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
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
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">Cilas</h1>
          <span className="rounded-full border border-ink px-3 py-0.5 text-sm font-semibold">Synthetic data</span>
        </div>
        {first && last && (
          <p className="mt-1 text-muted">
            Backtest on held-out days, {day(first)} to {day(last, { month: "short", day: "numeric", year: "numeric" })}
          </p>
        )}
      </header>

      {summaryError && <p role="alert" className={card}>{summaryError}</p>}
      {!summary && !summaryError && <p className="text-muted">Loading…</p>}

      {summary && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className={card}>
              <div className="text-sm text-muted">Gross recovered revenue</div>
              <div className="mt-1 text-2xl font-semibold" aria-live="polite">
                {validValue ? usd(summary.completed_visits * value) : "Enter a visit value"}
              </div>
              <label className="mt-2 flex items-center gap-2 text-sm text-muted">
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
              <div className="mt-2 text-sm text-muted">Before overtime and other costs</div>
            </div>
            <Stat
              label="Recovered visits"
              value={summary.completed_visits.toLocaleString("en-US")}
              note={`Completed, from ${summary.added_bookings.toLocaleString("en-US")} added bookings`}
            />
            <Stat
              label="Overtime rate"
              value={pct(summary.overtime_rate)}
              note={`Predicted ${pct(summary.overtime_predicted)}; daily risk limit ${pct(summary.max_overtime_risk, 0)}`}
            />
            <Stat label="Ever 45+ min behind" value={pct(summary.behind_45_rate)} note="At some point in the day" />
            <Stat label="Ever 90+ min behind" value={pct(summary.behind_90_rate)} note="At some point in the day" />
            <Stat
              label="Brier score (lower is better)"
              value={summary.brier_model.toFixed(3)}
              note={`${summary.brier_base_rate.toFixed(3)} using the average rate alone`}
            />
          </section>
          <p className="text-sm text-muted">
            Overtime and delay rates cover the {summary.double_booked_days} double-booked clinician-days out of{" "}
            {summary.clinician_days}.
          </p>

          <WeeklyChart weekly={summary.weekly} />

          <section className={card}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-semibold">Daily triage</h2>
                <p className="text-sm text-muted">Risk as predicted 48 hours before the clinic opens.</p>
              </div>
              <label className="flex items-center gap-2 text-sm text-muted">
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
              <p role="alert" className="mt-4">
                {triageError}
              </p>
            )}
            {!date && <p className="mt-4 text-muted">Choose a date.</p>}
            {date && !triage && !triageError && <p className="mt-4 text-muted">Loading…</p>}
          </section>
        </>
      )}
    </main>
  );
}
