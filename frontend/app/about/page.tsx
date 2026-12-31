import type { Metadata } from "next";
import { heading, shell, SiteFooter, textLink } from "../ui";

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
        <section className="night">
          <div className={`${shell} pt-36 pb-16 sm:pt-44 sm:pb-24`}>
            <h1 className="settle max-w-4xl text-[clamp(2.25rem,4.4vw,3.75rem)] leading-[1.03] font-[450] tracking-[-0.05em] text-balance">
              Clinics can&apos;t stop every <span className="whitespace-nowrap">no-show</span>. They can plan for them.
            </h1>
            <p className="mt-7 max-w-xl leading-relaxed text-pretty text-muted sm:text-lg">
              Cilas is built to help physical therapy clinics see more patients while keeping overtime risk low.
            </p>
          </div>
        </section>

        <div className="aspect-[4/3] overflow-clip sm:aspect-[21/9]">
          <img
            src="/media/table.jpg"
            alt="A therapist treats a patient on a treatment table"
            className="ease-back h-full w-full object-cover object-[50%_35%]"
          />
        </div>

        <section className={`${shell} py-20 sm:py-28`}>
          <h2 className={`${heading} sharpen`}>What we stand for</h2>
          <div className="mt-12 grid gap-x-12 gap-y-10 sm:mt-16 md:grid-cols-3">
            {BELIEFS.map(({ title, body }) => (
              <div key={title} className="border-t border-ink pt-5">
                <h3 className="text-lg font-[450] tracking-[-0.03em] sm:text-xl">{title}</h3>
                <p className="mt-3 max-w-xs leading-relaxed text-pretty text-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-surface">
          <div className={`${shell} grid gap-x-20 gap-y-12 py-20 sm:py-28 lg:grid-cols-[1fr_1.35fr]`}>
            <h2 className={`${heading} sharpen`}>Where Cilas is today</h2>
            <dl className="border-b border-line">
              {FACTS.map(({ title, body }) => (
                <div key={title} className="grid gap-x-8 gap-y-1 border-t border-line py-6 sm:grid-cols-[9rem_1fr]">
                  <dt className="font-medium">{title}</dt>
                  <dd className="leading-relaxed text-pretty text-muted">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className={`${shell} grid gap-x-20 gap-y-12 py-20 sm:py-28 lg:grid-cols-[1fr_1.35fr]`}>
          <h2 className={`${heading} sharpen`}>Who&apos;s building it</h2>
          <div className="grid items-end gap-x-10 gap-y-8 sm:grid-cols-[18rem_1fr]">
            <figure className="portrait relative aspect-[4/5] lift max-w-72 overflow-clip rounded-2xl">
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
