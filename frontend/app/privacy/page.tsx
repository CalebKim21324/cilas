import type { Metadata } from "next";
import { shell, SiteFooter } from "../ui";

export const metadata: Metadata = {
  title: "Privacy | Cilas",
  description: "What this site collects, and what it doesn't.",
};

const POINTS = [
  {
    title: "Patient data",
    body: "There is none. Every appointment, therapist and location on this site is computer-generated.",
  },
  {
    title: "Your numbers",
    body: "What you enter in the calculator or demo stays in your browser. It's never sent or saved.",
  },
  { title: "Tracking", body: "No cookies, no analytics, no ads, no sign-up." },
  {
    title: "Hosting",
    body: "Vercel hosts the site. Like any web host, it may log basic request details such as IP addresses.",
  },
  {
    title: "Please don't send patient data",
    body: "Cilas isn't set up to receive real schedules. That would need a signed privacy agreement first.",
  },
];

export default function Privacy() {
  return (
    <>
      <main className={`${shell} grid gap-x-20 gap-y-10 pt-32 pb-20 sm:pt-36 sm:pb-28 lg:grid-cols-[1fr_1.5fr]`}>
        <div>
          <h1 className="text-[clamp(2.125rem,3.9vw,3.25rem)] leading-[1.05] font-[450] tracking-[-0.05em]">Privacy</h1>
          <p className="mt-4 max-w-xs text-pretty text-muted">
            The short version: this site collects nothing about you.
          </p>
        </div>
        <dl className="border-b border-line">
          {POINTS.map(({ title, body }) => (
            <div key={title} className="border-t border-line py-5">
              <dt className="text-lg font-[450] tracking-[-0.03em]">{title}</dt>
              <dd className="mt-1.5 max-w-xl leading-relaxed text-pretty text-muted">{body}</dd>
            </div>
          ))}
        </dl>
      </main>
      <SiteFooter />
    </>
  );
}
