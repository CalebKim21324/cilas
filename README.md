# Cilas

**See likely no-shows coming. Call first. Double-book last.**

Cilas forecasts no-shows at physical therapy clinics two days ahead. It shows the front desk who to call, which slots to fill, and when a double-book is worth it.

**[Live site](https://cilas.vercel.app)** | **[Try the demo](https://cilas.vercel.app/demo)**

[![Cilas](docs/cover.png)](https://cilas.vercel.app)

> A working MVP and portfolio project. Everything here runs on computer-generated schedules. No clinic has used it, and it holds no patient data.

## How it works

1. **Forecast.** 48 hours out, a LightGBM model scores every appointment's chance of a no-show or late cancellation. The scores are calibrated on later months the model wasn't trained on.
2. **Call.** The front desk phones patients at 30% risk or more, riskiest first.
3. **Fill.** If a patient can't come, the slot goes to the waitlist. Nobody overlaps, so nobody runs late.
4. **Double-book last.** Only when nobody answers, and only within these limits:

| Rule | Limit |
|---|---|
| Which slots | Follow-ups with at least a 40% risk |
| Predicted overtime (more than 15 minutes past the shift) | Under 10% per therapist, per day |
| Predicted chance of ever running 90+ minutes behind | 5% at most |
| Double-books | 2 per therapist, per day, never back to back |

## Why double-booking comes last

The first version double-booked from 20% risk. Testing showed the cost, so I raised the bar to 40% and put calls first.

| Double-book from | Extra patients seen | Slots that really opened up | Therapist days 45+ minutes behind |
|---|---|---|---|
| 20% (first version) | 522 | 29% | 61% |
| 30% | 341 | 37% | 38% |
| **40% (now)** | **183** | **46%** | **19%** |
| 50% | 102 | 49% | 10% |

Does the forecast matter? With the same rules and the risk scores shuffled, only 22% of the chosen slots opened up. Reproduce both with `python -m cilas.cli compare`.

## Results

A two-month backtest on synthetic data: 4,630 appointments, 12 therapists, 3 locations.

| | |
|---|---|
| Patients to call | 959, about 7 a day per clinic |
| Of those, would have missed | 36%, against 23% of all appointments |
| Extra patients seen, from double-booking alone | 183 |
| Gross recovered revenue, at an assumed $100 a visit | $18,300 |
| Double-booked days that ended in overtime | 2.1% |
| Double-booked days that ran 45+ minutes behind at some point | **50.3%** |
| Forecast error (Brier score, lower is better) | 0.168, against 0.176 using the average rate |

What to keep in mind:

- The data is synthetic, so these numbers show the method works as designed. They don't predict what a real clinic would see.
- The backtest counts double-booking only, as if nobody answered the phone. How patients respond to calls and waitlist offers isn't simulated.
- It assumes 90% of double-booked patients show up.
- More than half the slots chosen for a double-book still don't open up, so both patients come and the therapist can run behind.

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
python -m cilas.cli run         # generate data, train, plan, backtest
python -m cilas.cli compare     # what other limits would have done
python -m cilas.cli report --date 2025-11-21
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

Built by [Caleb Kim](https://kimcaleb.com), who directed the product, its limits and its design. AI tools wrote most of the code and copy.

Photos and video from [Pexels](https://www.pexels.com/license/).

## License

The code is under the [MIT License](LICENSE). The photos and video are not covered by it.
