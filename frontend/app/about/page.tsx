import type { Metadata } from "next";
import { heading, shell, SiteFooter, textLink, Words } from "../ui";

export const metadata: Metadata = {
  title: "About | Cilas",
  description: "Why Cilas exists, what it stands for, and where it is today.",
};

const BELIEFS = [
  { title: "Limits come first", body: "If the overtime risk is too high, Cilas won't suggest the booking." },
  { title: "Less data is better", body: "Times, visit types and scrambled IDs. Never a patient's name." },
  { title: "Show the misses too", body: "We publish the delays next to the revenue." },
];

const FACTS = [
  { title: "Forecast", body: "A machine-learning model scores each appointment 48 hours out." },
  { title: "Safety check", body: "Cilas works out the odds of overtime for the whole day before adding anyone." },
  { title: "Data", body: "Every schedule is computer-generated. No patient records, ever." },
  { title: "Status", body: "Version 1. It works, but no clinic has used it yet." },
];

export default function About() {
  return (
    <>
      <main>
        <section className="night grid min-h-[34rem] [container-type:inline-size] lg:min-h-[82svh] lg:grid-cols-2">
          <div className="flex items-end px-5 pt-32 pb-12 sm:px-8 sm:pb-16 lg:pl-[max(2rem,calc((100cqw-76rem)/2+2rem))]">
            <div>
              <h1 className="settle max-w-xl text-[clamp(2.125rem,3.7vw,3.25rem)] leading-[1.05] font-[450] tracking-[-0.05em] text-balance">
                <span className="block text-balance">
                  Clinics can&apos;t stop every <span className="whitespace-nowrap">no-show</span>.{" "}
                </span>
                <span className="block text-balance">They can plan for them.</span>
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-pretty text-muted">
                Cilas is built to help physical therapy clinics see more patients while keeping overtime risk low.
              </p>
            </div>
          </div>
          <div className="relative min-h-72 overflow-clip">
            <img
              src="/media/table.jpg"
              alt="A therapist treats a patient on a treatment table"
              className="ease-back absolute inset-0 h-full w-full object-cover object-[55%_50%]"
            />
          </div>
        </section>

        <section className="tint">
          <div className={`${shell} py-16 sm:py-20`}>
            <h2 className={heading}>
              <Words>What we stand for</Words>
            </h2>
            <div className="mt-8 grid gap-x-12 gap-y-8 sm:mt-10 md:grid-cols-3">
              {BELIEFS.map(({ title, body }) => (
                <div key={title} className="border-t border-ink pt-5">
                  <h3 className="text-lg font-[450] tracking-[-0.03em] sm:text-xl">{title}</h3>
                  <p className="mt-3 max-w-xs leading-relaxed text-pretty text-muted">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-surface">
          <div className={`${shell} grid gap-x-20 gap-y-12 py-16 sm:py-20 lg:grid-cols-[1fr_1.35fr]`}>
            <h2 className={heading}>
              <Words>Where Cilas is today</Words>
            </h2>
            <dl className="border-b border-line">
              {FACTS.map(({ title, body }) => (
                <div key={title} className="grid gap-x-8 gap-y-1 border-t border-line py-4 sm:grid-cols-[9rem_1fr]">
                  <dt className="font-medium">{title}</dt>
                  <dd className="leading-relaxed text-pretty text-muted">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className={`${shell} grid gap-x-20 gap-y-12 py-16 sm:py-20 lg:grid-cols-[1fr_1.35fr]`}>
          <h2 className={heading}>
            <Words>Who&apos;s building it</Words>
          </h2>
          <div className="grid items-end gap-x-10 gap-y-8 sm:grid-cols-[15rem_1fr]">
            <figure className="portrait relative aspect-[4/5] lift max-w-60 overflow-clip rounded-2xl">
              <img src="/media/caleb.jpg" alt="Caleb Kim" className="h-full w-full object-cover object-top" />
              <figcaption className="absolute inset-x-0 bottom-0 p-5">
                <span className="block text-xl font-[450] tracking-[-0.035em]">Caleb Kim</span>
                <span className="mt-1 block text-sm">Founder &amp; Engineer</span>
              </figcaption>
            </figure>
            <div>
              <div className="flex gap-x-6 gap-y-3 sm:flex-col">
                <a href="https://kimcaleb.com" className={textLink}>
                  Portfolio
                </a>
                <a href="https://www.linkedin.com/in/caleb-kim04/" className={textLink}>
                  LinkedIn
                </a>
                <a href="https://github.com/CalebKim21324" className={textLink}>
                  GitHub
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
