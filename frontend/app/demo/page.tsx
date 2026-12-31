"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { pct, SUMMARY_URL, triageUrl, usd, type Summary, type Triage, type Week } from "../lib/api";
import { CallList } from "../call-list";
import { CALL_RISK, callList, DOUBLE_BOOK_RISK } from "../lib/plan";
import { PlayDay } from "../play-day";
import { Schedule, Switch } from "../schedule";
import { useTween } from "../tween";
import { Figure, heading, riskTint, shell, SiteFooter, SyntheticBadge } from "../ui";

const day = (iso: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

async function get<T>(url: string, signal: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error("Couldn't load the results. Check your connection and refresh.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? "No schedule for this date. Clinics are closed on weekends."
        : "Couldn't load the results. Try again.",
    );
  }
  return body as T;
}

const field =
  "h-10 rounded-[10px] border border-line bg-page px-3 text-sm text-ink tabular-nums transition-colors hover:border-axis";
const PLACES = 3;
const title = "text-xl font-[450] tracking-[-0.035em] sm:text-2xl";
const card = "lift rounded-2xl bg-page p-5 sm:p-7";

function WeekTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: Week }[] }) {
  const week = payload?.[0]?.payload;
  if (!active || !week) return null;
  return (
    <div className="lift rounded-lg bg-ink px-3.5 py-2.5 text-sm text-page">
      <div className="font-medium">{week.recovered_visits} extra patients</div>
      <div className="text-page/75">
        Week of {day(week.week_start)}, {week.clinic_days} clinic days
      </div>
    </div>
  );
}

