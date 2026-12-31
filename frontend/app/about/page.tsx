import type { Metadata } from "next";
import { pct } from "../lib/api";
import saved from "../lib/saved-results.json";
import { DemoButton, heading, shell, SiteFooter, Words } from "../ui";

export const metadata: Metadata = {
  title: "About | Cilas",
  description: "Why Cilas exists, what it stands for, and where it is today.",
};

const { summary, field } = saved;
const LIMIT = summary.max_overtime_risk;
const RISKS = [
  { label: "Predicted", rate: summary.overtime_predicted },
  { label: "Happened", rate: summary.overtime_rate },
];

const SEES = ["Appointment time", "Visit type", "Past attendance", "Scrambled ID"];
const NEVER = ["Name", "Date of birth", "Phone number"];

const STATUS = [
  {
    state: "Built",
    title: "A two-day forecast",
    body: "Scores each appointment 48 hours out, then checks the whole day.",
    done: true,
  },
  {
    state: "Tested",
    title: "Two months of schedules",
    body: `${field.slots.toLocaleString("en-US")} computer-generated appointments it had never seen.`,
    done: true,
  },
  {
    state: "Changed",
    title: "Calls before double-books",
    body: "Our first version left therapists behind on most days. So calls now come first, and double-booking last.",
    done: true,
  },
  {
    state: "Not yet",
    title: "A real clinic",
    body: "No clinic has used Cilas. That's the test that counts.",
    done: false,
  },
];

const PROFILES = [
  { href: "https://kimcaleb.com", label: "Portfolio", where: "kimcaleb.com" },
  { href: "https://www.linkedin.com/in/caleb-kim04/", label: "LinkedIn", where: "caleb-kim04" },
  { href: "https://github.com/CalebKim21324", label: "GitHub", where: "CalebKim21324" },
];

const tile = "flex flex-col rounded-2xl p-5 sm:p-7";
const tileTitle = "text-lg font-[450] tracking-[-0.03em] sm:text-xl";

