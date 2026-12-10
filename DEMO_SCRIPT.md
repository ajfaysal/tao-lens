# TAO Lens — Demo Script (≤ 3 minutes)

**Video:** `demo-video.mp4` — assembled from real screenshots of the live
app (Playwright, headless Chromium, 1920×1080, 2026-12-10). It is NOT a
continuous screen recording; each shot is a real screenshot, stated on
screen in the narration. Voice: Helio, natural male voice.
Final video length: 110 s.

## Shot 1 — Title card (0:00–0:13)
**Visual:** title card.
**Narration:** "TAO Lens — a developer tool for Bittensor. Before you build
on a subnet, delegate to a validator, or trust a stake, you want to know
one thing: is this subnet actually healthy? TAO Lens answers that with
live data — no API key, no account, no funds moved."

## Shot 2 — Subnet explorer (0:13–0:29)
**Visual:** `public/screenshots/01-dashboard.png` — explorer, market-cap sort.
**Narration:** "The explorer lists all 137 live subnets — alpha price in TAO
and dollars, 24-hour and 7-day change, market cap, emission share — and a
health score for each. Chutes tops the health ranking at 81 out of 100.
Search any subnet by name or netuid."

## Shot 3 — Health check, subnet 1 Apex (0:29–0:46)
**Visual:** `public/screenshots/02-health-apex.png`.
**Narration:** "Pick a subnet and TAO Lens scores it on five pillars —
decentralisation, liquidity, activity, emission, and price stability.
Apex, subnet 1, scores 51 out of 100 — Watch. Only 3 of its 256 neurons
are active miners, and one neuron holds 76 percent of all stake. The
metagraph checklist flags 230 stale neurons for the developer to
investigate."

## Shot 4 — Validators + coldkey (0:46–0:64)
**Visual:** `public/screenshots/03-validators.png`, then `04-coldkey.png`.
**Narration:** "Validators are ranked by real 7-day APY — tao.bot leads at
about 6.1 percent, with zero take. And any coldkey can be checked
read-only: this one holds 19.9 TAO, worth about 3,000 dollars, ranked
19,745th of 180,890 accounts. Nothing is signed, nothing is invented —
an unknown key simply says so."

## Shot 5 — End card (0:64–end)
**Visual:** end card.
**Narration:** "There is also a command-line version for terminals and CI —
subnet, validators, network, coldkey, all with JSON output. TAO Lens is
open source — live subnet health, validator APY, and coldkey analysis,
free, with no API key and no account."

## Numbers used (all live, 2026-12-10)
- TAO $149.95; total staked 7,516,627 TAO; 25.1% staked in subnets;
  subnets market cap 4,248,314 TAO; subnet registration 356.48 TAO;
  635,932 accounts.
- 137 subnets; 140 validators.
- Subnet 1 Apex: alpha 0.005124 TAO ($0.77), 24h −0.1%, 7d −1.8%,
  mcap $4.20M, emission 0.02%, 256 neurons, 3 active miners, 2,280
  holders, HHI 0.08, top-10 60.9%, Nakamoto 5, health 51/100 Watch.
- Chutes (netuid 64): health 81/100, mcap $51.46M, emission 6.85%.
- tao.bot validator: 7d APY 6.15%, take 0%, stake 1,342,292 TAO.
- Coldkey 5GsbT…pZX9: 19.87 TAO total, $2,966, free 18.87 TAO, staked 0,
  24h +0.3%, 7d −16.7%, 30d −86.2% (USD), rank 19,745 / 180,890.
