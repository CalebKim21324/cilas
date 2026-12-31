"use client";

import { type CSSProperties, useState } from "react";
import { usd } from "./lib/api";
import { useTween } from "./tween";

const MIN = 60;
const MAX = 200;

export function RoiTeaser({ visits, defaultValue }: { visits: number; defaultValue: number }) {
  const [value, setValue] = useState(defaultValue);
  const shown = useTween(visits * value, 350);
  const filled = { "--filled": `${((value - MIN) / (MAX - MIN)) * 100}%` } as CSSProperties;
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div>
        <div className="text-sm text-muted">Gross recovered revenue</div>
        <output
          htmlFor="visit-value"
          className="mt-1 block text-[clamp(2.75rem,4.6vw,3.75rem)] leading-none font-[450] tracking-[-0.055em] tabular-nums"
        >
          <span className="sr-only">{usd(visits * value)}</span>
          <span aria-hidden>{usd(shown)}</span>
        </output>
      </div>
      <div className="text-sm">
        <div className="flex items-baseline justify-between">
          <label htmlFor="visit-value" className="text-muted">
            What is a visit worth to you?
          </label>
          <span className="font-medium tabular-nums">{usd(value)}</span>
        </div>
        <input
          id="visit-value"
          type="range"
          min={MIN}
          max={MAX}
          step={5}
          value={value}
          aria-valuetext={usd(value)}
          onChange={(e) => setValue(Number(e.target.value))}
          className="slider mt-1 w-full"
          style={filled}
        />
        <p className="mt-1 text-muted">Before overtime and other costs</p>
      </div>
    </div>
  );
}
