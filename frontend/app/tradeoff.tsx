"use client";

import { useState } from "react";
import { pct } from "./lib/api";
import { DOUBLE_BOOK_RISK } from "./lib/plan";
import saved from "./lib/saved-results.json";
import { Switch } from "./schedule";
import { useTween } from "./tween";

const PLANS = saved.compare.filter((plan) => plan.plan === "forecast");
const NOW = PLANS.findIndex((plan) => plan.min_risk === DOUBLE_BOOK_RISK);

/** Why double-booking starts at 40%: more patients, or fewer late days. Each square is one therapist day in 100. */
export function Tradeoff() {
  const [chosen, setChosen] = useState(NOW);
  const plan = PLANS[chosen];
  const seen = useTween(plan.seen, 500);
  const opened = useTween(plan.opened, 500);
  const late = Math.round(plan.behind_45_all_days * 100);
  return (
    <div className="lift rounded-2xl bg-page p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="text-sm text-muted">Double-book from</span>
        <Switch
          label="Lowest risk to double-book"
          options={PLANS.map(({ min_risk }) => pct(min_risk, 0))}
          chosen={chosen}
          onChange={setChosen}
        />
      </div>
      <div className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-[1fr_auto]">
        <dl className="grid content-between gap-4 tabular-nums max-sm:grid-cols-2" aria-live="polite">
          <div>
            <dt className="text-sm text-muted">Extra patients seen</dt>
            <dd className="mt-0.5 text-4xl font-[450] tracking-[-0.05em]">{Math.round(seen)}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Slots that really opened up</dt>
            <dd className="mt-0.5 text-4xl font-[450] tracking-[-0.05em]">{pct(opened, 0)}</dd>
          </div>
        </dl>
        <figure>
          <div className="grid w-fit grid-cols-20 gap-1 sm:grid-cols-[repeat(10,auto)]" aria-hidden>
            {Array.from({ length: 100 }, (_, i) => (
              <span
                key={i}
                className={`h-2.5 w-2.5 rounded-[2px] transition-colors duration-500 sm:h-3 sm:w-3 ${i < late ? "bg-accent" : "bg-line"}`}
                style={{ transitionDelay: `${i * 3}ms` }}
              />
            ))}
          </div>
          <figcaption className="mt-3 max-w-44 text-sm leading-snug text-muted">
            <span className="font-medium text-ink">{late} in 100</span> therapist days ran 45+ minutes behind
          </figcaption>
        </figure>
      </div>
      <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
        {chosen === NOW ? "What Cilas does now." : chosen === 0 ? "Our first version." : "Tested, not used."}
      </p>
    </div>
  );
}
