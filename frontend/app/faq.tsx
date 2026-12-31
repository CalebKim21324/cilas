import { heading, Words } from "./ui";

export function Faq({ model, average }: { model: number; average: number }) {
  const questions = [
    {
      q: "Who makes the booking?",
      a: "You do. Cilas suggests a slot, and your front desk decides.",
    },
    {
      q: "Does it replace reminders?",
      a: "No. Reminders help patients show up. Cilas plans for the ones who won't.",
    },
    {
      q: "What data does it need?",
      a: "A schedule export with times, visit types, past attendance and scrambled patient IDs. No names, dates of birth or phone numbers.",
    },
    {
      q: "How good is the forecast?",
      a: `Modestly better than assuming everyone has the average risk: a Brier score of ${model.toFixed(3)} against ${average.toFixed(3)}, where lower is better. That's on synthetic data.`,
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
