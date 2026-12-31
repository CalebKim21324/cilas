import type { CSSProperties } from "react";
import { CALL_RISK } from "./lib/plan";

/** One day at every clinic. Each bar is an appointment, its height the chance it falls through. */
export function Skyline({ day }: { day: { risk: number }[] }) {
  // Tallest at the edges, so the headline sits in the valley.
  const ranked = [...day].sort((a, b) => b.risk - a.risk);
  const bars = [...ranked.filter((_, i) => i % 2 === 0), ...ranked.filter((_, i) => i % 2).reverse()];
  const top = ranked[0].risk;
  return (
    <div
      className="flex h-full items-end gap-px sm:gap-[3px]"
      role="img"
      aria-label={`${day.length} appointments in one day, drawn as bars by their chance of falling through. ${day.filter((slot) => slot.risk >= CALL_RISK).length} are marked to call first.`}
    >
      {bars.map((slot, i) => (
        <span
          key={i}
          className={`bar min-w-0 flex-1 rounded-t-[2px] ${slot.risk >= CALL_RISK ? "bg-accent" : "bg-[color-mix(in_srgb,var(--brand)_15%,white)]"}`}
          style={{ height: `${(slot.risk / top) * 100}%`, "--i": Math.min(i, bars.length - i) } as CSSProperties}
        />
      ))}
    </div>
  );
}
