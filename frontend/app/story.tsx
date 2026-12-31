"use client";

import { useEffect, useRef, useState } from "react";
import { clock, pct, type Triage } from "./lib/api";
import { type Answer, callList, CALL_RISK, doubleBooks } from "./lib/plan";
import { heading, shell, Words } from "./ui";

/** Answers made up for the story, by how the calls to this day's riskiest patients might go. */
const ANSWERS: { answer: Answer; label: string }[] = [
  { answer: "cancelled", label: "Can't come" },
  { answer: "silent", label: "No answer" },
];

/** One clinician's day from the backtest, held on screen while it goes from forecast, to calls, to filled. */
export function Story({ clinician }: { clinician: Triage["clinicians"][number] }) {
  const { slots } = clinician;
  const calls = callList([clinician]).map(({ slot }) => slot.appointment_id);
  const answerOf = (id: string) => (calls.includes(id) ? (ANSWERS[calls.indexOf(id)]?.answer ?? "coming") : undefined);
  const plan = doubleBooks(clinician, Object.fromEntries(calls.map((id) => [id, answerOf(id)])));
  const [step, setStep] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  const steps = [
    { tab: "Forecast", title: "See who might not come.", body: "Every appointment gets a risk, two days ahead." },
    {
      tab: "Call",
      title: "Call the riskiest first.",
      body: `At ${pct(CALL_RISK, 0)} or more, ask if they're still coming. Here, that's ${calls.length} calls.`,
    },
    {
      tab: "Fill",
      title: "Fill the slots that open.",
      body: 'A "no" two days early is a free slot. Offer it to the waitlist.',
    },
    {
      tab: "Double-book",
      title: "Double-book last.",
      body: `Only when nobody answers, and only within limits. Overtime risk here: ${pct(plan.overtime)}.`,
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
      setStep(progress < 0.2 ? 0 : progress < 0.45 ? 1 : progress < 0.7 ? 2 : 3);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  const go = (i: number) => {
    const length = travel();
    if (!length || !track.current) return setStep(i);
    scrollTo({ top: track.current.getBoundingClientRect().top + scrollY + length * [0.05, 0.32, 0.57, 0.88][i] });
  };

  return (
    <div ref={track} className="pin-track">
      <div className="pin">
        <div
          className={`${shell} grid w-full items-center gap-x-20 gap-y-5 pt-20 pb-6 lg:grid-cols-[1fr_1.25fr] lg:pt-24 lg:pb-10`}
        >
          <div>
            <h2 className={heading}>
              <Words>Call first. Double-book last.</Words>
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
            <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 text-[0.8125rem] whitespace-nowrap sm:grid-cols-4 sm:gap-4 sm:text-sm">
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
                const answer = answerOf(slot.appointment_id);
                const tag =
                  answer === "cancelled" && step >= 2
                    ? { text: "From waitlist", look: "bg-ink text-page" }
                    : plan.ids.includes(slot.appointment_id) && step === 3
                      ? { text: "+ 1 patient", look: "bg-accent text-page" }
                      : answer && step >= 1
                        ? {
                            text:
                              step === 1 ? "Call" : (ANSWERS.find((item) => item.answer === answer)?.label ?? "Coming"),
                            look: "bg-accent/15 text-ink",
                          }
                        : null;
                return (
                  <li key={slot.appointment_id} className="flex h-[1.9rem] items-center gap-2 sm:h-[2.3rem] sm:gap-4">
                    <span className="w-[3.75rem] shrink-0 whitespace-nowrap text-muted sm:w-16">
                      {clock(slot.start_time)}
                    </span>
                    <span className="relative flex h-[1.65rem] flex-1 overflow-hidden rounded-[4px] sm:h-8">
                      <span className="relative flex flex-1 items-center overflow-hidden rounded-[4px] bg-surface px-3">
                        <span
                          className="absolute inset-0 origin-left bg-axis transition-transform duration-700 ease-out"
                          style={{ transform: `scaleX(${slot.risk})`, ...delay }}
                          aria-hidden
                        />
                        <span className="relative">Patient {i + 1}</span>
                      </span>
                      <span
                        className={`absolute inset-y-0 right-0 overflow-hidden bg-page transition-[width] duration-700 ease-out ${tag ? "w-1/2" : "w-0"}`}
                        aria-hidden={!tag}
                      >
                        <span
                          className={`ml-1 flex h-full items-center rounded-[4px] px-2 font-medium whitespace-nowrap transition-colors duration-500 sm:px-3 ${tag?.look ?? ""}`}
                        >
                          {tag?.text}
                        </span>
                      </span>
                    </span>
                    <span className="w-9 shrink-0 text-right">{pct(slot.risk, 0)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-[0.8125rem] text-muted">
              {step < 2
                ? `Clinician ${clinician.clinician_id}, one synthetic Friday. The bar is the chance of a no-show or late cancel.`
                : "Synthetic data. The answers are made up for this example."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
