import { ImageResponse } from "next/og";
import saved from "./lib/saved-results.json";

export const alt = "Cilas. See likely no-shows coming. Call first. Double-book last.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when someone shares the link. The bars come from one day of the backtest. */
export default function Image() {
  const bars = saved.day.slice(0, 56);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#141416",
        color: "#fff",
        padding: "64px 72px 0",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 40, letterSpacing: -1.5 }}>
          <svg width="36" height="32" viewBox="0 0 18 16">
            <path fill="#fff" d="M0 0h4.5v16H0zM13.5 0H18v16h-4.5z" />
            <path fill="#8fa9ff" d="M6.75 0h4.5v16h-4.5z" />
          </svg>
          Cilas
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 52,
            fontSize: 70,
            lineHeight: 1.08,
            letterSpacing: -3.5,
          }}
        >
          <span>See likely no-shows coming.</span>
          <span>Call first. Double-book last.</span>
        </div>
        <div style={{ display: "flex", marginTop: 26, fontSize: 28, color: "#b9b9bb" }}>
          No-show forecasting for physical therapy clinics
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 190 }}>
        {bars.map(([risk], i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 20 + Number(risk) * 280,
              background: Number(risk) >= saved.summary.call_risk ? "#8fa9ff" : "#36363a",
              borderRadius: "4px 4px 0 0",
            }}
          />
        ))}
      </div>
    </div>,
    size,
  );
}
