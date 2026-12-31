import type { CSSProperties } from "react";
import { DayStrip } from "./day-strip";
import { HeroVideo } from "./hero-video";
import { clock, pct, usd } from "./lib/api";
import { loadResults } from "./lib/results";
import saved from "./lib/saved-results.json";
import { Reasons } from "./reasons";
import { RoiTeaser } from "./roi-teaser";
import { Story } from "./story";
import { CountUp } from "./tween";
import { DemoButton, Figure, heading, QuietButton, shell, SiteFooter, SyntheticBadge } from "./ui";

export const dynamic = "force-dynamic"; // read the backtest on each request, never at build time

/** The whole backtest as a picture. Drawn from the results by scripts/save_results.py. */
function Field() {
  const { slots, added, clinicians, days } = saved.field;
  const count = (n: number) => n.toLocaleString("en-US");
  const image = "absolute inset-y-0 left-0 h-full w-full min-w-[1100px] max-w-none";
  return (
    <figure>
      <div
        className="stage"
        role="img"
        aria-label={`${count(slots)} booked slots drawn as tiles, with ${count(added)} suggested second patients highlighted`}
      >
        <div className="plane relative h-[18rem] overflow-clip sm:h-[26rem]">
          <img src="/field-booked.svg" alt="" className={image} />
          <div className={`${image} field-added fill-in`} />
        </div>
      </div>
      <figcaption className={`${shell} flex flex-wrap justify-between gap-x-10 gap-y-2 py-6 text-sm text-muted`}>
        <span>
          {count(slots)} appointments. {clinicians} therapists. {days} days.
        </span>
        <span className="flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-[2px] bg-accent" aria-hidden />
          {count(added)} second patients suggested
        </span>
      </figcaption>
    </figure>
  );
}

export default async function Landing() {
  const { live, summary, clinicians } = await loadResults();
  const example = clinicians.find((c) => c.clinician_id === "C06") ?? clinicians[0];
  const extra = example.slots.filter((slot) => slot.double_book).at(-1);
  const wait = (ms: number) => ({ "--wait": `${ms}ms` }) as CSSProperties;
  return (
    <>
      <main>
        <section className="night relative flex min-h-svh flex-col justify-end overflow-clip">
          <HeroVideo />
          <div className={`${shell} hero-copy relative w-full pt-28 pb-20 sm:pb-24`}>
            <p className="settle">Built for multi-location Physical Therapy</p>
            <h1
              className="settle mt-4 text-[clamp(2.25rem,4.4vw,3.75rem)] leading-[1.03] font-[450] tracking-[-0.05em]"
              style={wait(120)}
            >
              <span className="block text-balance">Fill the holes in your schedule. </span>
              <span className="block text-balance">Without burning out your clinicians.</span>
            </h1>
            <p className="settle mt-6 max-w-[30rem] leading-relaxed text-pretty sm:text-lg" style={wait(240)}>
              Cilas predicts likely no-shows two days ahead, and shows where a second booking is safe.
            </p>
            <div className="settle mt-8 flex flex-wrap items-center gap-3" style={wait(360)}>
              <DemoButton />
              <QuietButton href="#how-it-works">See how it works</QuietButton>
            </div>
          </div>
        </section>

        <section className="relative z-[1] -mt-7 rounded-t-[1.75rem] bg-page">
          <div className={`${shell} grid items-center gap-x-20 gap-y-12 py-20 sm:py-28 lg:grid-cols-2`}>
            <div>
              <h2 className={`${heading} sharpen`}>
                A no-show is time you can&apos;t get back.{" "}
                <span className="text-muted">The therapist is there. The patient isn&apos;t.</span>
              </h2>
              <p className="mt-5 max-w-md leading-relaxed text-pretty text-muted">
                Leave the gap, or double-book and hope? Cilas replaces the guess with a forecast.
              </p>
            </div>
            <div className="relative">
              <div className="lift aspect-[4/3] overflow-clip rounded-2xl">
                <img
                  src="/media/shoulder.jpg"
                  alt="A therapist works on a patient's shoulder in a sunlit room"
                  className="ease-back h-full w-full object-cover"
                />
              </div>
              {extra && (
                <div className="glass float absolute -bottom-6 left-4 flex items-center gap-4 rounded-xl p-4 pr-6 text-sm sm:-left-8">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent font-medium text-page">+1</span>
                  <span>
                    <span className="block font-medium">Second patient added</span>
                    <span className="text-muted">Wednesday, {clock(extra.start_time)}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-16 bg-surface">
          <div className={`${shell} pt-20 pb-10 sm:pt-28 sm:pb-14`}>
            <h2 className={`${heading} sharpen`}>Three steps to a fuller day</h2>
            <p className="mt-3 max-w-xl leading-relaxed text-pretty text-muted">
              One therapist, {example.slots.length} patients. Who won&apos;t make it?
            </p>
            <div className="mt-10">
              <Story clinician={example} limit={summary.max_overtime_risk} />
            </div>
          </div>
        </section>

        <section className={`${shell} py-20 sm:py-28`}>
          <h2 className={`${heading} sharpen`}>Same day. More patients seen.</h2>
          <p className="mt-3 max-w-xl leading-relaxed text-pretty text-muted">
            Three therapists, one Wednesday. Watch what Cilas adds.
          </p>
          <div className="mt-10">
            <DayStrip
              clinicians={clinicians}
              showRate={summary.completed_visits / saved.field.added}
              visitValue={summary.default_visit_value}
              limit={summary.max_overtime_risk}
            />
          </div>
        </section>

        <section id="math" className={`${shell} scroll-mt-28 pb-20 sm:pb-28`}>
          <h2 className={`${heading} sharpen mb-10 max-w-2xl sm:mb-12`}>Fuller days, with limits.</h2>
          <Reasons slots={example.slots} />
        </section>

        <section id="results" className="night glow relative scroll-mt-16 overflow-clip">
          <div className={`${shell} pt-20 pb-6 sm:pt-28 sm:pb-8`}>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
              <h2 className={`${heading} sharpen max-w-2xl`}>Tested on two months it had never seen.</h2>
              <SyntheticBadge>Synthetic data backtest</SyntheticBadge>
            </div>
            <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 sm:mt-16 lg:grid-cols-4">
              <Figure
                value={<CountUp value={summary.completed_visits} format="count" />}
                label="Recovered visits"
                note="Extra patients seen"
              />
              <Figure
                value={<CountUp value={summary.completed_visits * summary.default_visit_value} format="usd" />}
                label="Gross recovered revenue"
                note={`At ${usd(summary.default_visit_value)} per visit, before costs`}
              />
              <Figure
                value={<CountUp value={summary.overtime_rate} format="pct" />}
                label="Realized overtime"
                note="Of double-booked days"
              />
              <Figure
                value={<CountUp value={summary.behind_90_rate} format="pct" />}
                label="Ever 90+ min behind"
                note="Of double-booked days"
              />
            </dl>
            <p className="mt-10 max-w-4xl text-sm leading-relaxed text-pretty text-muted">
              Shorter delays are common: on {pct(summary.behind_45_rate)} of those days, the clinician ran 45+ minutes
              behind at some point. Real clinics will differ.
              {!live && " Showing saved results."}
            </p>
          </div>
          <Field />
        </section>

        <section className="brand relative overflow-clip">
          <div className="field-ghost absolute inset-0" aria-hidden />
          <div className={`${shell} relative py-20 sm:py-28`}>
            <RoiTeaser visits={summary.completed_visits} defaultValue={summary.default_visit_value} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
