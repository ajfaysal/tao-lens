# TAO Lens — Bittensor Subnet Health & Validator Analyser

**2026 Bittensor Global Hackathon, Track 2: Developer Tools & Infrastructure**
(HackQuest — deadline 12 Jan 2027, 11:59 PM UTC+8)

A developer tool for Bittensor that answers, with live data, the questions
every subnet builder and delegator asks first: *is this subnet healthy,
who runs it, and is my stake safe?*

- **Subnet explorer** — all 137 live subnets with alpha price (TAO + USD),
  24h/7d change, market cap, emission share, holders and a health score.
  Search by name or netuid, sort by market cap / emission / change / health.
- **Subnet health check** — a 0–100 health score from five documented
  pillars (decentralisation, liquidity depth, activity, emission health,
  price stability) plus plain-English red flags, and a **metagraph anomaly
  checklist**: zero-stake neurons, stale neurons (>10,000 blocks since
  update), top-neuron concentration, validators with vtrust 0.
- **Validator analyser** — all 140 validators ranked by 7d/30d APY, take
  (commission) and total stake; high-take (18%+) and negative-APY
  validators are flagged.
- **Coldkey stake analyser** — read-only lookup of any ss58 coldkey:
  total / free / staked TAO, 24h/7d/30d value change, rank among all
  accounts, netuids with recorded positions. No signing, no keys, no funds.

Plus a **CLI** (`npm run cli -- subnet 1`, `validators`, `network`,
`coldkey …`, `--json` for machine output) for terminals and CI.

## Data — free, no key, no account

- **Taoswap free Bittensor API** — https://api.taoswap.org (no key, no
  sign-up): subnets, validators, metagraph, network stats, portfolios.
- **CoinGecko public API** (no key) — TAO/USD price only.

No figure is ever invented. A missing field is shown as `n/a`, an
unknown subnet/coldkey returns a clear error, and the health score is a
documented debugging heuristic — **not financial advice**.

## Honest data notes (found while testing)

- Taoswap's `price_evolution_*`, `apr`/`apy` and `take` fields are already
  in **percent units** (verified against `sparkline_7d`: subnet 1 evol7d
  −1.75 vs sparkline −1.93%). An earlier build multiplied them by 100 and
  showed impossible values (−175% in 7 days, 615% APY) — fixed and
  re-tested. See `docs/TEST_RESULTS.md`.
- `top10_share` and `root_proportion` are 0–1 fractions (×100 to show %);
  `emission_percent` sums to ~100 across subnets (already %).
- `/portfolio-balance/` takes an `account` parameter (not `coldkey`) and
  returns a **daily time series in rao** (1 TAO = 1e9 rao) — the tool
  reports the latest row only. It does **not** expose a per-subnet alpha
  breakdown, so none is shown.
- Taoswap's `active_miners` counts miners earning in the current window,
  which is much smaller than the metagraph's `ACTIVE` neuron count
  (subnet 1: 3 active miners vs 245 ACTIVE neurons). Both are shown, with
  their meanings labelled.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (verified passing)
npm run cli -- network
npm run cli -- subnet 1
npm run cli -- subnets --sort health --limit 10
npm run cli -- validators --sort apy7d --limit 10
npm run cli -- coldkey 5GsbTgfvgCH4xdqSkiPb7EaBBFLHjWH5vfEALhJaewSFpZX9
```

No `.env` is needed — there are no keys. `.env.example` is intentionally
empty.

## API routes (all live, all sourced)

| Route | What it returns |
|---|---|
| `GET /api/network` | Network stats + TAO/USD |
| `GET /api/subnets?sort=&q=&limit=` | Scored subnet list |
| `GET /api/subnet?netuid=` | Health report + metagraph anomalies |
| `GET /api/validators?sort=&limit=` | Ranked validators + flags |
| `GET /api/coldkey?coldkey=` | Coldkey portfolio (latest daily row) |

## Screenshots

Real screenshots of the live app (Playwright, headless Chromium,
1920×1080, 2026-12-10):

1. `public/screenshots/01-dashboard.png` — subnet explorer, market-cap sort.
2. `public/screenshots/02-health-apex.png` — subnet 1 (Apex) health 51/100, red flags, metagraph anomalies.
3. `public/screenshots/03-validators.png` — validators ranked by 7d APY.
4. `public/screenshots/04-coldkey.png` — coldkey stake analysis (tao.bot coldkey).

## Demo video

`demo-video.mp4` (~80 s, 1920×1080, H.264 + AAC) + `narration.mp3`
(Helio male voice). Assembled from the real screenshots above — see
`DEMO_SCRIPT.md`. The video states it is assembled from screenshots, not
a continuous screen recording.

## Hackathon

- **Hackathon:** 2026 Bittensor Global Hackathon (Federation, on HackQuest)
- **Track:** 2 — Developer Tools & Infrastructure
- **Prizes (track):** 1st $1,500, 2nd $1,000, 5× $100 community prizes
  (community prizes by platform voting). Total pool $17,000.
- **Deadline:** 12 Jan 2027, 11:59 PM UTC+8 (15:59 UTC)
- **Submission needs:** project overview, open-source GitHub repo,
  working prototype, demo video, short pitch. No testnet deployment is
  required for Track 2 (NetUID is a Track 1 requirement).
- **Payout:** on-chain USDC within 30 days of winner announcement,
  subject to KYC/sanctions verification.

Built by MD Faysal Howlader (GitHub: ajfaysal, X: @0xFaysalAI) for the
2026 Bittensor Global Hackathon. No win is guaranteed.
