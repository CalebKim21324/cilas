"use client";

import { type CSSProperties, useId, useState } from "react";
import { usd } from "./lib/api";
import { useTween } from "./tween";
import { heading, Words } from "./ui";

const WORKDAYS = 250;

function Slider({
  label,
  value,
  shown,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  shown: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <label htmlFor={id} className="text-muted">
          {label}
        </label>
        <span className="text-base font-medium tabular-nums">{shown}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(Number(e.target.value))}
        className="slider mt-1 w-full"
        style={{ "--filled": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
      />
    </div>
  );
}

/** Plain arithmetic on the visitor's own numbers. Makes no claim about how much Cilas would win back. */
export function Calculator({ visitValue }: { visitValue: number }) {
  const [therapists, setTherapists] = useState(12);
  const [visits, setVisits] = useState(9);
  const [rate, setRate] = useState(20);
  const [value, setValue] = useState(visitValue);
  const missed = (therapists * visits * WORKDAYS * rate) / 100;
  const shown = useTween(missed * value, 400);
  return (
    <div className="grid items-center gap-x-20 gap-y-10 lg:grid-cols-2">
      <div>
        <h2 className={heading}>
          <Words>What do no-shows cost you?</Words>
        </h2>
        <output className="mt-6 block text-[clamp(3rem,6.4vw,5.25rem)] leading-none font-[450] tracking-[-0.055em] tabular-nums">
          <span className="sr-only">{usd(missed * value)} a year</span>
          <span aria-hidden>{usd(shown)}</span>
        </output>
        <p className="mt-4 max-w-sm leading-relaxed text-pretty text-muted">
          a year, from {Math.round(missed).toLocaleString("en-US")} missed visits over {WORKDAYS} working days, if none
          are refilled.
        </p>
      </div>
      <div className="grid gap-5">
        <Slider
          label="Therapists"
          value={therapists}
          shown={`${therapists}`}
          min={2}
          max={60}
          onChange={setTherapists}
        />
        <Slider
          label="Visits per therapist, per day"
          value={visits}
          shown={`${visits}`}
          min={4}
          max={16}
          onChange={setVisits}
        />
        <Slider label="No-shows and late cancels" value={rate} shown={`${rate}%`} min={5} max={40} onChange={setRate} />
        <Slider
          label="Value per visit"
          value={value}
          shown={usd(value)}
          min={60}
          max={200}
          step={5}
          onChange={setValue}
        />
        <p className="text-[0.8125rem] text-muted">Starting numbers are examples. Set your own.</p>
      </div>
    </div>
  );
}
