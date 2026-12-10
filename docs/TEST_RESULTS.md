# TAO Lens — Test Results

**Test date:** 2026-12-10 (all times UTC). App: Next.js 14.2.5 / React 18 /
TypeScript / Tailwind, in `~/workspace/hackathons/bittensor-dev-tool/`.
Data: Taoswap free API (https://api.taoswap.org, no key) + CoinGecko
public API (no key) for TAO/USD only.

## Build

- `npm install` — 104 packages, clean.
- `npm run build` — passes. 6 routes: `/` + 5 API routes
  (`/api/network`, `/api/subnets`, `/api/subnet`, `/api/validators`,
  `/api/coldkey`). No secrets, no `.env`.

## Live API tests (production server, localhost:3200)

All against the live Taoswap + CoinGecko APIs on 2026-12-10.

| Test | Result |
|---|---|
| `GET /api/network` | 200. TAO $149.95; total staked 7,516,626.87 TAO; subnets stake 1,889,695.77 TAO (25.14%); subnets mcap 4,248,314.20 TAO; reg cost 356.48 TAO; 635,932 accounts; 1,658 new today. Stats date 2026-12-09. |
| `GET /api/subnets?sort=market_cap&limit=3` | 200. count 137 subnets. #0 root $843.99M mcap; #51 lium.io $15.86, mcap $73.06M; #64 Chutes $8.57, mcap $51.46M. |
| `GET /api/subnets?sort=health&limit=3` | 200. Top by health: #64 Chutes 81/100, #51 lium.io 80, #120 Affine 80. |
| `GET /api/subnet?netuid=1` | 200. Apex: alpha 0.00512369 TAO ($0.77), 24h −0.07%, 7d −1.75%, mcap $4.20M, emission 0.02%, 256 neurons, 3 active miners, 2,280 holders, HHI 0.077, top-10 60.9%, Nakamoto 5. Health **51/100 Watch**. Metagraph: 256 neurons, 245 active, 9 validators, 246 miners, 231 zero-stake, 230 stale, top neuron 76.2% of stake. |
| `GET /api/subnet?netuid=64` | 200. Chutes: alpha 0.057156 TAO ($8.57), 24h −0.32%, 7d −2.10%, mcap $51.46M, emission 6.85%, 11,898 holders, HHI 0.018, Nakamoto 32. |
| `GET /api/subnet?netuid=abc` | 400, clear message ("netuid must be an integer between 0 and 10000"). |
| `GET /api/subnet?netuid=99999` | 400 (range guard; upstream 404 would also surface as 404 with a clear message). |
| `GET /api/validators?sort=apy7d&limit=3` | 200. count 140 validators. tao.bot 7d APY 6.15%, take 0%, stake 1,342,292 TAO; xTAO 6.14%, take 0%; 88 Root 6.14%, take 0%. |
| `GET /api/coldkey?coldkey=5GsbT…pZX9` (tao.bot) | 200. As of 2026-12-10: total 19.868 TAO ($2,966.06), free 18.872 TAO, staked 0, alpha-in-TAO 0; 24h +0.32%, 7d −16.72%, 30d −86.16% (USD); rank 19,745 / 180,890; 96 netuids with recorded positions. |
| `GET /api/coldkey?coldkey=5GrwvaEF5…` (Alice, no stake) | 404, honest message ("No stake found … Nothing was invented."). |
| `GET /api/coldkey?coldkey=bad` | 400, clear message. |

## CLI tests (`npm run cli -- …`)

| Test | Result |
|---|---|
| `network` | TAO $149.91; total staked 7,516,626.87 TAO; subnets 25.14%; reg cost 356.48 TAO; 635,932 accounts. |
| `subnet 1` | Apex 0.005124 TAO ($0.77), 24h −0.1%, 7d −1.8%, mcap $4.20M, HHI 0.08, 256 neurons, 3 active miners, 231 zero-stake, 230 stale. FLAG printed for stale neurons. |
| `subnets --sort health --limit 5` | Chutes 81, lium.io 80, Affine 80, Targon 79, Vanta 77. |
| `validators --limit 3` | tao.bot 6.15%, xTAO 6.14%, 88 Root 6.14% — matches web API. |
| `coldkey 5GsbT…pZX9` | 19.8682 TAO ($3.0K), free 18.8716, staked 0, 24h +0.3% / 7d −16.7% / 30d −86.2%, rank #19,745. |
| `subnet 99999` | Error, exit 1: "HTTP 404 from https://api.taoswap.org/metagraph/99999/". |

## Bugs found and fixed in testing

1. **Percent-unit bug (critical):** Taoswap's `price_evolution_*`,
   `apr`/`apy` and `take` fields are already in **percent units**. The
   first build multiplied them by 100 and showed impossible values:
   subnet 1 "−175% in 7 days" and validators "615% APY". Verified against
   `sparkline_7d` (subnet 1: evol7d −1.75 vs sparkline −1.93%) and against
   staking reality (~6% root APY). Fixed in `lib/taoswap.ts` and
   `cli/tao-lens.mjs`; re-tested all routes — values now match the
   upstream figures exactly.
2. **Coldkey endpoint param:** `/portfolio-balance/` takes `account`, not
   `coldkey` — the first call returned HTTP 400 "account is required".
   Fixed.
3. **Coldkey response shape:** the endpoint returns a 366-row **daily
   time series in rao**, not per-subnet holdings. The first build read
   `balances` (absent) and `results[0]` (the oldest row, 2025-12-10).
   Fixed to use the latest row, divide rao by 1e9, and report value
   change / rank / held netuids. No per-subnet breakdown is shown because
   the API does not expose one.
4. **Double `$` in liquidity detail** (`$$30.4K`) — fixed in
   `lib/health.ts`.
5. **Root subnet Nakamoto flag:** netuid 0 has Nakamoto coefficient 0,
   which produced the nonsense flag "as few as 0 entities could control
   the subnet". Flag now only fires for Nakamoto 1–2.
6. **CLI health sort:** `--sort health` silently fell back to market-cap
   sort while printing "by health". A health proxy (same five pillars)
   was added to the CLI; verified Chutes 81 / lium.io 80.

## Screenshots

Taken 2026-12-10 11:09–11:10 UTC via Playwright (headless Chromium,
1920×1080) against the live production server; verified by viewing:

1. `public/screenshots/01-dashboard.png` — explorer, market-cap sort
   (root $843.99M, lium.io, Chutes, Targon…).
2. `public/screenshots/02-health-apex.png` — subnet 1 health 51/100,
   pillars, red flag, metagraph anomalies, top-neuron table.
3. `public/screenshots/03-validators.png` — validators by 7d APY
   (tao.bot +6.2%, xTAO +6.1%…).
4. `public/screenshots/04-coldkey.png` — coldkey 19.87 TAO, $3.0K,
   rank #19,745, value change, 96 netuids.
- First attempt at `03-validators.png` timed out on the `text=tao.bot`
  selector (validators API was still loading); re-taken with a
  `table tbody tr` wait and role-based tab clicks.

## Demo video

`demo-video.mp4` (1920×1080, H.264 + AAC) + `narration.mp3`, Helio male
voice (`avocado_v2:MAI_03`), built with `video/build_video.sh` from the
real screenshots above. Frame-checked: narration matches visuals,
captions burned in. The video is assembled from screenshots, not a
continuous screen recording — stated in `DEMO_SCRIPT.md`.

## Not tested

- HackQuest submission flow itself (needs the owner's HackQuest account
  + GitHub repo — human steps; see `SUBMISSION.md`).
- Real-money staking/delegation (the tool never moves funds and never
  asks for keys — by design).
- Taostats / Bittensor EVM precompiles as alternative data sources
  (Taoswap alone covers every feature; noted as a fallback in README).
