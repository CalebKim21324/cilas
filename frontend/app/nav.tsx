"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "./ui";

const PRODUCT = [
  {
    href: "/#how-it-works",
    label: "How it works",
    note: "Forecast, call, fill",
    icon: "M2 4h7M2 8h12M2 12h4M12 2v4M9 10v4",
  },
  {
    href: "/#list",
    label: "The call list",
    note: "Log an answer, get a next step",
    icon: "M5.8 2.5L4 2.8C3 3 2.4 3.9 2.6 4.9c.8 4.3 4.2 7.7 8.5 8.5 1 .2 1.9-.4 2.1-1.4l.3-1.8-3-1.5-1.4 1.4c-1.4-.7-2.5-1.8-3.2-3.2l1.4-1.4z",
  },
  {
    href: "/#both",
    label: "If both show up",
    note: "Play out a real day",
    icon: "M5.5 7.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM1 13.5c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4M10.5 2.7a2.5 2.5 0 010 4.6M12 9.8c1.8.5 3 1.8 3 3.7",
  },
  {
    href: "/#why",
    label: "Why double-book last",
    note: "What our tests showed",
    icon: "M2 14h12M3.5 11V3M8 11V6M12.5 11V9",
  },
  {
    href: "/#math",
    label: "Safety limits",
    note: "What Cilas won't suggest",
    icon: "M8 1.5l5.5 2v4c0 3.4-2.3 5.8-5.5 7-3.2-1.2-5.5-3.6-5.5-7v-4zM5.7 8l1.7 1.7 3-3.2",
  },
  {
    href: "/#questions",
    label: "Questions",
    note: "Data, reminders, accuracy",
    icon: "M2 3h12v8.5H8.5L5 14.5v-3H2zM5 6.2h6M5 8.6h3.5",
  },
];
const LINKS = [
  { href: "/#results", label: "Results" },
  { href: "/#cost", label: "Calculator" },
  { href: "/about", label: "About" },
];

/** Floating glass bar that opens downward into its own menu. Marks the section or page you're on. */
export function SiteHeader() {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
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
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const outside = (e: Event) => nav.current?.contains(e.target as Node) || setOpen(false);
    addEventListener("keydown", key);
    addEventListener("pointerdown", outside);
    addEventListener("focusin", outside);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", outside);
      removeEventListener("focusin", outside);
    };
  }, [open]);

  const isActive = (href: string) => href === path || href === section;
  const link = (href: string) => ({
    href,
    onClick: () => setOpen(false),
    "aria-current": isActive(href) ? (href === path ? ("page" as const) : ("location" as const)) : undefined,
  });
  const top = (active: boolean) =>
    `rounded-lg px-3 py-2 transition-colors duration-300 hover:text-ink ${active ? "bg-ink/10 text-ink" : "text-ink/75"}`;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-20 px-3 sm:top-4">
      <nav
        ref={nav}
        aria-label="Main"
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        className={`glass pointer-events-auto mx-auto max-w-md rounded-2xl p-1.5 text-sm tracking-[-0.01em] ring-1 ring-ink/10 md:w-fit md:max-w-none ${open ? "glass-open" : ""}`}
      >
        <div className="flex items-center">
          <Wordmark className="px-3 text-[1.0625rem]" />
          <div className="mr-5 ml-6 hidden items-center gap-0.5 md:flex">
            <button
              type="button"
              aria-expanded={open}
              aria-controls="menu"
              onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
              onClick={(e) => setOpen((e.detail > 0 && matchMedia("(hover: hover)").matches) || !open)}
              className={`flex items-center gap-1.5 ${top(open || PRODUCT.some(({ href }) => isActive(href)))}`}
            >
              Product
              <svg
                viewBox="0 0 10 10"
                className={`h-2.5 w-2.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M2 3.5l3 3 3-3" />
              </svg>
            </button>
            {LINKS.map(({ href, label }) => (
              <Link key={href} {...link(href)} className={top(isActive(href))}>
                {label}
              </Link>
            ))}
          </div>
          <Link
            href="/demo"
            aria-current={path === "/demo" ? "page" : undefined}
            className={`ml-auto rounded-[10px] px-3.5 py-2 font-medium md:ml-0 ${path === "/demo" ? "bg-ink/10 text-ink" : "cta"}`}
          >
            {path === "/demo" ? "Live demo" : "Try the demo"}
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
            className="ml-1 grid h-9 w-9 place-items-center rounded-[10px] text-ink hover:bg-ink/10 md:hidden"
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
          className={`grid w-0 min-w-full transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="overflow-hidden">
            <div className="mt-1.5 grid gap-0.5 border-t border-ink/10 pt-1.5 md:grid-cols-2">
              {PRODUCT.map(({ href, label, note, icon }) => (
                <Link
                  key={href}
                  {...link(href)}
                  className={`group flex items-center gap-3 rounded-[10px] p-2.5 transition-colors duration-200 hover:bg-ink/8 ${isActive(href) ? "bg-ink/8" : ""}`}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink/8 transition-colors duration-200 group-hover:bg-accent group-hover:text-page">
                    <svg
                      viewBox="0 0 16 16"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d={icon} />
                    </svg>
                  </span>
                  <span>
                    <span className="block font-medium">{label}</span>
                    <span className="block text-[0.8125rem] text-muted">{note}</span>
                  </span>
                </Link>
              ))}
            </div>
            <div className="mt-1.5 flex border-t border-ink/10 pt-1.5 md:hidden">
              {LINKS.map(({ href, label }) => (
                <Link key={href} {...link(href)} className={`flex-1 py-3 text-center ${top(isActive(href))}`}>
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
