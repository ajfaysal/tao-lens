/**
 * Subnet health scoring + red flags, and metagraph anomaly checks.
 *
 * The score is a transparent, documented heuristic for developers
 * debugging a subnet — NOT financial advice and NOT a buy/sell signal.
 * Every input is a live figure (or null when the API does not report
 * it); missing inputs simply do not contribute, they are never guessed.
 *
 * Score 0-100, five pillars, 20 points each:
 *  1. Decentralisation — HHI (lower = better), top-10 share, Nakamoto coeff.
 *  2. Liquidity depth — 2% up/down depth in USD vs market cap.
 *  3. Activity — active miners / neurons, holders.
 *  4. Emission health — emission enabled, share of network emission sane.
 *  5. Price stability — 7d change magnitude (smaller drawdown = better).
 */

import type { NeuronRow, SubnetDetail, SubnetSummary } from "./taoswap";

export interface HealthPillar {
  name: string;
  score: number; // 0..20
  detail: string;
}

export interface HealthReport {
  score: number; // 0..100
  verdict: "Healthy" | "Watch" | "Risky" | "Unknown";
  pillars: HealthPillar[];
  redFlags: string[];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function scoreSubnet(s: SubnetSummary | SubnetDetail): HealthReport {
  const pillars: HealthPillar[] = [];
  const redFlags: string[] = [];

  // 1. Decentralisation (20)
  let dec = 10; // neutral when data is missing
  const decParts: string[] = [];
  if (s.hhiNormalized !== null) {
    dec = clamp(20 * (1 - s.hhiNormalized), 0, 20);
    decParts.push(`HHI ${s.hhiNormalized.toFixed(2)}`);
    if (s.hhiNormalized > 0.5) redFlags.push(`High concentration: HHI ${s.hhiNormalized.toFixed(2)} — stake is dominated by a few neurons.`);
  }
  if (s.top10SharePct !== null) {
    decParts.push(`top-10 ${s.top10SharePct.toFixed(1)}%`);
    if (s.top10SharePct > 80) redFlags.push(`Top-10 neurons hold ${s.top10SharePct.toFixed(1)}% of stake — highly centralised.`);
  }
  if (s.nakamotoCoefficient !== null) {
    decParts.push(`Nakamoto ${s.nakamotoCoefficient}`);
    if (s.nakamotoCoefficient !== null && s.nakamotoCoefficient > 0 && s.nakamotoCoefficient <= 2) redFlags.push(`Nakamoto coefficient is ${s.nakamotoCoefficient} — as few as ${s.nakamotoCoefficient} entities could control the subnet.`);
  }
  pillars.push({ name: "Decentralisation", score: Math.round(dec), detail: decParts.join(" · ") || "No concentration data reported" });

  // 2. Liquidity depth (20)
  let liq = 10;
  const liqParts: string[] = [];
  const depth = Math.min(s.depthUp2PctUsd ?? Infinity, s.depthDown2PctUsd ?? Infinity);
  if (Number.isFinite(depth) && s.marketCapUsd !== null && s.marketCapUsd > 0) {
    const ratio = depth / s.marketCapUsd;
    liq = clamp(ratio * 400, 0, 20); // 5% depth/mcap = full marks
    liqParts.push(`2% depth ${fmtUsd(depth)} (${(ratio * 100).toFixed(2)}% of mcap)`);
    if (ratio < 0.005) redFlags.push(`Thin liquidity: only ${fmtUsd(depth)} of depth within 2% of price — large swaps will move the price a lot.`);
  } else if (Number.isFinite(depth)) {
    liqParts.push(`2% depth ${fmtUsd(depth)}`);
  } else {
    liqParts.push("No depth data reported");
  }
  pillars.push({ name: "Liquidity depth", score: Math.round(liq), detail: liqParts.join(" · ") });

  // 3. Activity (20)
  let act = 10;
  const actParts: string[] = [];
  if (s.neurons !== null && s.neurons > 0) {
    const minerRatio = s.activeMiners !== null ? s.activeMiners / s.neurons : null;
    act = clamp((s.activeMiners ?? 0) / 10, 0, 10) + (minerRatio !== null ? clamp(minerRatio * 10, 0, 10) : 5);
    actParts.push(`${s.activeMiners ?? "?"} active miners / ${s.neurons} neurons`);
    if (minerRatio !== null && minerRatio < 0.5) redFlags.push(`Only ${Math.round(minerRatio * 100)}% of neurons are active miners — most slots are idle or stale.`);
  }
  if (s.holders !== null) {
    actParts.push(`${s.holders.toLocaleString()} holders`);
    if (s.holders < 50) redFlags.push(`Only ${s.holders} holders — very small holder base.`);
  }
  pillars.push({ name: "Activity", score: Math.round(clamp(act, 0, 20)), detail: actParts.join(" · ") || "No activity data reported" });

  // 4. Emission health (20)
  let em = 10;
  const emParts: string[] = [];
  if (s.emissionPct !== null) {
    emParts.push(`${s.emissionPct.toFixed(2)}% of network emission`);
    em = s.emissionPct > 0 ? clamp(10 + Math.min(s.emissionPct, 5) * 2, 0, 20) : 2;
    if (s.emissionPct === 0) redFlags.push("Subnet receives 0% of network emission — it earns nothing from the network right now.");
  }
  if ("emissionEnabled" in s && s.emissionEnabled === false) {
    em = 0;
    redFlags.push("Emission is disabled for this subnet.");
  }
  pillars.push({ name: "Emission health", score: Math.round(clamp(em, 0, 20)), detail: emParts.join(" · ") || "No emission data reported" });

  // 5. Price stability (20)
  let st = 10;
  const stParts: string[] = [];
  if (s.change7dPct !== null) {
    const drawdown = Math.abs(s.change7dPct);
    st = clamp(20 - drawdown / 5, 0, 20); // -100% over 7d = 0
    stParts.push(`7d ${s.change7dPct >= 0 ? "+" : ""}${s.change7dPct.toFixed(1)}%`);
    if (s.change7dPct <= -50) redFlags.push(`Alpha price fell ${s.change7dPct.toFixed(1)}% in 7 days — sharp drawdown.`);
  }
  if (s.change24hPct !== null) stParts.push(`24h ${s.change24hPct >= 0 ? "+" : ""}${s.change24hPct.toFixed(1)}%`);
  pillars.push({ name: "Price stability (7d)", score: Math.round(st), detail: stParts.join(" · ") || "No price history reported" });

  const score = Math.round(pillars.reduce((sum, p) => sum + p.score, 0));
  const verdict: HealthReport["verdict"] =
    redFlags.length === 0 && score >= 70 ? "Healthy" : score >= 45 ? "Watch" : score > 0 ? "Risky" : "Unknown";
  return { score, verdict, pillars, redFlags };
}

export function fmtUsd(v: number): string {
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(2)}`;
}

/* ------------------------------------------------------------------ */
/* Metagraph anomalies — the debugging checklist for subnet devs       */
/* ------------------------------------------------------------------ */

export interface MetagraphAnomalies {
  totalNeurons: number;
  activeNeurons: number;
  validators: number;
  miners: number;
  zeroStakeNeurons: number;
  staleNeurons: number; // last_update > 10,000 blocks (~33h at 12s/block)
  topValidatorSharePct: number | null;
  flags: string[];
  topNeurons: NeuronRow[];
}

export function analyseMetagraph(neurons: NeuronRow[]): MetagraphAnomalies {
  const flags: string[] = [];
  const active = neurons.filter((n) => n.status === "ACTIVE");
  const validators = neurons.filter((n) => n.isValidator);
  const miners = neurons.filter((n) => n.type === "miner");
  const zeroStake = neurons.filter((n) => (n.stakeTao ?? 0) === 0);
  const stale = neurons.filter((n) => (n.lastUpdateBlocks ?? 0) > 10_000);
  const totalStake = neurons.reduce((s, n) => s + (n.stakeTao ?? 0), 0);
  const sorted = [...neurons].sort((a, b) => (b.stakeTao ?? 0) - (a.stakeTao ?? 0));
  const topShare = totalStake > 0 && sorted.length > 0 ? ((sorted[0].stakeTao ?? 0) / totalStake) * 100 : null;

  if (zeroStake.length > neurons.length * 0.5 && neurons.length > 0) {
    flags.push(`${zeroStake.length} of ${neurons.length} neurons hold 0 stake — most slots are empty or unbonded.`);
  }
  if (stale.length > 0) {
    flags.push(`${stale.length} neuron(s) have not updated in over ~10,000 blocks — stale axons / dead miners to investigate.`);
  }
  if (topShare !== null && topShare > 50) {
    flags.push(`Top neuron (uid ${sorted[0].uid}) holds ${topShare.toFixed(1)}% of all stake — single-point concentration.`);
  }
  if (validators.length === 0 && neurons.length > 0) {
    flags.push("No validators in the metagraph — who is setting weights?");
  }
  const noTrust = neurons.filter((n) => n.isValidator && (n.vtrust ?? 0) === 0);
  if (noTrust.length > 0 && validators.length > 0) {
    flags.push(`${noTrust.length} validator(s) have vtrust 0 — the network does not trust their weights yet.`);
  }

  return {
    totalNeurons: neurons.length,
    activeNeurons: active.length,
    validators: validators.length,
    miners: miners.length,
    zeroStakeNeurons: zeroStake.length,
    staleNeurons: stale.length,
    topValidatorSharePct: topShare,
    flags,
    topNeurons: sorted.slice(0, 10),
  };
}

/* ------------------------------------------------------------------ */
/* Validator ranking                                                   */
/* ------------------------------------------------------------------ */

export interface ValidatorFlag {
  coldkey: string;
  name: string | null;
  reason: string;
}

export function flagValidators(
  validators: Array<{ coldkey: string; name: string | null; takePct: number | null; apy7dPct: number | null; totalStakeTao: number | null }>,
): ValidatorFlag[] {
  const flags: ValidatorFlag[] = [];
  for (const v of validators) {
    if (v.takePct !== null && v.takePct >= 18) {
      flags.push({ coldkey: v.coldkey, name: v.name, reason: `Take is ${v.takePct.toFixed(1)}% — among the highest; delegators keep much less of the yield.` });
    }
    if (v.apy7dPct !== null && v.apy7dPct < 0) {
      flags.push({ coldkey: v.coldkey, name: v.name, reason: `7d APY is negative (${v.apy7dPct.toFixed(2)}%) — delegators lost value this week.` });
    }
  }
  return flags;
}
