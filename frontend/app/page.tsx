import type { CSSProperties } from "react";
import { DayStrip } from "./day-strip";
import { HeroVideo } from "./hero-video";
import { pct, usd } from "./lib/api";
import { loadResults } from "./lib/results";
import saved from "./lib/saved-results.json";
import { Reasons } from "./reasons";
import { RoiTeaser } from "./roi-teaser";
import { Skyline } from "./skyline";
import { Story } from "./story";
import { CountUp } from "./tween";
import { DemoButton, heading, QuietButton, shell, SiteFooter, SyntheticBadge, Words } from "./ui";

export const dynamic = "force-dynamic"; // read the backtest on each request, never at build time

const count = (n: number) => n.toLocaleString("en-US");
const band = `${shell} py-16 sm:py-20`;
const tile = "overflow-clip rounded-2xl p-5 sm:p-6";
const big = "mt-1 text-3xl font-[450] tracking-[-0.045em] tabular-nums";

/** The whole backtest as a picture. Drawn from the results by scripts/save_results.py. */
function Field() {
  const { slots, added, clinicians, days } = saved.field;
  const image = "absolute inset-y-0 left-0 h-full w-full min-w-[640px] max-w-none";
  return (
    <figure className="flex h-full flex-col">
      <div
        className="stage flex-1"
        role="img"
        aria-label={`${count(slots)} booked slots drawn as tiles, with ${count(added)} suggested second patients highlighted`}
      >
        <div className="plane relative h-full min-h-44 overflow-clip">
          <img src="/field-booked.svg" alt="" className={image} />
          <div className={`${image} field-added fill-in`} />
        </div>
      </div>
      <figcaption className="flex flex-wrap justify-between gap-x-8 gap-y-1 px-5 py-4 text-sm text-muted sm:px-6">
        <span>
          {count(slots)} appointments. {clinicians} therapists. {days} days.
        </span>
        <span className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-accent" aria-hidden />
          {count(added)} second patients suggested
        </span>
      </figcaption>
    </figure>
  );
}

function Rate({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted">{label}</span>
        <span className="text-xl font-[450] tracking-[-0.04em] tabular-nums">{pct(value)}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white" aria-hidden>
        <div className="h-full bg-accent" style={{ width: pct(value) }} />
      </div>
    </div>
  );
}