function WeeklyChart({ weekly }: { weekly: Week[] }) {
  const partial = weekly.filter((week) => week.clinic_days < 5);
  return (
    <section className={card}>
      <h2 className={title}>Extra patients seen per week</h2>
      <p className="mt-2 max-w-2xl text-pretty text-muted">
        Weeks start Monday.
        {partial.map((w) => ` The week of ${day(w.week_start)} has only ${w.clinic_days} clinic days.`)}
      </p>
      <div className="mt-6 h-60">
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
              maxBarSize={44}
              radius={[5, 5, 0, 0]}
              animationDuration={900}
              animationEasing="ease-out"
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
              <th className="pr-6 text-right font-normal">Extra patients</th>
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

/** Ten groups of appointments, from least to most risky. A good forecast puts each dot on its ring. */
function Calibration({ groups, brier }: { groups: Summary["calibration"]; brier: { model: number; average: number } }) {
  const top = 0.5;
  const y = (rate: number) => `${Math.min(rate / top, 1) * 100}%`;
  return (
    <section className={`${card} flex flex-col`}>
      <h2 className={title}>Does the forecast hold up?</h2>
      <p className="mt-2 text-pretty text-muted">
        Appointments in ten equal groups, least to most risky. The closer the dot is to its ring, the better. Brier
        score {brier.model.toFixed(3)}, against {brier.average.toFixed(3)} using the average alone; lower is better.
      </p>
      <div className="relative mt-6 ml-9 h-60" aria-hidden>
        {[0, 0.1, 0.2, 0.3, 0.4].map((rate) => (
          <div
            key={rate}
            className={`absolute inset-x-0 border-t ${rate ? "border-line" : "border-axis"}`}
            style={{ bottom: y(rate) }}
          >
            <span className="absolute -top-2.5 right-full pr-2.5 text-[0.8125rem] text-muted tabular-nums">
              {pct(rate, 0)}
            </span>
          </div>
        ))}
        <div className="absolute inset-0 grid grid-cols-10">
          {groups.map((group, i) => (
            <div key={i} className="relative">
              <span
                className="absolute left-1/2 w-px bg-axis"
                style={{
                  bottom: y(Math.min(group.predicted, group.actual)),
                  height: y(Math.abs(group.predicted - group.actual)),
                }}
              />
              <span
                className="absolute left-1/2 h-4 w-4 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-axis bg-page"
                style={{ bottom: y(group.predicted) }}
              />
              <span
                className="absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-accent"
                style={{ bottom: y(group.actual) }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full border-2 border-axis" aria-hidden /> Predicted
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden /> What happened
        </span>
      </div>
      <details className="mt-4 text-sm">
        <summary className="w-fit cursor-pointer text-muted transition-colors hover:text-ink">Show as table</summary>
        <table className="mt-2 tabular-nums">
          <thead className="text-left text-muted">
            <tr>
              <th className="pr-6 font-normal">Group</th>
              <th className="pr-6 text-right font-normal">Predicted</th>
              <th className="text-right font-normal">Happened</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group, i) => (
              <tr key={i}>
                <td className="pr-6">{i + 1}</td>
                <td className="pr-6 text-right">{pct(group.predicted)}</td>
                <td className="text-right">{pct(group.actual)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

/** The chosen day at every location. Picking one filters the schedule above. */
function Locations({
  triage,
  places,
  place,
  onPick,
}: {
  triage: Triage;
  places: string[];
  place: string;
  onPick: (place: string) => void;
}) {
  return (
    <section>
      <h2 className={`${title} px-1 pt-10 pb-5`}>
        Every location, {day(triage.date, { weekday: "long", month: "long", day: "numeric" })}
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        {places.map((name) => {
          const clinicians = triage.clinicians.filter((c) => c.location_id === name);
          const slots = clinicians.flatMap((c) => c.slots);
          const calls = callList(clinicians).length;
          const adds = slots.filter((slot) => slot.double_book).length;
          const chosen = name === place;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={chosen}
              onClick={() => onPick(name)}
              className={`rounded-2xl p-5 text-left transition duration-300 hover:-translate-y-0.5 sm:p-6 ${chosen ? "night glow" : "paper lift"}`}
            >
              <span className="flex items-baseline justify-between">
                <span className="text-lg font-[450] tracking-[-0.03em]">{name}</span>
                <span className="text-sm text-muted">{clinicians.length} therapists</span>
              </span>
              <span className="mt-5 block text-3xl font-[450] tracking-[-0.045em] tabular-nums">{calls}</span>
              <span className="mt-0.5 block text-sm text-muted">to call, of {slots.length} booked</span>
              <span className="relative mt-4 block h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                <span
                  className="absolute inset-y-0 left-0 bg-accent transition-[width] duration-700"
                  style={{ width: pct(calls / slots.length) }}
                />
              </span>
              <span className="mt-2.5 block text-sm text-muted">
                {adds === 0
                  ? "No double-books"
                  : `At most ${adds} double-book${adds > 1 ? "s" : ""}, if nobody answers`}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const RULES = [
  { rule: `Call from ${pct(CALL_RISK, 0)} risk`, why: "Riskiest first. Everyone else is left alone." },
  { rule: `Double-book from ${pct(DOUBLE_BOOK_RISK, 0)}`, why: "Follow-ups only, when nobody answers." },
  { rule: "Two a day at most", why: "Per therapist, and never back to back." },
  { rule: "Overtime under 10%", why: "And at most a 5% chance of ever running 90+ minutes behind." },
];

function TriageTable({ clinicians }: { clinicians: Triage["clinicians"] }) {
  const head = "pb-3 pr-4 align-bottom font-normal sm:pr-6 sm:whitespace-nowrap";
  return (
    <div
      className="mt-8 overflow-x-auto [scrollbar-width:thin]"
      tabIndex={0}
      role="region"
      aria-label="Daily triage table"
    >
      <table className="w-full text-sm tabular-nums">
        <thead className="text-left text-sm text-muted">
          <tr>
            <th className={head}>Clinician</th>
            <th className={head}>Slot</th>
            <th className={`${head} hidden sm:table-cell`}>Visit</th>
            <th className={head}>No-show / late-cancel risk</th>
            <th className={head}>Next step</th>
            <th className={`${head} text-right`}>Predicted overtime before</th>
            <th className="pb-3 text-right align-bottom font-normal">After</th>
          </tr>
        </thead>
        {clinicians.map((c) => (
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
                      className="inline-block w-16 rounded-[4px] py-1 text-center text-sm"
                      style={riskTint(slot.risk)}
                    >
                      {pct(slot.risk, 0)}
                    </span>
                  </td>
                  <td className={`${edge} pr-4 sm:pr-6 whitespace-nowrap`}>
                    {slot.double_book ? (
                      <span className="inline-block rounded-[4px] bg-accent px-2.5 py-1 text-sm font-medium text-page">
                        Call, then double-book
                      </span>
                    ) : slot.risk >= CALL_RISK ? (
                      <span className="inline-block rounded-[4px] bg-accent/15 px-2.5 py-1 text-sm font-medium">
                        Call
                      </span>
                    ) : (
                      <span className="text-sm text-muted">Leave as is</span>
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
  const [asList, setAsList] = useState(false);
  const [place, setPlace] = useState("L1");
  const [playerId, setPlayerId] = useState("");

  useEffect(() => {
    const request = new AbortController();
    get<Summary>(SUMMARY_URL, request.signal)
      .then((s) => {
        setSummary(s);
        setVisitValue(String(s.default_visit_value));
        setDate(s.dates[0] ?? "");
      })
      .catch((e: Error) => request.signal.aborted || setSummaryError(e.message));
    return () => request.abort();
  }, []);

  useEffect(() => {
    setTriageError("");
    if (!date) return setTriage(null);
    const request = new AbortController();
    get<Triage>(triageUrl(date), request.signal)
      .then(setTriage)
      .catch((e: Error) => {
        if (request.signal.aborted) return;
        setTriage(null);
        setTriageError(e.message);
      });
    return () => request.abort();
  }, [date]);

  const places = [...new Set(triage?.clinicians.map((c) => c.location_id))].sort();
  const shown = triage?.clinicians.filter((c) => !place || c.location_id === place) ?? [];
  const crew = shown.slice(0, 4);
  const player =
    crew.find((c) => c.clinician_id === playerId) ?? crew.find((c) => c.slots.some((s) => s.double_book)) ?? crew[0];
  const value = Number(visitValue);
  const validValue = visitValue.trim() !== "" && Number.isFinite(value) && value >= 0;
  const revenue = useTween(summary && validValue ? summary.completed_visits * value : 0, 900);
  const at = summary?.dates.indexOf(date) ?? -1;
  const first = summary?.dates[0];
  const last = summary?.dates.at(-1);

  const step = (by: 1 | -1, label: string, icon: string) => {
    const to = at < 0 ? undefined : summary?.dates[at + by];
    return (
      <button
        type="button"
        aria-label={label}
        disabled={!to}
        onClick={() => to && setDate(to)}
        className="grid h-10 w-9 place-items-center rounded-[10px] border border-line text-ink transition-colors hover:border-axis disabled:opacity-35"
      >
        <svg
          viewBox="0 0 14 14"
          className="h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d={icon} />
        </svg>
      </button>
    );
  };

  return (
    <>
      <main>
        <div className="night glow">
          <div className={`${shell} pt-28 pb-20 sm:pt-32 sm:pb-24`}>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <div>
                <h1 className={heading}>Two months with Cilas</h1>
                {first && last && (
                  <p className="mt-3 text-muted">
                    {day(first)} to {day(last, { month: "short", day: "numeric", year: "numeric" })}, on schedules it
                    had never seen.
                  </p>
                )}
              </div>
              <SyntheticBadge>Synthetic data</SyntheticBadge>
            </div>
            {summary && (
              <div className="flex flex-wrap items-end justify-between mt-8 gap-x-12 gap-y-8 sm:mt-10">
                <div>
                  <div className="text-muted">Gross recovered revenue, from double-booking alone</div>
                  <div
                    className="mt-2 text-[clamp(2.75rem,5vw,4rem)] leading-none font-[450] tracking-[-0.055em] tabular-nums"
                    aria-live="polite"
                  >
                    {validValue ? (
                      usd(revenue)
                    ) : (
                      <span className="text-3xl tracking-[-0.03em]">Enter a visit value</span>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-muted">
                    Assumed value per visit
                    <span className="relative mt-2 block">
                      <span className="absolute inset-y-0 left-3.5 grid place-items-center text-ink" aria-hidden>
                        $
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="5"
                        value={visitValue}
                        onChange={(e) => setVisitValue(e.target.value)}
                        className="h-11 w-48 rounded-[10px] border border-ink/15 bg-ink/8 pr-3 pl-8 text-base text-ink tabular-nums transition-colors hover:border-ink/35"
                      />
                    </span>
                  </label>
                  <p className="mt-2 text-sm text-muted">Before overtime and other costs</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-surface pb-20 sm:pb-28">
          <div className={`${shell} relative -top-12 -mb-12 space-y-4`}>
            {summaryError && (
              <p role="alert" className={card}>
                {summaryError}
              </p>
            )}
            {!summary && !summaryError && <p className={`${card} text-muted`}>Loading…</p>}

            {summary && (
              <>
                <section className={card}>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-5">
                    <Figure
                      label="Calls a day, per clinic"
                      value={(summary.calls / summary.dates.length / PLACES).toFixed(1)}
                      note={`${summary.calls.toLocaleString("en-US")} over ${summary.dates.length} days`}
                    />
                    <Figure
                      label="Would have missed"
                      value={pct(summary.calls_missed)}
                      note={`Of patients to call, against ${pct(summary.miss_rate)} of everyone`}
                    />
                    <Figure
                      label="Extra patients seen"
                      value={summary.completed_visits.toLocaleString("en-US")}
                      note={`From ${summary.added_bookings} double-books`}
                    />
                    <Figure
                      label="Ran 45+ min behind"
                      value={pct(summary.behind_45_all_days)}
                      note={`Of all therapist days; ${pct(summary.behind_45_rate)} of double-booked ones`}
                    />
                    <Figure
                      label="Ended in overtime"
                      value={pct(summary.overtime_rate)}
                      note={`Of double-booked days; predicted ${pct(summary.overtime_predicted)}`}
                    />
                  </dl>
                  <p className="mt-8 text-sm text-muted">
                    The backtest counts double-booking only, as if no patient answered. {summary.double_booked_days} of{" "}
                    {summary.clinician_days} therapist days had one.
                  </p>
                </section>

                <section className={card}>
                  <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                    <div>
                      <h2 className={title}>Who to call</h2>
                      <p className="mt-2 text-muted">
                        Riskiest first, two days ahead. Log an answer to see the next step.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Switch
                        label="Location"
                        options={["All", ...places]}
                        chosen={places.indexOf(place) + 1}
                        onChange={(i) => setPlace(places[i - 1] ?? "")}
                      />

                      <div className="flex items-center gap-1.5">
                        {step(-1, "Previous day", "M8.5 3l-4 4 4 4")}
                        <input
                          aria-label="Date"
                          type="date"
                          min={first}
                          max={last}
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className={field}
                        />
                        {step(1, "Next day", "M5.5 3l4 4-4 4")}
                      </div>
                    </div>
                  </div>
                  {triage && (
                    <div className={`mt-7 transition-opacity duration-300 ${triage.date === date ? "" : "opacity-40"}`}>
                      <CallList key={triage.date + place} clinicians={shown} />
                    </div>
                  )}
                  {triageError && (
                    <p role="alert" className="mt-8 border-t border-line pt-5">
                      {triageError}
                    </p>
                  )}
                  {!date && <p className="mt-8 text-muted">Choose a date.</p>}
                  {date && !triage && !triageError && <p className="mt-8 text-muted">Loading…</p>}
                </section>
                {triage && (
                  <section className={card}>
                    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                      <div>
                        <h2 className={title}>The day&apos;s schedule</h2>
                        <p className="mt-2 text-muted">If every call goes unanswered.</p>
                      </div>
                      <Switch
                        label="View"
                        options={["Schedule", "List"]}
                        chosen={asList ? 1 : 0}
                        onChange={(i) => setAsList(i === 1)}
                      />
                    </div>
                    {asList ? (
                      <TriageTable clinicians={shown} />
                    ) : (
                      <div className="mt-8">
                        <Schedule
                          key={triage.date + place}
                          clinicians={shown}
                          label="Daily schedule"
                          hint="Blue underline means call first. Blue block means double-book if nobody answers. Pick any appointment."
                        />
                      </div>
                    )}
                  </section>
                )}

                {triage && <Locations triage={triage} places={places} place={place} onPick={setPlace} />}

                {player && triage && (
                  <section className="tint rounded-2xl p-5 sm:p-7">
                    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
                      <div>
                        <h2 className={title}>Play out the day</h2>
                        <p className="mt-2 text-pretty text-muted">
                          Mark who came. See how late double-booking can make the therapist.
                        </p>
                      </div>
                      <Switch
                        label="Therapist"
                        options={crew.map((c) => c.clinician_id)}
                        chosen={crew.indexOf(player)}
                        onChange={(i) => setPlayerId(crew[i].clinician_id)}
                      />
                    </div>
                    <PlayDay key={triage.date + player.clinician_id} clinician={player} align="left" />
                  </section>
                )}

                <h2 className={`${title} px-1 pt-10 pb-1`}>Across two months</h2>
                <div className="grid gap-4 lg:grid-cols-2">
                  <WeeklyChart weekly={summary.weekly} />
                  <Calibration
                    groups={summary.calibration}
                    brier={{ model: summary.brier_model, average: summary.brier_base_rate }}
                  />
                </div>

                <section className="night glow rounded-2xl p-5 sm:p-7">
                  <h2 className={title}>The rules behind every suggestion</h2>
                  <dl className="mt-7 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
                    {RULES.map(({ rule, why }) => (
                      <div key={rule} className="border-t border-axis pt-4">
                        <dt className="text-base font-medium tracking-[-0.015em]">{rule}</dt>
                        <dd className="mt-1 text-sm leading-relaxed text-pretty text-muted">{why}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
