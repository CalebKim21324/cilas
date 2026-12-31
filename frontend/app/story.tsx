"use client";

import { useEffect, useRef, useState } from "react";
import { clock, pct, type Triage } from "./lib/api";

/** One clinician's real day from the backtest. Scrolling moves it from booked, to predicted, to filled. */
export function Story({ clinician, limit }: { clinician: Triage["clinicians"][number]; limit: number }) {
  const { slots } = clinician;
  const added = slots.filter((slot) => slot.double_book);
  const [step, setStep] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    // On phones the schedule sits above the text, so a step starts lower on the screen.
    const line = matchMedia("(min-width: 1024px)").matches ? 60 : 85;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setStep(items.current.indexOf(entry.target as HTMLLIElement));
      },
      { rootMargin: `-${line}% 0px -${99 - line}% 0px` },
    );
    items.current.forEach((item) => item && observer.observe(item));
    return () => observer.disconnect();
  }, []);

  const steps = [
    {
      tab: "Booked",
      title: "Start with your schedule.",
      body: "One export. No patient names.",
    },
    {
      tab: "Predicted",
      title: "See who might not come.",
      body: "Every appointment gets a no-show and late-cancel risk, two days out.",
    },
    {
      tab: "Filled",
      title: "Add a patient where it's safe.",
      body: `${added.map((slot) => clock(slot.start_time)).join(" and ")} can take one more. Predicted overtime risk is ${pct(clinician.overtime_after)}, under the ${pct(limit, 0)} limit.`,
    },
  ];

  return (
    <div className="lg:grid lg:grid-cols-[1fr_1.35fr] lg:gap-x-20">
      <div className="sticky top-[4.75rem] z-[1] -mx-5 bg-surface px-5 py-3 sm:mx-0 sm:px-0 lg:top-24 lg:order-2 lg:self-start lg:py-0">
        <div className="lift rounded-2xl bg-page p-4 sm:p-7">
          <div className="grid grid-cols-3 gap-4 text-sm">
            {steps.map(({ tab }, i) => (
              <button
                key={tab}
                type="button"
                aria-current={step === i ? "step" : undefined}
                onClick={() => items.current[i]?.scrollIntoView({ block: "center" })}
                className={`border-t-2 pt-2.5 pb-1 text-left transition-colors duration-500 ${step >= i ? "border-accent" : "border-line"} ${step === i ? "font-medium" : "text-muted hover:text-ink"}`}
              >
                {tab}
              </button>
            ))}
          </div>
          <ul className="mt-3 text-[0.8125rem] tabular-nums sm:mt-4 sm:text-sm">
            {slots.map((slot, i) => {
              const delay = { transitionDelay: `${i * 45}ms` };
              const filled = step === 2 && slot.double_book;
              return (
                <li key={slot.appointment_id} className="flex h-8 items-center gap-2 sm:h-10 sm:gap-4">
                  <span className="w-[3.75rem] shrink-0 whitespace-nowrap text-muted sm:w-16">
                    {clock(slot.start_time)}
                  </span>
                  <span className="relative flex h-7 flex-1 overflow-hidden rounded-[4px] sm:h-8">
                    <span className="relative flex flex-1 items-center overflow-hidden rounded-[4px] bg-surface px-3">
                      <span
                        className="absolute inset-0 origin-left bg-axis transition-transform duration-700 ease-out"
                        style={{ transform: `scaleX(${step ? slot.risk : 0})`, ...delay }}
                        aria-hidden
                      />
                      <span className="relative">Patient {i + 1}</span>
                    </span>
                    <span
                      className={`absolute inset-y-0 right-0 overflow-hidden bg-page transition-[width] duration-700 ease-out ${filled ? "w-1/2" : "w-0"}`}
                      aria-hidden={!filled}
                    >
                      <span className="ml-1 flex h-full items-center rounded-[4px] bg-accent px-2 font-medium whitespace-nowrap sm:px-3 text-page">
                        + 1 patient
                      </span>
                    </span>
                  </span>
                  <span
                    className={`w-9 shrink-0 text-right transition-opacity duration-500 ${step ? "" : "opacity-0"}`}
                    style={delay}
                    aria-hidden={!step}
                  >
                    {pct(slot.risk, 0)}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[0.8125rem] text-muted sm:mt-4 sm:text-sm">
            {step
              ? "Chance of a no-show or late cancel."
              : `Clinician ${clinician.clinician_id}, Wednesday, November 12. Synthetic data.`}
          </p>
        </div>
      </div>
      <ol className="lg:order-1">
        {steps.map((item, i) => (
          <li
            key={item.tab}
            ref={(el) => {
              items.current[i] = el;
            }}
            className={`flex min-h-[15rem] flex-col justify-center py-8 transition-opacity duration-500 lg:min-h-[30rem] ${step === i ? "" : "lg:opacity-35"}`}
          >
            <h3 className="max-w-sm text-xl leading-tight font-[450] tracking-[-0.035em] text-balance sm:text-2xl">
              {item.title}
            </h3>
            <p className="mt-3 max-w-sm leading-relaxed text-pretty text-muted">{item.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
