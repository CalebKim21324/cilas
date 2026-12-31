"use client";

import { useEffect, useRef, useState } from "react";
import { pct, usd } from "./lib/api";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Glides from the last value to the new one. */
export function useTween(target: number, ms = 700) {
  const [value, setValue] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    const start = performance.now();
    const length = still() ? 0 : ms;
    let frame = 0;
    const tick = (now: number) => {
      const t = length ? Math.min(1, Math.max(0, now - start) / length) : 1;
      current.current = from + (target - from) * (1 - (1 - t) ** 3);
      setValue(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}

/** Calls back once, when the element is `share` visible. */
export function useSeen<T extends Element>(onSeen: () => void, share = 0) {
  const ref = useRef<T>(null);
  const callback = useRef(onSeen);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        callback.current();
      },
      { threshold: share },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [share]);
  return ref;
}

const FORMATS = { count: (n: number) => Math.round(n).toLocaleString("en-US"), usd, pct };

/** Counts up the first time it scrolls into view. Screen readers and no-script get the final value. */
export function CountUp({ value, format }: { value: number; format: keyof typeof FORMATS }) {
  const [share, setShare] = useState(1);
  const ref = useSeen<HTMLSpanElement>(() => {
    if (still()) return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / 1400);
      setShare(1 - (1 - t) ** 4);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  return (
    <span ref={ref}>
      <span className="sr-only">{FORMATS[format](value)}</span>
      <span aria-hidden>{FORMATS[format](value * share)}</span>
    </span>
  );
}
