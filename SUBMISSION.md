# TAO Lens — Submission Package (ready to submit)

**Hackathon:** 2026 Bittensor Global Hackathon (Federation, on HackQuest)
**Track:** Track 2 — Developer Tools & Infrastructure
**Official page:** https://www.hackquest.io/hackathons/2026-Bittensor-Global-Hackathon
**Re-verified:** 2026-12-10 (page re-checked — dates, prizes, rules and eligibility all match the values below; registration Nov 26, 2026 16:00 – Jan 12, 2027 15:59)
**Deadline:** 12 Jan 2027, 11:59 PM UTC+8 (15:59 UTC)
**Prizes (track):** 1st $1,500 · 2nd $1,000 · 5× $100 community prizes
(community prizes by platform voting). Total pool $17,000.
**Payout:** on-chain USDC within 30 days of the winner announcement, subject
to KYC/sanctions verification. Recipient provides a valid wallet address.
**Eligibility:** Open worldwide to builders aged 18+, subject to local laws
and sanctions. Bangladesh is not named as excluded in the rules; no
country exclusion list names it. Solo entry (team size 1–5) is allowed.
**Testnet deployment:** NOT required for Track 2 (NetUID is Track 1 only).

## Status: READY TO SUBMIT

| Item | Status |
|---|---|
| App built + tested (live data) | Done — `~/workspace/hackathons/bittensor-dev-tool/`, local commit `2afd7f0` |
| Screenshots (4, real, 1920×1080) | Done — `public/screenshots/` (also in the repo) |
| Demo video | Done — posted to X: https://x.com/0xFaysalAI/status/2131040752591585683 (110.08 s, 1920×1080, Helio male voice). X only, never YouTube. |
| README / DEMO_SCRIPT / TEST_RESULTS | Done — README front page is clean, no hackathon/deadline/prize wording |
| CLI (`npm run cli`) | Done, tested |
| GitHub repo | **Live** — https://github.com/ajfaysal/tao-lens, public, head `98f1047`, created 2026-12-10 |
| Short pitch (go-to-market) | Done — see below |
| HackQuest submission | **READY TO SUBMIT — owner step.** Needs the owner's HackQuest account/browser. |

## Exact submission fields (copy-paste)

- **Project name:** TAO Lens
- **Track:** Developer Tools & Infrastructure (Track 2)
- **One-line pitch:** Bittensor subnet health & validator analyser — live health scores, metagraph anomaly checks, validator APY ranking and coldkey stake analysis, free API, no key, no funds moved.
- **GitHub repository:** https://github.com/ajfaysal/tao-lens
- **Demo video:** https://x.com/0xFaysalAI/status/2131040752591585683 (posted to X by @0xFaysalAI, 110 s, under X's 2m20s limit. X only — never YouTube.)
- **Project overview / description:** TAO Lens is a developer tool for Bittensor that answers, with live data, whether a subnet is healthy, who runs it, and whether a stake is safe. Subnet explorer: all 137 live subnets with alpha price (TAO + USD), 24h/7d change, market cap, emission share, holders and a 0–100 health score from five documented pillars. Metagraph anomaly checklist: zero-stake neurons, stale neurons (>10,000 blocks), top-neuron concentration, validators with vtrust 0. Validator analyser: all 140 validators ranked by 7d/30d APY, take and total stake, with high-take (18%+) and negative-APY flags. Read-only coldkey stake analyser: total/free/staked TAO, value change, rank, held netuids — no signing, no keys, no funds moved. Plus a Node CLI (`subnet`, `validators`, `network`, `coldkey`, `--json`) for terminals and CI. Data: free Taoswap API (no key) + CoinGecko public API for TAO/USD only. No figure is ever invented; unknown keys/subnets return clear errors.
- **Tech stack:** Next.js 14, React 18, TypeScript, Tailwind; Node CLI (fetch only, no dependencies beyond it).
- **Short pitch (go-to-market):** Target users are Bittensor subnet builders, validators and delegators who today have no quick, honest health check before building on or delegating to a subnet. TAO Lens is free, needs no key or account, and runs entirely on public APIs, so adoption costs nothing — distribution is X, the Bittensor Discord/forum and HackQuest project gallery, plus the CLI for developers and CI. It differentiates on honesty: documented health pillars, flagged anomalies, and clear errors instead of invented figures. Next steps after the hackathon: live deployment, per-subnet alerts, and a validator comparison view; monetisation, if any, would be a hosted pro tier — the core tool stays free.
- **What was built during the hackathon:** everything in this repo, built 27 Nov 2026 – 12 Jan 2027 window (new project, no pre-existing code).
- **Team:** Solo — DevFaysal (GitHub: ajfaysal, X: @0xFaysalAI), Bangladesh, 18+.

## Judging criteria (official, overall)

Market relevance & commercial potential 15% · Incentive mechanism design
30% · Suitability for Bittensor 10% · Technical execution 25% ·
Scalability & economic sustainability 10% · Go-to-market strategy 10%.
Track-specific criteria are on the HackQuest Judging page — check it at
submission time.

## Human steps, in order

1. ~~Upload `demo-video.mp4` to X from @0xFaysalAI and copy the post link.
   (X only — never YouTube.)~~ **Done** — https://x.com/0xFaysalAI/status/2131040752591585683
2. On HackQuest (owner's browser/account): register for the 2026 Bittensor
   Global Hackathon, create the Track 2 project, paste repo + X video link,
   overview and short pitch above, submit before **12 Jan 2027, 15:59 UTC**.
3. Share the project link on X after submission — the 5× $100 community
   prizes are decided by platform voting.
4. If it wins: KYC/sanctions check + on-chain USDC payout details come
   from the organisers — payment address etc. only then, only from the owner.

## Notes

- No testnet deployment is required for Track 2. Do not spend money or
  buy TAO for this submission.
- No win is guaranteed. This is one of several entries.
- Live test evidence (2026-12-10): TAO $149.95; 137 subnets; subnet 1 Apex
  health 51/100; Chutes #64 health 81/100; tao.bot 7d APY 6.15%; build
  passes (6 routes); CLI tested. Full results in `docs/TEST_RESULTS.md`.
