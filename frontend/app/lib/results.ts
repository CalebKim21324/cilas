import { API, type Summary, type Triage } from "./api";
import saved from "./saved-results.json";

export type Results = {
  live: boolean;
  summary: Pick<
    Summary,
    "completed_visits" | "overtime_rate" | "behind_45_rate" | "behind_90_rate" | "max_overtime_risk" | "default_visit_value"
  >;
  clinicians: Triage["clinicians"];
};

export const PREVIEW_DATE = "2025-11-12";

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(1500),
  });
  if (!response.ok) throw new Error(`API error ${response.status}`);
  return response.json();
}

/** Results from the API, or the saved copy of the same backtest if it can't be reached. */
export async function loadResults(): Promise<Results> {
  try {
    const [summary, triage] = await Promise.all([
      get<Summary>("/api/summary"),
      get<Triage>(`/api/triage?date=${PREVIEW_DATE}`),
    ]);
    const ids = saved.clinicians.map((c) => c.clinician_id);
    const clinicians = triage.clinicians.filter((c) => ids.includes(c.clinician_id));
    return { live: true, summary, clinicians };
  } catch {
    return { live: false, summary: saved.summary, clinicians: saved.clinicians };
  }
}
