"use client";

import { useEffect, useRef, useState } from "react";
import { clock, pct, type Triage } from "./lib/api";
import { heading, shell, Words } from "./ui";

/** One clinician's real day from the backtest, held on screen while it goes from booked, to predicted, to filled. */
export function Story({ clinician, limit }: { clinician: Triage["clinicians"][number]; limit: number }) {
  const { slots } = clinician;
  const added = slots.filter((slot) => slot.double_book);
  const [step, setStep] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  const steps = [
    { tab: "Booked", title: "Start with your schedule.", body: "One export. No patient names." },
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

  /** Extra scroll while the screen is held; 0 on short windows, where nothing is held. */
  const travel = () => {
    const el = track.current;
    return el ? Math.max(0, el.offsetHeight - (el.firstElementChild as HTMLElement).offsetHeight) : 0;
  };
  useEffect(() => {
    const update = () => {
      const length = travel();
      if (!length || !track.current) return;
      const progress = -track.current.getBoundingClientRect().top / length;
      setStep(progress < 0.25 ? 0 : progress < 0.62 ? 1 : 2);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  const go = (i: number) => {
    const length = travel();
    if (!length || !track.current) return setStep(i);
    scrollTo({ top: track.current.getBoundingClientRect().top + scrollY + length * [0.05, 0.42, 0.85][i] });
  };

  return (
    <div ref={track} className="pin-track">
      <div className="pin">
        <div
          className={`${shell} grid w-full items-center gap-x-20 gap-y-5 pt-20 pb-6 lg:grid-cols-[1fr_1.25fr] lg:pt-24 lg:pb-10`}
        >
          <div>
            <h2 className={heading}>
              <Words>Three steps to a fuller day</Words>
            </h2>
            <ol className="mt-4 grid lg:mt-8">
              {steps.map((item, i) => (
                <li
                  key={item.tab}
                  className={`col-start-1 row-start-1 transition-opacity duration-500 lg:row-start-auto lg:border-l-2 lg:pl-6 ${step === i ? "lg:border-accent" : "max-lg:pointer-events-none max-lg:opacity-0 lg:border-line"}`}
                >
                  <button
                    type="button"
                    aria-current={step === i ? "step" : undefined}
                    onClick={() => go(i)}
                    className={`text-left text-lg font-[450] tracking-[-0.03em] transition-colors duration-500 lg:py-3 ${step === i ? "" : "text-muted hover:text-ink"}`}
                  >
                    {item.title}
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${step === i ? "grid-rows-[1fr]" : "grid-rows-[1fr] lg:grid-rows-[0fr] lg:opacity-0"}`}
                  >
                    <p className="max-w-sm overflow-hidden leading-relaxed text-pretty text-muted">
                      <span className="block pt-1 lg:pt-0 lg:pb-4">{item.body}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="lift rounded-2xl bg-page p-4 sm:p-6">
            <div className="grid grid-cols-3 gap-4 text-sm">
              {steps.map(({ tab }, i) => (
                <button
                  key={tab}
                  type="button"
                  aria-current={step === i ? "step" : undefined}
                  onClick={() => go(i)}
                  className={`border-t-2 pt-2 pb-1 text-left transition-colors duration-500 ${step >= i ? "border-accent" : "border-line"} ${step === i ? "font-medium" : "text-muted hover:text-ink"}`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <ul className="mt-2 text-[0.8125rem] tabular-nums sm:mt-3 sm:text-sm">
              {slots.map((slot, i) => {
                const delay = { transitionDelay: `${i * 45}ms` };
                const filled = step === 2 && slot.double_book;
                return (
                  <li key={slot.appointment_id} className="flex h-[1.9rem] items-center gap-2 sm:h-[2.3rem] sm:gap-4">
                    <span className="w-[3.75rem] shrink-0 whitespace-nowrap text-muted sm:w-16">
                      {clock(slot.start_time)}
                    </span>
                    <span className="relative flex h-[1.65rem] flex-1 overflow-hidden rounded-[4px] sm:h-8">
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
                        <span className="ml-1 flex h-full items-center rounded-[4px] bg-accent px-2 font-medium whitespace-nowrap text-page sm:px-3">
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
            <p className="mt-2 text-[0.8125rem] text-muted">
              {step
                ? "Chance of a no-show or late cancel."
                : `Clinician ${clinician.clinician_id}, Wednesday, November 12. Synthetic data.`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
