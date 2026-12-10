#!/usr/bin/env node
/**
 * TAO Lens CLI — the same analysis as the web app, for terminals and CI.
 *
 *   npm run cli -- network
 *   npm run cli -- subnets --sort health --limit 10
 *   npm run cli -- subnet 1
 *   npm run cli -- validators --sort apy7d --limit 10
 *   npm run cli -- coldkey 5GsbTgfvgCH4xdqSkiPb7EaBBFLHjWH5vfEALhJaewSFpZX9
 *
 * No API key, no account. Data: Taoswap free API (api.taoswap.org).
 * Node 18+ (global fetch). Output is plain text; add --json for JSON.
 */

const BASE = "https://api.taoswap.org";
const CG = "https://api.coingecko.com/api/v3/simple/price?ids=bittensor&vs_currencies=usd";

const args = process.argv.slice(2);
const json = args.includes("--json");
const cmd = args.find((a) => !a.startsWith("--") && a !== "node");
const rest = args.filter((a) => a !== cmd && a !== "--json");

function opt(name, def) {
  const i = rest.findIndex((a) => a === `--${name}`);
  return i >= 0 && rest[i + 1] ? rest[i + 1] : def;
}
function usd(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return "n/a";
  if (Math.abs(v) >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (Math.abs(v) >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (Math.abs(v) >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(2)}`;
}
function pct(v) {
  // Taoswap evolution/APY fields are already in percent units.
  return v === null || v === undefined ? "n/a" : `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
}
async function get(url) {
  const r = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} from ${url}`);
  return r.json();
}
async function taoUsd() {
  try {
    const d = await get(CG);
    return d?.bittensor?.usd ?? null;
  } catch {
    return null;
  }
}
function out(obj) {
  if (json) console.log(JSON.stringify(obj, null, 2));
  return obj;
}

async function network() {
  const [d, price] = await Promise.all([get(`${BASE}/network-stats/`), taoUsd()]);
  const o = {
    date: d.date, taoUsd: price,
    totalStakedTao: d.total_staked_tao, subnetsStakeTao: d.subnets_stake_tao,
    subnetsSharePct: d.subnets_share_pct, subnetsMarketCapTao: d.subnets_market_cap_tao,
    subnetRegCostTao: d.subnet_reg_cost_tao, totalAccounts: d.total_accounts,
  };
  if (json) return out(o);
  console.log(`TAO Lens — Bittensor network (${o.date})`);
  console.log(`  TAO price:        ${usd(price)}`);
  console.log(`  Total staked:     ${o.totalStakedTao?.toLocaleString()} TAO`);
  console.log(`  Staked in subnets:${o.subnetsStakeTao?.toLocaleString()} TAO (${o.subnetsSharePct}% of stake)`);
  console.log(`  Subnets mcap:     ${o.subnetsMarketCapTao?.toLocaleString()} TAO`);
  console.log(`  Subnet reg cost:  ${o.subnetRegCostTao} TAO`);
  console.log(`  Accounts:         ${o.totalAccounts?.toLocaleString()}`);
}

async function subnets() {
  const sort = opt("sort", "market_cap");
  const limit = Number(opt("limit", "10"));
  const price = await taoUsd();
  const d = await get(`${BASE}/v2/subnets/?page=1&page_size=100`);
  let rows = (d.results ?? []).map((s) => ({
    netuid: s.id, name: s.name, priceTao: s.price,
    priceUsd: s.price !== null && price !== null ? s.price * price : null,
    change24h: s.price_evolution_h_24, change7d: s.price_evolution_d_7,
    marketCapUsd: s.market_cap !== null && price !== null ? s.market_cap * price : null,
    emissionPct: s.emission_percent, holders: s.holders_count,
    hhi: s.hhi_normalized, top10: s.top10_share,
    activeMiners: s.active_miners, neurons: s.neurons,
    depthUp: s.depth_up_2pct_usd, depthDown: s.depth_down_2pct_usd,
  }));
  // Health proxy, same five pillars as the web app (0-100, simplified):
  // decentralisation (HHI), liquidity depth/mcap, activity, emission, 7d stability.
  const health = (r) => {
    const dec = r.hhi === null || r.hhi === undefined ? 10 : Math.max(0, Math.min(20, 20 * (1 - r.hhi)));
    const depth = Math.min(r.depthUp ?? Infinity, r.depthDown ?? Infinity);
    const liq = Number.isFinite(depth) && r.marketCapUsd ? Math.max(0, Math.min(20, (depth / r.marketCapUsd) * 400)) : 10;
    const act = Math.max(0, Math.min(20, (r.activeMiners ?? 0) / 10 + ((r.activeMiners ?? 0) / Math.max(r.neurons ?? 1, 1)) * 10));
    const em = r.emissionPct === null || r.emissionPct === undefined ? 10 : (r.emissionPct > 0 ? Math.max(0, Math.min(20, 10 + Math.min(r.emissionPct, 5) * 2)) : 2);
    const st = r.change7d === null || r.change7d === undefined ? 10 : Math.max(0, Math.min(20, 20 - Math.abs(r.change7d) / 5));
    return Math.round(dec + liq + act + em + st);
  };
  const key = { market_cap: (r) => r.marketCapUsd ?? -1, emission: (r) => r.emissionPct ?? -1, change24h: (r) => r.change24h ?? -9, change7d: (r) => r.change7d ?? -9, holders: (r) => r.holders ?? -1, health }[sort] ?? ((r) => r.marketCapUsd ?? -1);
  rows = rows.sort((a, b) => key(b) - key(a)).slice(0, limit);
  if (json) return out(rows);
  console.log(`TAO Lens — top ${rows.length} subnets by ${sort} (TAO ${usd(price)})`);
  for (const r of rows) {
    console.log(`  #${r.netuid} ${r.name ?? "Unnamed"} — ${r.priceTao?.toFixed(6) ?? "n/a"} TAO (${usd(r.priceUsd)}) · 24h ${pct(r.change24h)} · 7d ${pct(r.change7d)} · mcap ${usd(r.marketCapUsd)} · emission ${r.emissionPct?.toFixed(2) ?? "n/a"}% · HHI ${r.hhi?.toFixed(2) ?? "n/a"} · health ${health(r)}/100`);
  }
}

