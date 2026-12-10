/**
 * Taoswap free Bittensor API client.
 *
 * - Base: https://api.taoswap.org — NO API key, NO account, NO sign-up
 *   (https://docs.taoswap.org — "free Bittensor API, open to anyone").
 * - Also uses CoinGecko public API (no key) for the TAO/USD price only.
 * - Upstream failures surface as TaoswapError with the HTTP status;
 *   the caller turns them into a 502 with a human-readable message.
 * - No figures are ever invented: a failed or missing field comes back
 *   as null / throws, never a guess.
 */

export class TaoswapError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "TaoswapError";
    this.status = status;
  }
}

const TAOSWAP_BASE = "https://api.taoswap.org";
const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

async function fetchJson(url: string, source: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(20_000),
    });
  } catch (err) {
    throw new TaoswapError(
      `${source} is unreachable (${err instanceof Error ? err.message : "network error"}). Check your connection and try again.`,
      0,
    );
  }
  if (!res.ok) {
    throw new TaoswapError(
      `${source} returned HTTP ${res.status}. The upstream API may be down or rate-limiting.`,
      res.status,
    );
  }
  return res.json() as Promise<unknown>;
}

export function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/* ------------------------------------------------------------------ */
/* Types (only the fields we use)                                    */
/* ------------------------------------------------------------------ */

export interface SubnetSummary {
  netuid: number;
  name: string | null;
  symbol: string | null;
  priceTao: number | null; // alpha price in TAO
  priceUsd: number | null; // computed: priceTao * taoUsd, null if either missing
  change1hPct: number | null;
  change24hPct: number | null;
  change7dPct: number | null;
  change30dPct: number | null;
  marketCapTao: number | null;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number | null;
  emissionPct: number | null; // share of network emission, %
  emissionValue: number | null;
  taoInPool: number | null;
  alphaInPool: number | null;
  neurons: number | null;
  activeMiners: number | null;
  holders: number | null;
  top10SharePct: number | null;
  hhiNormalized: number | null; // 0..1, 1 = fully concentrated
  nakamotoCoefficient: number | null;
  tempo: number | null;
  blocksSinceEpoch: number | null;
  registrationCostTao: number | null;
  depthUp2PctUsd: number | null;
  depthDown2PctUsd: number | null;
  sparkline7d: number[];
}

export interface SubnetDetail extends SubnetSummary {
  owner: string | null;
  registeredAt: string | null;
  emissionEnabled: boolean | null;
  alphaOutstanding: number | null;
  totalSupply: number | null;
  alphaBurned: number | null;
  rootProportion: number | null;
  inflow: number | null;
  outflow: number | null;
}

export interface ValidatorSummary {
  coldkey: string;
  hotkey: string;
  name: string | null;
  takePct: number | null; // validator commission, %
  apy7dPct: number | null;
  apr7dPct: number | null;
  apy30dPct: number | null;
  apy90dPct: number | null;
  totalStakeTao: number | null;
  rootRegistered: boolean | null;
  yieldsAsOf: string | null;
}

export interface NeuronRow {
  uid: number;
  type: string | null; // "miner" | "validator"
  status: string | null;
  hotkey: string;
  coldkey: string;
  stakeTao: number | null;
  vtrust: number | null; // 0..1
  consensus: number | null; // 0..1
  dividends: number | null; // 0..1
  incentive: number | null; // 0..1
  emissionTao: number | null;
  dailyRewardsUsd: number | null;
  lastUpdateBlocks: number | null; // blocks since last update (staleness)
  isValidator: boolean;
}

export interface NetworkStats {
  date: string | null;
  totalStakedTao: number | null;
  subnetsStakeTao: number | null;
  rootStakeTao: number | null;
  subnetsSharePct: number | null;
  subnetsMarketCapTao: number | null;
  subnetRegCostTao: number | null;
  totalAccounts: number | null;
  newAccountsToday: number | null;
  taoPriceUsd: number | null;
}

/* ------------------------------------------------------------------ */
/* Parsing                                                            */
/* ------------------------------------------------------------------ */

