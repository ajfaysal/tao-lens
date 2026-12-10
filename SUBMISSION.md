# TAO Lens — Submission Package (NOT submitted yet)

**Hackathon:** 2026 Bittensor Global Hackathon (Federation, on HackQuest)
**Track:** 2 — Developer Tools & Infrastructure
**Official page:** https://www.hackquest.io/hackathons/2026-Bittensor-Global-Hackathon
**Deadline:** 12 Jan 2027, 11:59 PM UTC+8 (15:59 UTC)
**Prizes (track):** 1st $1,500 · 2nd $1,000 · 5× $100 community prizes
(community prizes by platform voting). Total pool $17,000.
**Payout:** on-chain USDC within 30 days of winner announcement, subject
to KYC/sanctions verification.

## Status: ready to submit, except two human steps

| Item | Status |
|---|---|
| App built + tested (live data) | Done — `~/workspace/hackathons/bittensor-dev-tool/`, local git commit (see below) |
| Screenshots (4, real) | Done — `public/screenshots/` |
| Demo video ≤3 min | Done — `demo-video.mp4` + `narration.mp3` (Helio male voice) |
| README / DEMO_SCRIPT / TEST_RESULTS | Done |
| CLI (`npm run cli`) | Done, tested |
| GitHub repo `ajfaysal/tao-lens` | **NOT created — human step.** The GitHub App cannot create repos (403). Create on github.com, then push the local commit. |
| HackQuest submission | **NOT submitted — human step.** Needs the owner's HackQuest account; submit from the owner's browser. |

## Suggested submission fields

- **Project name:** TAO Lens
- **One-line pitch:** Bittensor subnet health & validator analyser — live health scores, metagraph anomaly checks, validator APY ranking and coldkey stake analysis, free API, no key, no funds moved.
- **Track:** Developer Tools & Infrastructure (Track 2)
- **GitHub repo:** https://github.com/ajfaysal/tao-lens (create first — see above)
- **Demo video:** `demo-video.mp4` (upload to YouTube / Loom / X first; link goes here)
- **Short pitch / description:** See README.md — subnet explorer (137 live subnets), 0–100 health score from five documented pillars, metagraph anomaly checklist (zero-stake / stale neurons, concentration), validator APY ranking with high-take flags, read-only coldkey stake analyser, plus a CLI with `--json` output. Data from the free Taoswap API (no key) and CoinGecko public API. No figure is ever invented; unknown keys/subnets return clear errors.
- **Tech stack:** Next.js 14, React 18, TypeScript, Tailwind; Node CLI (no dependencies beyond fetch).
- **What was built during the hackathon:** everything in this repo (27 Nov 2026 – 12 Jan 2027 window).

## Human steps, in order

1. Create GitHub repo `ajfaysal/tao-lens` (public) on github.com.
2. Push the local commit (branch `main`) to it; verify the README renders
   and the screenshots are visible.
3. Upload `demo-video.mp4` to YouTube (unlisted is fine) or Loom; copy link.
4. On HackQuest (owner's browser/account): register for the hackathon,
   create the Track 2 project, paste repo + video links, overview and
   pitch above, submit before 12 Jan 2027 15:59 UTC.
5. If it wins: KYC/sanctions check + on-chain USDC payout details come
   from the organisers — payment address etc. only then, only from the owner.

## Notes for the owner

- No testnet deployment is required for Track 2 (the NetUID requirement
  is Track 1 only). Do not spend money or buy TAO for this submission.
- Community prizes ($100 × 5) are decided by community voting on the
  HackQuest platform — sharing the project link on X after submission
  helps; X is connected via WoopSocial (@0xFaysalAI).
- No win is guaranteed. This is one of many volume entries.