async function subnet() {
  const netuid = rest[0];
  if (!/^\d+$/.test(netuid ?? "")) throw new Error("usage: npm run cli -- subnet <netuid>  (e.g. subnet 1)");
  const [d, m, price] = await Promise.all([
    get(`${BASE}/v2/subnets/${netuid}/`), get(`${BASE}/metagraph/${netuid}/`), taoUsd(),
  ]);
  const priceUsd = d.price !== null && price !== null ? d.price * price : null;
  const neurons = m.neurons ?? [];
  const stale = neurons.filter((n) => (n.last_update ?? 0) > 10000).length;
  const zeroStake = neurons.filter((n) => (n.stake ?? 0) === 0).length;
  const o = {
    netuid: d.id, name: d.name, priceTao: d.price, priceUsd,
    change24hPct: d.price_evolution_h_24,
    change7dPct: d.price_evolution_d_7,
    emissionPct: d.emission_percent, marketCapUsd: d.market_cap !== null && price !== null ? d.market_cap * price : null,
    neurons: neurons.length, activeMiners: d.active_miners, holders: d.holders_count,
    hhi: d.hhi_normalized, top10SharePct: d.top10_share !== null ? d.top10_share * 100 : null,
    nakamoto: d.nakamoto_coefficient, zeroStakeNeurons: zeroStake, staleNeurons: stale,
  };
  if (json) return out(o);
  console.log(`TAO Lens — subnet ${o.netuid} ${o.name}`);
  console.log(`  Alpha price:  ${o.priceTao?.toFixed(6)} TAO (${usd(o.priceUsd)}) · 24h ${o.change24hPct !== null ? `${o.change24hPct.toFixed(1)}%` : "n/a"} · 7d ${o.change7dPct !== null ? `${o.change7dPct.toFixed(1)}%` : "n/a"}`);
  console.log(`  Mcap:         ${usd(o.marketCapUsd)} · emission ${o.emissionPct?.toFixed(2) ?? "n/a"}% · holders ${o.holders ?? "n/a"}`);
  console.log(`  HHI:          ${o.hhi?.toFixed(2) ?? "n/a"} · top-10 share ${o.top10SharePct?.toFixed(1) ?? "n/a"}% · Nakamoto ${o.nakamoto ?? "n/a"}`);
  console.log(`  Metagraph:    ${o.neurons} neurons · ${o.activeMiners ?? "?"} active miners · ${o.zeroStakeNeurons} zero-stake · ${o.staleNeurons} stale (>10k blocks)`);
  if (o.hhi !== null && o.hhi > 0.5) console.log("  FLAG: high concentration (HHI > 0.5)");
  if (o.staleNeurons > 0) console.log(`  FLAG: ${o.staleNeurons} stale neuron(s) — investigate dead axons`);
}

