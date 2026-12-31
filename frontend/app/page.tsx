import Link from "next/link";
import { DayStrip } from "./day-strip";
import { pct, usd } from "./lib/api";
import { loadResults, type Results } from "./lib/results";
import saved from "./lib/saved-results.json";
import { RoiTeaser } from "./roi-teaser";
import { Steps } from "./steps";
import { Figure, heading, shell, SiteFooter, SiteHeader, SyntheticBadge, textLink } from "./ui";

export const dynamic = "force-dynamic"; // read the backtest on each request, never at build time

const REASONS = [
  {
    title: "Forecast, don't just nudge",
    body: "Reminders can't tell you which slots will open up. Cilas scores every slot 48 hours out.",
  },
  {
    title: "No EHR integration needed",
    body: "It runs on zero-PHI operational metadata. No names, dates of birth or phone numbers.",
  },
  {
    id: "math",
    title: "Mathematically bounded risk",
    body: "Every recommendation keeps predicted overtime risk under 10% for each clinician's day, holds the predicted risk of running 90+ minutes behind to 5%, and never double-books back to back.",
  },
];

/** The whole backtest as a picture. Drawn from the results by scripts/save_results.py. */
function Field() {
  const { slots, added, clinicians, days } = saved.field;
  const count = (n: number) => n.toLocaleString("en-US");
  const image = "absolute inset-y-0 left-0 h-full w-full min-w-[1100px] max-w-none";
  return (
    <figure>
      <div
        className="relative h-[22rem] overflow-hidden sm:h-[28rem]"
        role="img"
        aria-label={`${count(slots)} booked slots drawn as tiles, with ${count(added)} double-books in blue`}
      >
        <img src="/field-booked.svg" alt="" className={image} />
        <img src="/field-added.svg" alt="" className={`${image} fill-in`} />
      </div>
      <figcaption className={`${shell} flex flex-wrap justify-between gap-x-10 gap-y-2 py-6 text-sm text-muted`}>
        <span>
          Every booked slot in a synthetic backtest: {count(slots)} slots, {clinicians} clinicians, {days} days.
        </span>
        <span className="flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-[2px] bg-accent" aria-hidden />
          {count(added)} recommended double-books
        </span>
      </figcaption>
    </figure>
  );
}

function Preview({ live, summary, clinicians }: Results) {
  return (
    <figure className="rounded-xl bg-surface p-5 sm:p-8">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-lg font-medium tracking-[-0.02em]">Wednesday, November 12</span>
        <SyntheticBadge>Synthetic data backtest</SyntheticBadge>
      </figcaption>
      <div className="mt-7">
        <DayStrip clinicians={clinicians} />
      </div>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Each block is a booked slot. The darker it is, the likelier a no-show or late cancel. Blue marks a follow-up
        cleared to double-book.
      </p>
      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-line pt-7 lg:grid-cols-4">
        <Figure value={summary.completed_visits.toLocaleString("en-US")} label="Recovered visits" />
        <Figure value={usd(summary.completed_visits * summary.default_visit_value)} label="Gross recovered revenue" />
        <Figure value={pct(summary.overtime_rate)} label="Realized overtime" />
        <Figure value={pct(summary.behind_90_rate)} label="Ever 90+ min behind" />
      </dl>
      <p className="mt-7 max-w-3xl text-sm text-pretty text-muted">
        Two months of held-out days, at {usd(summary.default_visit_value)} per visit before costs. Overtime and delays
        are measured on double-booked clinician-days. Shorter delays are common: on {pct(summary.behind_45_rate)} of
        those days, the clinician ran 45+ minutes behind at some point.
        {!live && " Showing saved results."}
      </p>
    </figure>
  );
}

export default async function Landing() {
  const results = await loadResults();
  const { summary, clinicians } = results;
  const example = clinicians.find((c) => c.clinician_id === "C06") ?? clinicians[0];
  return (
    <>
      <SiteHeader />
      <main>
        <section className="night overflow-hidden">
          <div className={`${shell} pt-14 pb-14 sm:pt-20 sm:pb-16`}>
            <p className="text-muted">Built for multi-location Physical Therapy</p>
            <h1 className="mt-5 text-[clamp(2.625rem,5.7vw,4.75rem)] leading-[1.02] font-[450] tracking-[-0.05em]">
              <span className="block text-balance">Fill the holes in your schedule. </span>
              <span className="block text-balance">Without burning out your clinicians.</span>
            </h1>
            <div className="mt-8 grid items-end gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,40rem)_1fr]">
              <p className="text-lg leading-relaxed text-pretty text-muted">
                Dynamic capacity and no-show intelligence for outpatient clinics. No EHR integration needed. Forecast
                risk 48 hours out and safely <span className="whitespace-nowrap">double-book</span>{" "}
                <span className="whitespace-nowrap">follow-up</span> slots, with predicted overtime risk under 10%.
              </p>
              <div className="flex flex-wrap items-center gap-x-7 gap-y-4 lg:justify-end">
                <Link
                  href="/demo"
                  className="rounded-md bg-ink px-5 py-3 font-medium text-page transition-colors hover:bg-accent"
                >
                  Launch Interactive Demo
                </Link>
                <a href="#how-it-works" className={textLink}>
                  How it works
                </a>
              </div>
            </div>
          </div>
          <Field />
        </section>

        <section className={`${shell} pt-24 sm:pt-36`}>
          <div className="grid items-end gap-x-16 gap-y-4 lg:grid-cols-2">
            <h2 className={heading}>Now look at one day</h2>
            <p className="max-w-lg leading-relaxed text-pretty text-muted lg:justify-self-end">
              Three clinicians from the same backtest. Open gaps and likely no-shows create slack, and Cilas only
              double-books where there should be enough of it.
            </p>
          </div>
          <div className="mt-10 sm:mt-14">
            <Preview {...results} />
          </div>
        </section>

        <section className={`${shell} grid gap-x-16 gap-y-12 py-24 sm:py-36 lg:grid-cols-[1fr_1.6fr]`}>
          <h2 className={heading}>Why reminders aren&apos;t enough</h2>
          <div>
            {REASONS.map((reason, i) => (
              <div
                key={reason.title}
                id={reason.id}
                className={`grid scroll-mt-24 gap-x-10 gap-y-2 sm:grid-cols-[1fr_1.5fr] ${i ? "mt-8 border-t border-line pt-8" : "lg:pt-2.5"}`}
              >
                <h3 className="text-lg font-medium tracking-[-0.02em]">{reason.title}</h3>
                <p className="leading-relaxed text-pretty text-muted">{reason.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-16 bg-surface">
          <div className={`${shell} py-24 sm:py-36`}>
            <h2 className={heading}>How it works</h2>
            <p className="mt-4 max-w-lg leading-relaxed text-pretty text-muted">
              The same day for clinician {example.clinician_id}, from raw export to a decision.
            </p>
            <div className="mt-14 sm:mt-20">
              <Steps clinician={example} limit={summary.max_overtime_risk} />
            </div>
          </div>
        </section>

        <section className="blue">
          <div className={`${shell} py-24 sm:py-36`}>
            <RoiTeaser visits={summary.completed_visits} defaultValue={summary.default_visit_value} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