function parseSubnet(d: Record<string, unknown>, taoUsd: number | null): SubnetSummary {
  const priceTao = num(d.price);
  return {
    netuid: Number(d.id ?? -1),
    name: str(d.name),
    symbol: str(d.symbol),
    priceTao,
    priceUsd: priceTao !== null && taoUsd !== null ? priceTao * taoUsd : null,
    // Taoswap evolution fields are already in percent units (verified
    // against sparkline_7d: e.g. subnet 1 evol7d -1.75 vs sparkline -1.93%).
    change1hPct: num(d.price_evolution_h_1),
    change24hPct: num(d.price_evolution_h_24),
    change7dPct: num(d.price_evolution_d_7),
    change30dPct: num(d.price_evolution_d_30),
    marketCapTao: num(d.market_cap),
    marketCapUsd:
      num(d.market_cap) !== null && taoUsd !== null ? (num(d.market_cap) as number) * taoUsd : null,
    fdvUsd: num(d.fdv_usd),
    volume24hUsd: num(d.volume_24h_usd),
    emissionPct: num(d.emission_percent), // already %, sums to ~100 across subnets
    emissionValue: num(d.emission_value),
    taoInPool: num(d.tao_in_pool),
    alphaInPool: num(d.alpha_in_pool),
    neurons: num(d.neurons),
    activeMiners: num(d.active_miners),
    holders: num(d.holders_count),
    top10SharePct: pct01(num(d.top10_share)),
    hhiNormalized: num(d.hhi_normalized),
    nakamotoCoefficient: num(d.nakamoto_coefficient),
    tempo: num(d.tempo),
    blocksSinceEpoch: num(d.blocks_since_epoch),
    registrationCostTao: num(d.registration_cost),
    depthUp2PctUsd: num(d.depth_up_2pct_usd),
    depthDown2PctUsd: num(d.depth_down_2pct_usd),
    sparkline7d: Array.isArray(d.sparkline_7d)
      ? (d.sparkline_7d as unknown[]).map((v) => num(v)).filter((v): v is number => v !== null)
      : [],
  };
}

/** Taoswap evolutions are fractions (e.g. -0.068 = -6.8%). Convert to %. */
function pct(v: number | null): number | null {
  return v === null ? null : v * 100;
}

/** top10_share is a 0..1 fraction; convert to %. */
function pct01(v: number | null): number | null {
  return v === null ? null : v * 100;
}

function parseValidator(d: Record<string, unknown>): ValidatorSummary {
  const identity = (d.identity ?? {}) as Record<string, unknown>;
  return {
    coldkey: str(d.validator_coldkey) ?? "",
    hotkey: str(d.validator_hotkey) ?? "",
    name: str(identity.name),
    // All already in percent units on Taoswap (take max 18, apr_7d ~6.15).
    takePct: num(d.take),
    apy7dPct: num(d.apy_7d),
    apr7dPct: num(d.apr_7d),
    apy30dPct: num(d.apy_30d),
    apy90dPct: num(d.apy_90d),
    totalStakeTao: num(d.total_stake),
    rootRegistered: typeof d.root_registered === "boolean" ? d.root_registered : null,
    yieldsAsOf: str(d.yields_as_of),
  };
}

/* ------------------------------------------------------------------ */
/* API calls                                                          */
/* ------------------------------------------------------------------ */

/** TAO/USD from CoinGecko public API (no key). Falls back to Taoswap price-history. */
export async function getTaoUsd(): Promise<number | null> {
  try {
    const data = (await fetchJson(
      `${COINGECKO_BASE}/simple/price?ids=bittensor&vs_currencies=usd`,
      "CoinGecko",
    )) as { bittensor?: { usd?: unknown } };
    return num(data.bittensor?.usd);
  } catch {
    try {
      const data = (await fetchJson(
        `${TAOSWAP_BASE}/price-history/?limit=1`,
        "Taoswap",
      )) as { results?: Array<{ price?: unknown }> };
      return num(data.results?.[0]?.price);
    } catch {
      return null;
    }
  }
}

/** All subnets, paginated by the API (page_size up to 100). */
export async function listSubnets(taoUsd: number | null): Promise<SubnetSummary[]> {
  const out: SubnetSummary[] = [];
  let page = 1;
  for (;;) {
    const data = (await fetchJson(
      `${TAOSWAP_BASE}/v2/subnets/?page=${page}&page_size=100`,
      "Taoswap",
    )) as { results?: Array<Record<string, unknown>>; next?: unknown };
    for (const row of data.results ?? []) out.push(parseSubnet(row, taoUsd));
    if (!data.next || page >= 5) break;
    page += 1;
  }
  return out;
}

export async function getSubnet(netuid: number, taoUsd: number | null): Promise<SubnetDetail> {
  const d = (await fetchJson(
    `${TAOSWAP_BASE}/v2/subnets/${netuid}/`,
    "Taoswap",
  )) as Record<string, unknown>;
  const base = parseSubnet(d, taoUsd);
  return {
    ...base,
    owner: str(d.owner),
    registeredAt: str(d.registered_at),
    emissionEnabled: typeof d.emission_is_enabled === "boolean" ? d.emission_is_enabled : null,
    alphaOutstanding: num(d.alpha_outstanding),
    totalSupply: num(d.total_supply),
    alphaBurned: num(d.total_alpha_burned),
    rootProportion: pct01(num(d.root_proportion)),
    inflow: num(d.inflow),
    outflow: num(d.outflow),
  };
}

export async function listValidators(): Promise<ValidatorSummary[]> {
  const out: ValidatorSummary[] = [];
  let page = 1;
  for (;;) {
    const data = (await fetchJson(
      `${TAOSWAP_BASE}/v2/validators/?page=${page}&page_size=100`,
      "Taoswap",
    )) as { results?: Array<Record<string, unknown>>; next?: unknown };
    for (const row of data.results ?? []) out.push(parseValidator(row));
    if (!data.next || page >= 3) break;
    page += 1;
  }
  return out;
}

