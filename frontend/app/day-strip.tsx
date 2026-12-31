"use client";

import { useEffect, useRef, useState } from "react";
import { pct, type Triage, usd } from "./lib/api";
import { Schedule, SWEEP_MS, Switch } from "./schedule";
import { useSeen, useTween } from "./tween";

function Meter({
  label,
  value,
  gain,
  of,
  fill,
  base,
  on,
}: {
  label: string;
  value: string;
  gain: string;
  of: string;
  fill: number;
  base: number;
  on: boolean;
}) {
  return (
    <div>
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-3">
        <span className="text-3xl font-[450] tracking-[-0.045em] tabular-nums sm:text-4xl">{value}</span>
        <span
          className={`text-sm font-medium text-accent tabular-nums transition duration-500 ${on ? "delay-[1300ms]" : "translate-y-1.5 opacity-0"}`}
          aria-hidden={!on}
        >
          {gain}
        </span>
      </div>
      <div className="relative mt-4 h-1 overflow-hidden rounded-full bg-line" aria-hidden>
        <span className="absolute inset-0 origin-left bg-accent" style={{ transform: `scaleX(${fill})` }} />
        <span className="absolute inset-0 origin-left bg-ink" style={{ transform: `scaleX(${base})` }} />
      </div>
      <div className="mt-2 text-[0.8125rem] text-muted">{of}</div>
    </div>
  );
}

/**
 * One real day from the backtest, first as booked, then with Cilas passing over it.
 * Expected visits are the booked patients likely to come, plus the added ones at the backtest's show rate.
 */
export function DayStrip({
  clinicians,
  showRate,
  visitValue,
  limit,
}: {
  clinicians: Triage["clinicians"];
  showRate: number;
  visitValue: number;
  limit: number;
}) {
  const [on, setOn] = useState(false);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const panel = useSeen<HTMLDivElement>(() => {
    timer.current = setTimeout(() => setOn(true), 1000);
  }, 0.45);
  useEffect(() => () => clearTimeout(timer.current), []);
  const choose = (value: boolean) => {
    clearTimeout(timer.current);
    setOn(value);
  };

  const slots = clinicians.flatMap((c) => c.slots);
  const before = slots.reduce((sum, slot) => sum + 1 - slot.risk, 0);
  const gain = slots.filter((slot) => slot.double_book).length * showRate;
  const riskBefore = Math.max(...clinicians.map((c) => c.overtime_before));
  const riskAfter = Math.max(...clinicians.map((c) => c.overtime_after));
  const visits = useTween(on ? before + gain : before, on ? SWEEP_MS : 500);
  const risk = useTween(on ? riskAfter : riskBefore, on ? SWEEP_MS : 500);

  return (
    <div ref={panel} className="night glow relative overflow-hidden rounded-2xl p-5 sm:p-9">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span>
          <span className="font-medium">Wednesday, November 12</span>
          <span className="block text-sm whitespace-nowrap text-muted sm:ml-3 sm:inline">Synthetic data</span>
        </span>
        <Switch options={["Without Cilas", "With Cilas"]} second={on} onChange={choose} />
      </div>

      <div className="mt-9 grid gap-x-12 gap-y-8 sm:grid-cols-3">
        <Meter
          label="Expected visits"
          value={visits.toFixed(1)}
          gain={`+${gain.toFixed(1)}`}
          of={`${slots.length} booked`}
          fill={visits / slots.length}
          base={before / slots.length}
          on={on}
        />
        <Meter
          label="Expected revenue"
          value={usd(visits * visitValue)}
          gain={`+${usd(gain * visitValue)}`}
          of={`At ${usd(visitValue)} per visit, before costs`}
          fill={visits / slots.length}
          base={before / slots.length}
          on={on}
        />
        <Meter
          label="Highest overtime risk"
          value={pct(risk)}
          gain="Within limit"
          of={`Limit ${pct(limit, 0)}`}
          fill={risk / limit}
          base={riskBefore / limit}
          on={on}
        />
      </div>

      <div className="mt-10">
        <Schedule
          clinicians={clinicians}
          on={on}
          label="Example schedule for three clinicians"
          hint="Brighter means likelier to fall through. Pick any appointment."
        />
      </div>
    </div>
  );
}
