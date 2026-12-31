# Cilas

**Fill the holes in your schedule. Without burning out your clinicians.**

Cilas predicts likely no-shows at physical therapy clinics two days ahead, and suggests where a second booking is safe.

![Cilas](docs/cover.png)

> Version 1. Everything here runs on computer-generated schedules. No clinic has used it, and it holds no patient data.

## How it works

1. **Forecast.** 48 hours out, a LightGBM model scores every appointment's chance of a no-show or late cancellation. The scores are calibrated on later months the model wasn't trained on.
2. **Check.** For each possible second booking, Cilas works out the exact odds of the therapist running late, across the whole day.
3. **Suggest.** It keeps the plan that adds the most patients within these limits:

| Rule | Limit |
|---|---|
| Predicted overtime (more than 15 minutes past the shift) | Under 10% per therapist, per day |
| Predicted chance of ever running 90+ minutes behind | 5% at most |
| Second bookings | 2 per therapist, per day, never back to back |
| Which slots | Follow-ups with at least a 20% risk |

## Results

A two-month backtest on synthetic data: 4,630 appointments, 12 therapists, 3 locations.

| | |
|---|---|
| Second patients suggested | 580 |
| Extra patients seen | 522 |
| Gross recovered revenue, at an assumed $100 a visit | $52,200 |
| Double-booked days that ended in overtime | 3.3% |
| Double-booked days that ran 45+ minutes behind at some point | **68.5%** |
| Double-booked days that ran 90+ minutes behind at some point | 0.2% |
| Forecast error (Brier score, lower is better) | 0.168, against 0.176 using the average rate |

What to keep in mind:

- The data is synthetic, so these numbers show the method works as designed. They don't predict what a real clinic would see.
- The backtest assumes 90% of added patients show up.
- Delays of 45 minutes are common. That is the real cost of double-booking, and the first thing to test with clinics.

## Run it

**Website only.** The backtest results are saved in the repo, so this needs only Node.js 20.9 or later.

```bash
cd frontend
npm install
npm run dev
```

**Forecast and backtest.** Needs Python 3.11 or later.

```bash
python -m venv .venv
.venv\Scripts\activate          # macOS or Linux: source .venv/bin/activate
pip install -e "backend[dev]"
python -m cilas.cli run         # generate data, train, suggest, backtest
python -m cilas.cli report --date 2025-11-12
pytest backend
```

To refresh the website after a new run, from `frontend/`: `python scripts/save_results.py`

**API (optional).** `uvicorn cilas.api:app --port 8000` serves the same results. Set `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000` to point the demo at it.

## What's where

| | |
|---|---|
| `backend/cilas/synth.py` | Generates the synthetic clinic, from a fixed seed |
| `backend/cilas/features.py` | Uses only what was known 48 hours ahead |
| `backend/cilas/model.py` | Forecast and calibration |
| `backend/cilas/overbook.py` | Overtime odds and the choice of slots |
| `backend/cilas/config.py` | Every assumption and limit, in one place |
| `frontend/app` | Website and demo (Next.js, Tailwind CSS, Recharts) |

## Credits

Built by [Caleb Kim](https://kimcaleb.com). Photos and video from [Pexels](https://www.pexels.com/license/).