async function validators() {
  const sort = opt("sort", "apy7d");
  const limit = Number(opt("limit", "10"));
  const d = await get(`${BASE}/v2/validators/?page=1&page_size=100`);
  let rows = (d.results ?? []).map((v) => ({
    name: v.identity?.name ?? null, coldkey: v.validator_coldkey,
    takePct: v.take,
    apy7dPct: v.apy_7d,
    apy30dPct: v.apy_30d,
    totalStakeTao: v.total_stake,
  }));
  const key = { apy7d: (r) => r.apy7dPct ?? -9999, apy30d: (r) => r.apy30dPct ?? -9999, stake: (r) => r.totalStakeTao ?? -1, take: (r) => r.takePct ?? -1 }[sort] ?? ((r) => r.apy7dPct ?? -9999);
  rows = rows.sort((a, b) => key(b) - key(a)).slice(0, limit);
  if (json) return out(rows);
  console.log(`TAO Lens — top ${rows.length} validators by ${sort}`);
  for (const r of rows) {
    console.log(`  ${r.name ?? "Unnamed"} — take ${r.takePct?.toFixed(1) ?? "n/a"}% · 7d APY ${r.apy7dPct?.toFixed(2) ?? "n/a"}% · 30d APY ${r.apy30dPct?.toFixed(2) ?? "n/a"}% · stake ${r.totalStakeTao?.toLocaleString() ?? "n/a"} TAO`);
  }
}

async function coldkey() {
  const key = rest[0];
  if (!key || key.length < 10) throw new Error("usage: npm run cli -- coldkey <ss58 coldkey>");
  const d = await get(`${BASE}/portfolio-balance/?account=${encodeURIComponent(key)}`);
  if (d.account_known !== true || !Array.isArray(d.results) || d.results.length === 0) {
    throw new Error("No stake found for this coldkey — unknown, unstaked, or mistyped.");
  }
  const last = d.results[d.results.length - 1];
  const rao = (v) => (v === null || v === undefined ? null : v / 1e9);
  const vc = d.value_change ?? {};
  const o = {
    coldkey: key, asOf: last.date, totalTao: rao(last.total_tao), totalUsd: last.total_usd,
    freeTao: rao(last.free), stakedTao: rao(last.staked_tao), stakedAlphaInTao: rao(last.staked_alpha_in_tao),
    change24hUsdPct: vc["24h"]?.usd_pct ?? null, change7dUsdPct: vc["7d"]?.usd_pct ?? null, change30dUsdPct: vc["30d"]?.usd_pct ?? null,
    rank: d.rank?.rank ?? null, totalAccounts: d.rank?.total_accounts ?? null,
    heldNetuids: d.held_netuids ?? [],
  };
  if (json) return out(o);
  console.log(`TAO Lens — coldkey ${key} (as of ${o.asOf})`);
  console.log(`  Total: ${o.totalTao?.toFixed(4) ?? "n/a"} TAO (${usd(o.totalUsd)}) · free ${o.freeTao?.toFixed(4) ?? "n/a"} TAO · staked ${o.stakedTao?.toFixed(4) ?? "n/a"} TAO · alpha in TAO ${o.stakedAlphaInTao?.toFixed(4) ?? "n/a"}`);
  console.log(`  Value change (USD): 24h ${pct(o.change24hUsdPct)} · 7d ${pct(o.change7dUsdPct)} · 30d ${pct(o.change30dUsdPct)}`);
  console.log(`  Rank: #${o.rank?.toLocaleString() ?? "n/a"} of ${o.totalAccounts?.toLocaleString() ?? "n/a"} accounts · netuids with recorded positions (${o.heldNetuids.length}): ${o.heldNetuids.join(", ") || "none"}`);
}

const cmds = { network, subnets, subnet, validators, coldkey };
if (!cmd || !cmds[cmd]) {
  console.log("TAO Lens CLI — Bittensor dev tool (free Taoswap API, no key)");
  console.log("  npm run cli -- network | subnets [--sort market_cap|emission|change24h|change7d|holders|health] [--limit N]");
  console.log("  npm run cli -- subnet <netuid> | validators [--sort apy7d|apy30d|stake|take] [--limit N] | coldkey <ss58>");
  console.log("  Add --json for machine-readable output.");
  process.exit(cmd ? 1 : 0);
}
cmds[cmd]().catch((e) => { console.error(`Error: ${e.message}`); process.exit(1); });
