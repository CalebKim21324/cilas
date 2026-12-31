import { pct } from "./lib/api";
import { DOUBLE_BOOK_RISK } from "./lib/plan";
import saved from "./lib/saved-results.json";
import { heading, Words } from "./ui";

const forecast = saved.compare.find(({ plan, min_risk }) => plan === "forecast" && min_risk === DOUBLE_BOOK_RISK)!;
const shuffled = saved.compare.find(({ plan }) => plan === "shuffled")!;

export function Faq() {
  const questions = [
    {
      q: "Isn't this just a reminder?",
      a: "Reminders go to everyone. Cilas shows which few patients need a call, and what to do with each answer.",
    },
    {
      q: "Who makes the booking?",
      a: "You do. Cilas suggests the next step, and your front desk and therapists decide.",
    },
    {
      q: "What data does it need?",
      a: "A schedule export with times, visit types, past attendance and scrambled patient IDs. No names, dates of birth or phone numbers. Your team looks up who to call.",
    },
    {
      q: "How good is the forecast?",
      a: `Helpful, not magic. Slots it picked to double-book opened up ${pct(forecast.opened, 0)} of the time, against ${pct(shuffled.opened, 0)} when we scrambled the forecast. That's on synthetic data.`,
    },
    {
      q: "Do the results include calls and waitlists?",
      a: "No. The backtest only counts double-booking, as if nobody picked up the phone. We have no real data on how patients answer.",
    },
    {
      q: "Has a real clinic used it?",
      a: "Not yet. Everything here is a test on computer-generated schedules.",
    },
  ];
  return (
    <div className="grid gap-x-20 gap-y-8 lg:grid-cols-[1fr_1.5fr]">
      <h2 className={heading}>
        <Words>Fair questions</Words>
      </h2>
      <div className="border-b border-line">
        {questions.map(({ q, a }, i) => (
          <details key={q} name="faq" open={i === 0} className="faq group border-t border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-base font-medium tracking-[-0.015em] sm:text-lg sm:font-[450] [&::-webkit-details-marker]:hidden">
              {q}
              <svg
                viewBox="0 0 14 14"
                className="h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-300 group-open:rotate-45"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden
              >
                <path d="M7 0v14M0 7h14" />
              </svg>
            </summary>
            <p className="max-w-xl pb-5 leading-relaxed text-pretty text-muted">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