export default function About() {
  return (
    <>
      <main>
        <section className={`${shell} pt-32 sm:pt-36`}>
          <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-[2.7fr_1fr]">
            <h1 className="settle text-[clamp(2.125rem,3.9vw,3.25rem)] leading-[1.03] font-[450] tracking-[-0.055em]">
              <span className="block">
                Clinics can&apos;t stop every <span className="whitespace-nowrap">no-show</span>.{" "}
              </span>
              <span className="block">They can plan for them.</span>
            </h1>
            <p className="max-w-sm text-base leading-relaxed text-pretty text-muted lg:pb-1.5">
              Cilas is a working prototype that shows physical therapy clinics who to call, two days before a likely
              no-show.
            </p>
          </div>
          <div className="mt-10 grid h-[17rem] grid-rows-1 grid-cols-[1fr_2.1fr] gap-3 sm:h-[24rem] sm:gap-4 lg:h-[min(27rem,48svh)]">
            <div className="overflow-clip rounded-2xl">
              <img
                src="/media/stretch.jpg"
                alt="A therapist stretches a patient's leg on a treatment table"
                className="ease-back h-full w-full object-cover object-[50%_38%]"
              />
            </div>
            <div className="overflow-clip rounded-2xl">
              <img
                src="/media/band.jpg"
                alt="A patient pulls an exercise band while a therapist guides her arm"
                className="ease-back h-full w-full object-cover object-[50%_35%]"
              />
            </div>
          </div>
        </section>

        <section className={`${shell} py-20 sm:py-28`}>
          <p className="mx-auto max-w-4xl text-[clamp(1.5rem,2.9vw,2.375rem)] leading-[1.25] font-[450] tracking-[-0.04em] text-pretty">
            <Words>
              Leave the gap and the hour is lost. Double-book on a hunch and a therapist may stay late. Cilas looks for
              a better option first: a phone call, two days early.
            </Words>
          </p>
        </section>

        <section className="bg-surface">
          <div className={`${shell} py-16 sm:py-20`}>
            <h2 className={heading}>
              <Words>What we stand for</Words>
            </h2>
            <div className="mt-8 grid gap-3 sm:gap-4 lg:grid-cols-3">
              <article className={`night glow ${tile}`}>
                <h3 className={tileTitle}>Limits come first</h3>
                <p className="mt-2 leading-relaxed text-pretty text-muted">
                  If the day&apos;s overtime risk would reach {pct(LIMIT, 0)}, Cilas won&apos;t suggest the booking.
                </p>
                <div className="mt-auto pt-9">
                  <div className="relative space-y-3 pt-6 text-sm tabular-nums">
                    <div className="absolute inset-y-0 right-14 left-20" aria-hidden>
                      <div className="absolute inset-y-0 left-[80%] border-l border-dashed border-ink/50">
                        <span className="absolute -top-0.5 right-2 text-[0.8125rem] whitespace-nowrap text-muted">
                          {pct(LIMIT, 0)} limit
                        </span>
                      </div>
                    </div>
                    {RISKS.map(({ label, rate }) => (
                      <div key={label} className="flex items-center">
                        <span className="w-20 text-muted">{label}</span>
                        <span className="h-2 flex-1 rounded-full bg-ink/10">
                          <span
                            className="block h-full rounded-full bg-accent"
                            style={{ width: pct((rate / LIMIT) * 0.8) }}
                          />
                        </span>
                        <span className="w-14 text-right">{pct(rate)}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-5 text-[0.8125rem] text-muted">Share of double-booked days ending in overtime</p>
                </div>
              </article>

              <article className={`paper lift ${tile}`}>
                <h3 className={tileTitle}>Less data is better</h3>
                <p className="mt-2 leading-relaxed text-pretty text-muted">
                  A schedule is enough. We never need to know who the patient is.
                </p>
                <div className="mt-auto grid grid-cols-2 gap-x-6 pt-9 text-sm">
                  {[
                    { label: "Cilas uses", items: SEES, used: true },
                    { label: "Never asks for", items: NEVER, used: false },
                  ].map(({ label, items, used }) => (
                    <div key={label}>
                      <h4 className="text-[0.8125rem] text-muted">{label}</h4>
                      <ul className="mt-2">
                        {items.map((item) => (
                          <li
                            key={item}
                            className={`border-t border-line py-2 ${used ? "" : "text-muted line-through decoration-axis"}`}
                          >
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </article>

              <article className={`tint ${tile}`}>
                <h3 className={tileTitle}>Show the misses too</h3>
                <p className="mt-2 leading-relaxed text-pretty text-muted">
                  Double-booking has a cost. We publish the delays next to the revenue.
                </p>
                <div className="mt-auto pt-9">
                  <div className="text-5xl leading-none font-[450] tracking-[-0.055em] tabular-nums">
                    {pct(summary.behind_45_rate)}
                  </div>
                  <p className="mt-3 text-sm text-pretty text-muted">
                    of double-booked days ran 45 minutes or more behind at some point
                  </p>
                  <div className="mt-5 h-2 overflow-hidden rounded-full bg-page brightness-90" aria-hidden>
                    <div className="h-full rounded-full bg-accent" style={{ width: pct(summary.behind_45_rate) }} />
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className={`${shell} py-16 sm:py-20`}>
          <h2 className={heading}>
            <Words>Where Cilas is today</Words>
          </h2>
          <ol className="mt-10 grid md:grid-cols-4">
            {STATUS.map(({ state, title, body, done }) => (
              <li
                key={title}
                className={`relative border-l pb-9 pl-7 last:pb-0 md:border-t md:border-l-0 md:pt-7 md:pr-10 md:pb-0 md:pl-0 ${done ? "border-accent" : "border-dashed border-axis"}`}
              >
                <span
                  className={`absolute top-1 -left-[7px] h-[13px] w-[13px] rounded-full border-2 md:-top-[7px] md:left-0 ${done ? "border-accent bg-accent" : "border-axis bg-page"}`}
                  aria-hidden
                />
                <span className="text-sm text-muted">{state}</span>
                <h3 className={`mt-1 ${tileTitle}`}>{title}</h3>
                <p className="mt-2 max-w-xs leading-relaxed text-pretty text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="tint">
          <div className={`${shell} grid items-start gap-x-14 gap-y-7 py-16 sm:py-20 md:grid-cols-[11rem_1fr]`}>
            <div className="portrait lift aspect-[4/5] w-36 md:w-44 overflow-clip rounded-2xl">
              <img src="/media/caleb.jpg" alt="Caleb Kim" className="h-full w-full object-cover object-top" />
            </div>
            <div>
              <h2 className={heading}>
                <Words>Built by Caleb Kim</Words>
              </h2>
              <p className="mt-2 text-muted">Founder &amp; Engineer</p>
              <p className="mt-4 max-w-lg leading-relaxed text-pretty">
                Caleb directed the product, its limits and its design. AI tools wrote most of the code and copy.
              </p>
              <ul className="mt-7 max-w-lg border-b border-line">
                {PROFILES.map(({ href, label, where }) => (
                  <li key={href} className="border-t border-line">
                    <a href={href} className="group flex items-center gap-4 py-3.5">
                      <span className="font-medium">{label}</span>
                      <span className="ml-auto text-sm text-muted transition-colors group-hover:text-ink">{where}</span>
                      <svg
                        viewBox="0 0 14 14"
                        className="h-3 w-3 text-muted transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M3 11l8-8M4.5 3H11v6.5" />
                      </svg>
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <DemoButton />
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
