/** Types and helpers shared by the landing page and the demo. */

/** The demo reads the saved backtest files, unless this points it at a running API. */
const API = process.env.NEXT_PUBLIC_API_URL;
export const SUMMARY_URL = API ? `${API}/api/summary` : "/backtest/summary.json";
export const triageUrl = (date: string) => (API ? `${API}/api/triage?date=${date}` : `/backtest/${date}.json`);

export type Week = { week_start: string; recovered_visits: number; clinic_days: number };

export type Summary = {
  added_bookings: number;
  completed_visits: number;
  clinician_days: number;
  double_booked_days: number;
  overtime_rate: number;
  overtime_predicted: number;
  behind_45_rate: number;
  behind_90_rate: number;
  /** Share of every clinician-day, double-booked or not. */
  behind_45_all_days: number;
  miss_rate: number;
  calls: number;
  calls_missed: number;
  calls_share_of_misses: number;
  call_risk: number;
  double_book_risk: number;
  brier_model: number;
  brier_base_rate: number;
  max_overtime_risk: number;
  default_visit_value: number;
  dates: string[];
  weekly: Week[];
  /** Appointments in ten equal groups by predicted risk: what was predicted, and what happened. */
  calibration: { predicted: number; actual: number; n: number }[];
};

export type Slot = {
  appointment_id: string;
  start_time: string;
  visit_type: string;
  risk: number;
  double_book: boolean;
};

export type Triage = {
  date: string;
  clinicians: {
    clinician_id: string;
    location_id: string;
    overtime_before: number;
    overtime_after: number;
    slots: Slot[];
  }[];
};

export const pct = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;
export const usd = (x: number) =>
  x.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
/** "13:45" as "1:45 pm". */
export const clock = (time: string) => {
  const hour = Number(time.slice(0, 2));
  return `${hour % 12 || 12}${time.slice(2, 5)} ${hour < 12 ? "am" : "pm"}`;
};
