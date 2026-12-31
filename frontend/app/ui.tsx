/** Parts shared by the landing page and the dashboard. */

import Link from "next/link";
import { type CSSProperties, Fragment } from "react";

export const shell = "mx-auto max-w-[76rem] px-5 sm:px-8";
export const heading = "text-[1.625rem] leading-[1.14] font-[450] tracking-[-0.04em] text-balance sm:text-[2rem]";

/** A heading that comes into focus word by word as it scrolls in. */
export function Words({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="word inline-block" style={{ "--i": i } as CSSProperties}>
        {word}
      </span>
    </Fragment>
  ));
}

/** The one primary action. The arrow leaves and a new one arrives on hover. */
export function DemoButton() {
  const arrow = (
    <svg
      viewBox="0 0 14 14"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 7h10M8 3l4 4-4 4" />
    </svg>
  );
  return (
    <Link
      href="/demo"
      className="cta group inline-flex h-12 items-center gap-5 rounded-xl py-1.5 pr-1.5 pl-5 text-[0.9375rem] font-medium tracking-[-0.015em]"
    >
      Try the demo
      <span className="cta-tile grid h-9 w-9 place-items-center rounded-lg" aria-hidden>
        <span className="w-3.5 overflow-hidden">
          <span className="flex w-[2.375rem] -translate-x-6 gap-2.5 transition-transform duration-500 ease-[cubic-bezier(0.3,0.8,0.2,1)] group-hover:translate-x-0">
            {arrow}
            {arrow}
          </span>
        </span>
      </span>
    </Link>
  );
}

export function QuietButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex h-12 items-center rounded-xl border border-ink/15 bg-ink/8 px-5 text-[0.9375rem] font-medium tracking-[-0.015em] backdrop-blur-md transition-colors duration-300 hover:border-ink/30 hover:bg-ink/14"
    >
      {children}
    </a>
  );
}

/** Risk as ink density: the likelier a slot is to open up, the darker it reads. */
export const riskTint = (risk: number) => ({
  backgroundColor: `color-mix(in srgb, var(--ink) ${Math.round(6 + risk * 42)}%, var(--page))`,
});

/** Three slots, the middle one filled. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`flex items-center gap-[0.34em] rounded-lg font-medium tracking-[-0.045em] text-ink ${className}`}
    >
      <svg viewBox="0 0 18 16" className="h-[0.76em] w-[0.855em]" aria-hidden>
        <path fill="currentColor" d="M0 0h4.5v16H0zM13.5 0H18v16h-4.5z" />
        <path className="fill-accent" d="M6.75 0h4.5v16h-4.5z" />
      </svg>
      Cilas
    </Link>
  );
}

/** Where an interested clinic can get in touch. */
export const CONTACT = "https://www.linkedin.com/in/caleb-kim04/";

const FOOTER = [
  {
    title: "Product",
    links: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#list", label: "The call list" },
      { href: "/#math", label: "Safety limits" },
      { href: "/#results", label: "Results" },
      { href: "/#cost", label: "Calculator" },
      { href: "/#questions", label: "Questions" },
      { href: "/demo", label: "Live demo" },
    ],
  },
  {
    title: "Cilas",
    links: [
      { href: "/about", label: "About" },
      { href: CONTACT, label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "https://github.com/CalebKim21324/cilas", label: "Source code" },
      { href: "https://kimcaleb.com", label: "Portfolio" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="night">
      <div className={`${shell} pt-14 pb-7 sm:pt-16`}>
        <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Wordmark className="w-fit text-2xl" />
            <p className="mt-4 max-w-[17rem] leading-relaxed text-muted">
              No-show forecasting for physical therapy clinics.
            </p>
          </div>
          {FOOTER.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="font-medium">{title}</h2>
              <ul className="mt-3">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className="inline-block py-1.5 text-muted transition-colors hover:text-ink">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap justify-between gap-x-10 gap-y-2 border-t border-line pt-6 text-sm text-muted">
          <span>© 2026 Cilas</span>
          <span>Synthetic data showcase — V1 MVP</span>
        </div>
      </div>
    </footer>
  );
}

export function SyntheticBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-ink/18 px-3 py-1.5 text-[0.8125rem] leading-none">
      <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
      {children}
    </span>
  );
}

export function Figure({ value, label, note }: { value: React.ReactNode; label: string; note?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1.5 text-[1.75rem] font-[450] tracking-[-0.04em] tabular-nums sm:text-3xl">{value}</dd>
      {note && <dd className="mt-1.5 text-sm text-pretty text-muted">{note}</dd>}
    </div>
  );
}