export default async function Landing() {
  const { live, summary, clinicians, day } = await loadResults();
  const example = clinicians.find((c) => c.clinician_id === "C06") ?? clinicians[0];
  const busiest = Math.max(...summary.weekly.map((week) => week.recovered_visits));
  const oneIn = Math.round(1 / summary.overtime_rate);
  const wait = (ms: number) => ({ "--wait": `${ms}ms` }) as CSSProperties;
  return (
    <>
      <main>
        <section className="night relative flex min-h-svh flex-col justify-end overflow-clip">
          <HeroVideo />
          <div
            className={`${shell} hero-copy relative flex w-full items-end justify-between gap-12 pt-28 pb-10 sm:pb-14`}
          >
            <div>
              <p className="settle text-sm">Built for multi-location Physical Therapy</p>
              <h1
                className="settle mt-3 text-[clamp(2.125rem,3.7vw,3.25rem)] leading-[1.05] font-[450] tracking-[-0.05em]"
                style={wait(120)}
              >
                <span className="block text-balance">Fill the holes in your schedule. </span>
                <span className="block text-balance">Without burning out your clinicians.</span>
              </h1>
              <p className="settle mt-4 max-w-[27rem] text-base leading-relaxed text-pretty" style={wait(240)}>
                Cilas predicts likely no-shows two days ahead, and shows where a second booking is safe.
              </p>
              <div className="settle mt-6 flex flex-wrap items-center gap-3" style={wait(360)}>
                <DemoButton />
                <QuietButton href="#how-it-works">See how it works</QuietButton>
              </div>
            </div>
            <a
              href="#results"
              className="paper settle hidden w-72 shrink-0 rounded-xl p-5 text-sm transition-transform duration-300 hover:-translate-y-0.5 lg:block"
              style={wait(480)}
            >
              <span className="block text-muted">Two-month backtest, synthetic data</span>
              <span className="mt-3 grid grid-cols-2 gap-4">
                <span>
                  <span className="block text-2xl font-[450] tracking-[-0.045em]">
                    {count(summary.completed_visits)}
                  </span>
                  extra patients seen
                </span>
                <span>
                  <span className="block text-2xl font-[450] tracking-[-0.045em]">{pct(summary.overtime_rate)}</span>
                  of double-booked days ran over
                </span>
              </span>
            </a>
          </div>
        </section>

        <section className="relative z-[1] overflow-clip bg-page">
          <div className={`${shell} relative z-[1] pt-20 text-center sm:pt-24`}>
            <h2 className={`${heading} mx-auto max-w-[34rem]`}>
              <Words>A no-show is time you can&apos;t get back.</Words>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-pretty text-muted">
              Leave the gap, or double-book and hope? Cilas replaces the guess with a forecast.
            </p>
          </div>
          <div className="mt-10 h-52 sm:-mt-16 sm:h-72">
            <Skyline day={day} />
          </div>
          <div className="border-t border-line">
            <p className={`${shell} flex flex-wrap justify-between gap-x-8 gap-y-1 py-4 text-sm text-muted`}>
              <span>{day.length} appointments, one synthetic Wednesday. Taller means likelier to fall through.</span>
              <span className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-accent" aria-hidden />
                Second patient suggested
              </span>
            </p>
          </div>
        </section>

        <section id="how-it-works" className="bg-surface">
          <Story clinician={example} limit={summary.max_overtime_risk} />
        </section>

        <section className={band}>
          <DayStrip
            clinicians={clinicians}
            showRate={summary.completed_visits / saved.field.added}
            visitValue={summary.default_visit_value}
            limit={summary.max_overtime_risk}
          >
            <div>
              <h2 className={heading}>
                <Words>Same day. More patients seen.</Words>
              </h2>
              <p className="mt-2 text-muted">Three therapists, one Wednesday. Watch what Cilas adds.</p>
            </div>
          </DayStrip>
        </section>

        <section id="math" className="tint scroll-mt-0">
          <div className={band}>
            <div className="mb-8 grid items-end gap-x-16 gap-y-3 md:grid-cols-2">
              <h2 className={heading}>
                <Words>Fuller days, with limits.</Words>
              </h2>
              <p className="max-w-md leading-relaxed text-pretty text-muted md:justify-self-end">
                If the predicted overtime risk is too high, Cilas won&apos;t suggest the booking.
              </p>
            </div>
            <Reasons clinician={example} limit={summary.max_overtime_risk} />
          </div>
        </section>

        <section id="results" className="bg-surface">
          <div className={band}>
            <div className="mb-7 flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
              <h2 className={heading}>
                <Words>Tested on two months it had never seen.</Words>
              </h2>
              <SyntheticBadge>Synthetic data backtest</SyntheticBadge>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className={`brand ${tile} sm:col-span-2 lg:col-span-5`}>
                <RoiTeaser visits={summary.completed_visits} defaultValue={summary.default_visit_value} />
              </div>
              <div className={`paper ${tile} flex flex-col justify-between gap-6 lg:col-span-4`}>
                <div>
                  <div className="text-sm text-muted">Recovered visits</div>
                  <div className={big}>
                    <CountUp value={summary.completed_visits} format="count" />
                  </div>
                </div>
                <div>
                  <div className="flex h-20 items-end gap-1.5" aria-hidden>
                    {summary.weekly.map((week, i) => (
                      <span
                        key={week.week_start}
                        className="bar flex-1 rounded-t-[3px] bg-accent"
                        style={
                          { height: `${(week.recovered_visits / busiest) * 100}%`, "--i": i * 14 } as CSSProperties
                        }
                      />
                    ))}
                  </div>
                  <p className="mt-2.5 text-sm text-muted">Extra patients seen, week by week</p>
                </div>
              </div>
              <div className={`paper ${tile} flex flex-col justify-between gap-6 lg:col-span-3`}>
                <div>
                  <div className="text-sm text-muted">Realized overtime</div>
                  <div className={big}>
                    <CountUp value={summary.overtime_rate} format="pct" />
                  </div>
                  <div className="mt-5 flex max-w-44 flex-wrap gap-1.5" aria-hidden>
                    {Array.from({ length: oneIn }, (_, i) => (
                      <span key={i} className={`h-2.5 w-2.5 rounded-[2px] ${i ? "bg-line" : "bg-ink"}`} />
                    ))}
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-pretty text-muted">
                  About 1 in {oneIn} double-booked days ended in overtime. Each day&apos;s predicted risk was capped at{" "}
                  {pct(summary.max_overtime_risk, 0)}.
                </p>
              </div>
              <div className="night glow overflow-clip rounded-2xl sm:col-span-2 lg:col-span-8">
                <Field />
              </div>
              <div className={`tint ${tile} flex flex-col justify-between gap-5 sm:col-span-2 lg:col-span-4`}>
                <h3 className="text-lg font-[450] tracking-[-0.03em]">Shorter delays are common.</h3>
                <Rate label="Ever 45+ min behind" value={summary.behind_45_rate} />
                <Rate label="Ever 90+ min behind" value={summary.behind_90_rate} />
                <p className="text-[0.8125rem] leading-relaxed text-muted">
                  Share of double-booked days. Real clinics will differ.
                  {!live && " Showing saved results."}
                </p>
              </div>
            </div>
            <p className="sr-only">At {usd(summary.default_visit_value)} per visit, before costs.</p>
          </div>
        </section>

        <section className="relative overflow-clip">
          <div className="field-ghost absolute inset-0" aria-hidden />
          <div className={`${shell} relative py-20 text-center sm:py-24`}>
            <h2 className={heading}>
              <Words>Which slots could you fill?</Words>
            </h2>
            <p className="mx-auto mt-3 mb-7 max-w-sm text-base leading-relaxed text-pretty text-muted">
              Open a synthetic clinic and look through its days.
            </p>
            <DemoButton />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