export async function getMetagraph(netuid: number): Promise<{ subnet: { id: number; name: string | null }; count: number; neurons: NeuronRow[] }> {
  const data = (await fetchJson(
    `${TAOSWAP_BASE}/metagraph/${netuid}/`,
    "Taoswap",
  )) as {
    subnet?: { id?: unknown; name?: unknown };
    count?: unknown;
    neurons?: Array<Record<string, unknown>>;
  };
  const neurons: NeuronRow[] = (data.neurons ?? []).map((n) => ({
    uid: Number(n.uid ?? -1),
    type: str(n.type),
    status: str(n.status),
    hotkey: str(n.hotkey) ?? "",
    coldkey: str(n.coldkey) ?? "",
    stakeTao: num(n.stake),
    vtrust: num(n.vtrust),
    consensus: num(n.consensus),
    dividends: num(n.dividends),
    incentive: num(n.incentive),
    emissionTao: num(n.emission_tao),
    dailyRewardsUsd: num(n.daily_rewards_usd),
    lastUpdateBlocks: num(n.last_update),
    isValidator: n.is_validator === true,
  }));
  return {
    subnet: { id: Number(data.subnet?.id ?? netuid), name: str(data.subnet?.name) },
    count: Number(data.count ?? neurons.length),
    neurons,
  };
}

export async function getNetworkStats(taoUsd: number | null): Promise<NetworkStats> {
  const data = (await fetchJson(
    `${TAOSWAP_BASE}/network-stats/`,
    "Taoswap",
  )) as Record<string, unknown>;
  return {
    date: str(data.date),
    totalStakedTao: num(data.total_staked_tao),
    subnetsStakeTao: num(data.subnets_stake_tao),
    rootStakeTao: num(data.root_stake_tao),
    subnetsSharePct: num(data.subnets_share_pct),
    subnetsMarketCapTao: num(data.subnets_market_cap_tao),
    subnetRegCostTao: num(data.subnet_reg_cost_tao),
    totalAccounts: num(data.total_accounts),
    newAccountsToday: num(data.new_accounts_today),
    taoPriceUsd: taoUsd,
  };
}

export interface ColdkeyPortfolio {
  coldkey: string;
  asOf: string | null;
  totalTao: number | null;
  totalUsd: number | null;
  freeTao: number | null;
  stakedTao: number | null;
  stakedAlphaInTao: number | null;
  change24hUsdPct: number | null;
  change7dUsdPct: number | null;
  change30dUsdPct: number | null;
  rank: number | null;
  rankAlpha: number | null;
  totalAccounts: number | null;
  heldNetuids: number[];
}

/**
 * Stake portfolio for an ss58 coldkey.
 * Taoswap /portfolio-balance/ returns a DAILY TIME SERIES (366 rows);
 * amounts are in rao (1 TAO = 1e9 rao). We report the LATEST row only.
 * Unknown keys have account_known=false and empty results -> null.
 * There is no per-subnet alpha breakdown in this endpoint, so none is
 * invented: held_netuids is reported as "netuids with recorded positions".
 */
export async function getColdkeyPortfolio(coldkey: string, _taoUsd: number | null): Promise<ColdkeyPortfolio | null> {
  const data = (await fetchJson(
    `${TAOSWAP_BASE}/portfolio-balance/?account=${encodeURIComponent(coldkey)}`,
    "Taoswap",
  )) as Record<string, unknown>;
  if (data.account_known !== true) return null;
  const rows = (data.results ?? []) as Array<Record<string, unknown>>;
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const last = rows[rows.length - 1];
  const rao = (v: unknown): number | null => {
    const n = num(v);
    return n === null ? null : n / 1e9;
  };
  const vc = (data.value_change ?? {}) as Record<string, Record<string, unknown>>;
  const rank = (data.rank ?? {}) as Record<string, unknown>;
  return {
    coldkey,
    asOf: str(last.date),
    totalTao: rao(last.total_tao),
    totalUsd: num(last.total_usd),
    freeTao: rao(last.free),
    stakedTao: rao(last.staked_tao),
    stakedAlphaInTao: rao(last.staked_alpha_in_tao),
    change24hUsdPct: num(vc["24h"]?.usd_pct),
    change7dUsdPct: num(vc["7d"]?.usd_pct),
    change30dUsdPct: num(vc["30d"]?.usd_pct),
    rank: num(rank.rank),
    rankAlpha: num(rank.rank_alpha),
    totalAccounts: num(rank.total_accounts),
    heldNetuids: Array.isArray(data.held_netuids)
      ? (data.held_netuids as unknown[]).map((v) => Number(v)).filter((v) => Number.isInteger(v))
      : [],
  };
}

export function taoswapSubnetUrl(netuid: number): string {
  return `https://taoswap.org/subnets/${netuid}`;
}

export function taostatsSubnetUrl(netuid: number): string {
  return `https://taostats.io/subnets/${netuid}`;
}
