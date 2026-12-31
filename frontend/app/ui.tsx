/** Parts shared by the landing page and the dashboard. */

import Link from "next/link";

export const shell = "mx-auto max-w-[76rem] px-5 sm:px-8";
export const heading = "text-3xl leading-[1.1] font-[450] tracking-[-0.04em] text-balance sm:text-[2.75rem]";
export const textLink =
  "font-medium underline decoration-axis decoration-1 underline-offset-[6px] transition-colors hover:decoration-ink";

/** Risk as ink density: the likelier a slot is to open up, the darker it reads. */
export const riskTint = (risk: number) => ({
  backgroundColor: `color-mix(in srgb, var(--ink) ${Math.round(6 + risk * 42)}%, var(--page))`,
});

/** Three slots, the middle one filled. */
function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-xl font-medium tracking-[-0.04em] text-ink">
      <svg viewBox="0 0 18 16" className="h-4 w-[18px]" aria-hidden>
        <path fill="currentColor" d="M0 0h4.5v16H0zM13.5 0H18v16h-4.5z" />
        <path className="fill-accent" d="M6.75 0h4.5v16h-4.5z" />
      </svg>
      Cilas
    </Link>
  );
}

export function SiteHeader({ demo = false }: { demo?: boolean }) {
  const link = "hidden text-muted transition-colors hover:text-ink sm:block";
  return (
    <header className="night sticky top-0 z-10">
      <nav aria-label="Main" className={`${shell} flex h-16 items-center justify-between gap-6 text-[0.9375rem]`}>
        <Wordmark />
        <div className="flex items-center gap-8">
          <Link href="/#how-it-works" className={link}>
            How it works
          </Link>
          <Link href="/#math" className={link}>
            Math
          </Link>
          {demo ? (
            <span aria-current="page" className="font-medium">
              Live Demo
            </span>
          ) : (
            <>
              <Link href="/demo" className={link}>
                Live Demo
              </Link>
              <Link href="/demo" className="font-medium transition-colors hover:text-accent">
                See the engine
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="night">
      <div
        className={`${shell} flex flex-col gap-4 py-12 sm:flex-row sm:items-center sm:justify-between text-sm text-muted`}
      >
        <Wordmark />
        <span>Synthetic data showcase — V1 MVP</span>
        <Link href="/demo" className="w-fit transition-colors hover:text-ink">
          Live Demo
        </Link>
      </div>
    </footer>
  );
}

export function SyntheticBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-sm bg-ink px-2 py-1 text-[0.8125rem] leading-none font-medium text-page">{children}</span>
  );
}

export function Figure({ value, label, note }: { value: string; label: string; note?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1.5 text-3xl font-[450] tracking-[-0.04em] tabular-nums sm:text-4xl">{value}</dd>
      {note && <dd className="mt-1.5 text-sm text-pretty text-muted">{note}</dd>}
    </div>
  );
}
