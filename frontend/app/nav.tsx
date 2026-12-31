"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Wordmark } from "./ui";

const LINKS = [
  { href: "/#how-it-works", label: "How it works", icon: "M2 4h7M2 8h12M2 12h4M12 2v4M9 10v4" },
  {
    href: "/#math",
    label: "Safety",
    icon: "M8 1.5l5.5 2v4c0 3.4-2.3 5.8-5.5 7-3.2-1.2-5.5-3.6-5.5-7v-4zM5.7 8l1.7 1.7 3-3.2",
  },
  { href: "/#results", label: "Results", icon: "M2 14h12M4 11V8M8 11V3M12 11V6" },
  { href: "/about", label: "About", icon: "M8 7.5v3.5M8 5v.01M8 14.5a6.5 6.5 0 100-13 6.5 6.5 0 000 13z" },
];

/** Floating glass bar. Marks the section or page you're on. */
export function SiteHeader() {
  const path = usePathname();
  const [section, setSection] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setSection("");
    setOpen(false);
    if (path !== "/") return;
    const update = () => {
      const middle = innerHeight / 2;
      const current = [...document.querySelectorAll("main > section")].find((el) => {
        const box = el.getBoundingClientRect();
        return box.top <= middle && box.bottom > middle;
      });
      setSection(current?.id ? `/#${current.id}` : "");
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  const links = LINKS.map(({ href, label, icon }) => {
    const active = href === path || href === section;
    return (
      <Link
        key={href}
        href={href}
        onClick={() => setOpen(false)}
        aria-current={active ? (href === path ? "page" : "location") : undefined}
        className={`group relative flex items-center gap-2 rounded-lg px-3 py-3 transition-colors duration-300 md:py-2 ${active ? "bg-ink/10 text-ink" : "text-muted hover:bg-ink/5 hover:text-ink"}`}
      >
        <svg
          viewBox="0 0 16 16"
          className={`h-3.5 w-3.5 transition-colors duration-300 ${active ? "text-accent" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d={icon} />
        </svg>
        {label}
        <span
          className={`absolute bottom-0.5 left-1/2 hidden h-0.5 w-4 -translate-x-1/2 rounded-full bg-accent transition-transform duration-300 md:block ${active ? "" : "scale-x-0"}`}
          aria-hidden
        />
      </Link>
    );
  });

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-20 px-3 sm:top-4">
      <nav
        aria-label="Main"
        className="glass pointer-events-auto mx-auto max-w-md rounded-xl border border-ink/12 p-1.5 text-sm md:w-fit md:max-w-none"
      >
        <div className="flex items-center gap-1">
          <Wordmark className="px-2.5 text-[1.0625rem]" />
          <span className="mx-1.5 hidden h-4 w-px bg-ink/15 md:block" aria-hidden />
          <div className="hidden items-center gap-0.5 md:flex">{links}</div>
          <span className="mx-1.5 hidden h-4 w-px bg-ink/15 md:block" aria-hidden />
          <Link
            href="/demo"
            aria-current={path === "/demo" ? "page" : undefined}
            className={`ml-auto rounded-lg px-3.5 py-2 font-medium tracking-[-0.01em] md:ml-0 ${path === "/demo" ? "bg-ink/10 text-ink" : "cta"}`}
          >
            {path === "/demo" ? "Live demo" : "Try the demo"}
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
            className="grid h-9 w-9 place-items-center rounded-lg text-ink hover:bg-ink/10 md:hidden"
          >
            <svg
              viewBox="0 0 16 16"
              className="h-4 w-4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden
            >
              <path d={open ? "M3 3l10 10M13 3L3 13" : "M2 5h12M2 11h12"} />
            </svg>
          </button>
        </div>
        <div
          id="menu"
          inert={!open}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out md:hidden ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="overflow-hidden text-base">
            <div className="mt-1.5 border-t border-ink/12 pt-1.5">{links}</div>
          </div>
        </div>
      </nav>
    </header>
  );
}
