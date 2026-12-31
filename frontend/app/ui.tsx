/** Parts shared by the landing page and the dashboard. */

import Link from "next/link";

export const shell = "mx-auto max-w-[76rem] px-5 sm:px-8";
export const heading = "text-3xl leading-[1.1] font-medium tracking-[-0.035em] text-balance sm:text-[2.75rem]";
export const textLink =
  "font-medium underline decoration-axis decoration-1 underline-offset-[6px] transition-colors hover:decoration-ink";

/** Risk as ink density: the likelier a slot is to open up, the darker it reads. */
export const riskTint = (risk: number) => ({
  backgroundColor: `color-mix(in srgb, var(--ink) ${Math.round(6 + risk * 42)}%, var(--page))`,
});

export function SiteHeader({ demo = false }: { demo?: boolean }) {
  const link = "hidden text-muted transition-colors hover:text-ink sm:block";
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-page">
      <nav aria-label="Main" className={`${shell} flex h-16 items-center justify-between gap-6 text-[0.9375rem]`}>
        <Link href="/" className="text-xl font-medium tracking-[-0.04em]">
          Cilas
        </Link>
        <div className="flex items-center gap-8">
          <Link href="/#how-it-works" className={link}>How it works</Link>
          <Link href="/#math" className={link}>Math</Link>
          {demo ? (
            <span aria-current="page" className="font-medium">Live Demo</span>
          ) : (
            <>
              <Link href="/demo" className={link}>Live Demo</Link>
              <Link href="/demo" className="font-medium transition-colors hover:text-accent">See the engine</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className={`${shell} flex flex-col gap-3 py-10 sm:flex-row sm:items-baseline sm:justify-between text-sm text-muted`}>
        <span className="text-xl font-medium tracking-[-0.04em] text-ink">Cilas</span>
        <span>Synthetic data showcase — V1 MVP</span>
        <Link href="/demo" className="w-fit transition-colors hover:text-ink">Live Demo</Link>
      </div>
    </footer>
  );
}

export function SyntheticBadge({ children }: { children: React.ReactNode }) {
  return <span className="rounded-sm bg-ink px-2 py-1 text-[0.8125rem] leading-none font-medium text-page">{children}</span>;
}

export function Figure({ value, label, note }: { value: string; label: string; note?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1.5 text-3xl font-medium tracking-[-0.035em] tabular-nums sm:text-4xl">{value}</dd>
      {note && <dd className="mt-1.5 text-sm text-pretty text-muted">{note}</dd>}
    </div>
  );
}
