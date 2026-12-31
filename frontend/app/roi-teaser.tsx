"use client";

import Link from "next/link";
import { type CSSProperties, useState } from "react";
import { usd } from "./lib/api";
import { useTween } from "./tween";
import { heading, textLink } from "./ui";

const MIN = 60;
const MAX = 200;

export function RoiTeaser({ visits, defaultValue }: { visits: number; defaultValue: number }) {
  const [value, setValue] = useState(defaultValue);
  const shown = useTween(visits * value, 350);
  const filled = { "--filled": `${((value - MIN) / (MAX - MIN)) * 100}%` } as CSSProperties;
  return (
    <div className="grid items-end gap-x-16 gap-y-12 lg:grid-cols-2">
      <div>
        <h2 className={heading}>What is a recovered visit worth to you?</h2>
        <div className="mt-12 flex items-baseline justify-between">
          <label htmlFor="visit-value" className="text-muted">
            Value per visit
          </label>
          <span className="text-lg font-medium tabular-nums">{usd(value)}</span>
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
          className="slider mt-2 w-full"
          style={filled}
        />
      </div>
      <div className="lg:text-right">
        <output
          htmlFor="visit-value"
          className="block text-[clamp(3.25rem,7vw,5.5rem)] leading-none font-[450] tracking-[-0.055em] tabular-nums"
        >
          <span className="sr-only">{usd(visits * value)}</span>
          <span aria-hidden>{usd(shown)}</span>
        </output>
        <p className="mt-4 text-muted">
          Gross recovered revenue, {visits.toLocaleString("en-US")} visits, two-month synthetic backtest.{" "}
          <Link href="/demo" className={`${textLink} whitespace-nowrap text-ink`}>
            Open the schedule
          </Link>
        </p>
      </div>
    </div>
  );
}
