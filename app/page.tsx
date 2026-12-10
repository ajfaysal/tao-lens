"use client";

import { useCallback, useEffect, useState } from "react";

/* ---------- formatting helpers ---------- */

function usd(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "n/a";
  if (Math.abs(v) >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (Math.abs(v) >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (Math.abs(v) >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(2)}`;
}
function tao(v: number | null | undefined, d = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "n/a";
  return `${v.toLocaleString("en-US", { maximumFractionDigits: d })} τ`;
}
function pct(v: number | null | undefined, d = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "n/a";
  return `${v >= 0 ? "+" : ""}${v.toFixed(d)}%`;
}
function shortKey(k: string): string {
  return k.length > 16 ? `${k.slice(0, 6)}…${k.slice(-4)}` : k;
}
function verdictColor(v: string): string {
  if (v === "Healthy") return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  if (v === "Watch") return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  return "bg-red-500/15 text-red-300 border-red-500/30";
}

/* ---------- types (mirror lib/taoswap.ts) ---------- */

interface SubnetRow {
  netuid: number;
  name: string | null;
  priceTao: number | null;
  priceUsd: number | null;
  change24hPct: number | null;
  change7dPct: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  emissionPct: number | null;
  neurons: number | null;
  activeMiners: number | null;
  holders: number | null;
  healthScore: number;
  verdict: string;
  redFlags: string[];
}
interface HealthPillar { name: string; score: number; detail: string }
interface SubnetReport {
  subnet: SubnetRow & {
    owner: string | null; registeredAt: string | null; emissionEnabled: boolean | null;
    alphaInPool: number | null; taoInPool: number | null; top10SharePct: number | null;
    hhiNormalized: number | null; nakamotoCoefficient: number | null; tempo: number | null;
    depthUp2PctUsd: number | null; depthDown2PctUsd: number | null; fdvUsd: number | null;
  };
  health: { score: number; verdict: string; pillars: HealthPillar[]; redFlags: string[] };
  metagraph: {
    totalNeurons: number; activeNeurons: number; validators: number; miners: number;
    zeroStakeNeurons: number; staleNeurons: number; topValidatorSharePct: number | null;
    flags: string[];
    topNeurons: Array<{ uid: number; type: string | null; status: string | null; hotkey: string; stakeTao: number | null; vtrust: number | null; incentive: number | null; emissionTao: number | null; lastUpdateBlocks: number | null }>;
  };
}
interface ValidatorRow {
  coldkey: string; hotkey: string; name: string | null; takePct: number | null;
  apy7dPct: number | null; apy30dPct: number | null; totalStakeTao: number | null; rootRegistered: boolean | null;
}
interface NetworkStats {
  date: string | null; totalStakedTao: number | null; subnetsStakeTao: number | null;
  rootStakeTao: number | null; subnetsSharePct: number | null; subnetsMarketCapTao: number | null;
  subnetRegCostTao: number | null; totalAccounts: number | null; newAccountsToday: number | null; taoPriceUsd: number | null;
}

type Tab = "subnets" | "health" | "validators" | "coldkey";

export default function Home() {
  const [tab, setTab] = useState<Tab>("subnets");
  const [network, setNetwork] = useState<NetworkStats | null>(null);
  const [networkErr, setNetworkErr] = useState<string | null>(null);

  const [subnets, setSubnets] = useState<SubnetRow[]>([]);
  const [subnetsLoading, setSubnetsLoading] = useState(false);
  const [subnetsErr, setSubnetsErr] = useState<string | null>(null);
  const [sort, setSort] = useState("market_cap");
  const [query, setQuery] = useState("");

  const [netuid, setNetuid] = useState("1");
  const [report, setReport] = useState<SubnetReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportErr, setReportErr] = useState<string | null>(null);

  const [validators, setValidators] = useState<ValidatorRow[]>([]);
  const [valLoading, setValLoading] = useState(false);
  const [valErr, setValErr] = useState<string | null>(null);
  const [valSort, setValSort] = useState("apy7d");

  const [coldkey, setColdkey] = useState("");
  const [portfolio, setPortfolio] = useState<{ asOf: string | null; totalTao: number | null; totalUsd: number | null; freeTao: number | null; stakedTao: number | null; stakedAlphaInTao: number | null; change24hUsdPct: number | null; change7dUsdPct: number | null; change30dUsdPct: number | null; rank: number | null; rankAlpha: number | null; totalAccounts: number | null; heldNetuids: number[] } | null>(null);
  const [pfLoading, setPfLoading] = useState(false);
  const [pfErr, setPfErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/network")
      .then((r) => r.json())
      .then((d) => (d.ok ? setNetwork(d.stats) : setNetworkErr(d.error)))
      .catch((e) => setNetworkErr(String(e)));
  }, []);

  const loadSubnets = useCallback(async () => {
    setSubnetsLoading(true);
    setSubnetsErr(null);
    try {
      const r = await fetch(`/api/subnets?sort=${sort}&q=${encodeURIComponent(query)}&limit=50`);
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setSubnets(d.subnets);
    } catch (e) {
      setSubnetsErr(e instanceof Error ? e.message : "Failed to load subnets.");
    } finally {
      setSubnetsLoading(false);
    }
  }, [sort, query]);

  useEffect(() => { loadSubnets(); }, [loadSubnets]);

  const loadReport = useCallback(async (uid: string) => {
    setReportLoading(true);
    setReportErr(null);
    setReport(null);
    try {
      const r = await fetch(`/api/subnet?netuid=${encodeURIComponent(uid)}`);
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setReport(d);
    } catch (e) {
      setReportErr(e instanceof Error ? e.message : "Failed to load subnet.");
    } finally {
      setReportLoading(false);
    }
  }, []);

  const loadValidators = useCallback(async () => {
    setValLoading(true);
    setValErr(null);
    try {
      const r = await fetch(`/api/validators?sort=${valSort}&limit=50`);
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setValidators(d.validators);
    } catch (e) {
      setValErr(e instanceof Error ? e.message : "Failed to load validators.");
    } finally {
      setValLoading(false);
    }
  }, [valSort]);

  useEffect(() => { if (tab === "validators") loadValidators(); }, [tab, loadValidators]);

  const loadPortfolio = useCallback(async () => {
    setPfLoading(true);
    setPfErr(null);
    setPortfolio(null);
    try {
      const r = await fetch(`/api/coldkey?coldkey=${encodeURIComponent(coldkey.trim())}`);
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setPortfolio(d.portfolio);
    } catch (e) {
      setPfErr(e instanceof Error ? e.message : "Failed to load portfolio.");
    } finally {
      setPfLoading(false);
    }
  }, [coldkey]);

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "subnets", label: "Subnet explorer" },
    { id: "health", label: "Subnet health check" },
    { id: "validators", label: "Validator analyser" },
    { id: "coldkey", label: "Coldkey stake" },
  ];

  return (
    <div className="space-y-6">
      {/* Network strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "TAO price", value: network?.taoPriceUsd ? usd(network.taoPriceUsd) : "n/a" },
          { label: "Total staked", value: tao(network?.totalStakedTao, 0) },
          { label: "Staked in subnets", value: network?.subnetsSharePct !== null && network?.subnetsSharePct !== undefined ? `${network.subnetsSharePct.toFixed(1)}%` : "n/a" },
          { label: "Subnets mcap", value: tao(network?.subnetsMarketCapTao, 0) },
          { label: "Subnet reg. cost", value: tao(network?.subnetRegCostTao) },
          { label: "Accounts", value: network?.totalAccounts?.toLocaleString() ?? "n/a" },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-ink-700/60 bg-ink-900 px-4 py-3">
            <p className="text-xs text-slate-400">{c.label}</p>
            <p className="mt-1 font-mono text-lg font-bold text-white">{c.value}</p>
          </div>
        ))}
      </section>
      {networkErr && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-300">{networkErr}</p>}
      {network?.date && <p className="text-xs text-slate-500">Network stats as of {network.date}. Source: api.taoswap.org (free, no key).</p>}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${tab === t.id ? "border-accent bg-accent/15 text-accent" : "border-ink-600 bg-ink-800 text-slate-300"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Subnet explorer */}
      {tab === "subnets" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or netuid — e.g. Apex, 1, 64"
              className="min-w-0 flex-1 rounded-lg border border-ink-600 bg-ink-800 px-4 py-2 text-sm text-white placeholder:text-slate-500"
            />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-ink-600 bg-ink-800 px-3 py-2 text-sm text-white">
              <option value="market_cap">Sort: market cap</option>
              <option value="emission">Sort: emission share</option>
              <option value="change24h">Sort: 24h change</option>
              <option value="change7d">Sort: 7d change</option>
              <option value="health">Sort: health score</option>
              <option value="volume">Sort: 24h volume</option>
              <option value="holders">Sort: holders</option>
            </select>
            <button onClick={loadSubnets} className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-ink-950">Refresh</button>
          </div>
          {subnetsLoading && <p className="text-sm text-slate-400">Loading live subnets…</p>}
          {subnetsErr && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-300">{subnetsErr}</p>}
          <div className="overflow-x-auto rounded-xl border border-ink-700/60">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-ink-800 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3">NetUID</th><th className="px-4 py-3">Subnet</th>
                  <th className="px-4 py-3 text-right">Alpha price</th><th className="px-4 py-3 text-right">24h</th>
                  <th className="px-4 py-3 text-right">7d</th><th className="px-4 py-3 text-right">Mcap</th>
                  <th className="px-4 py-3 text-right">Emission</th><th className="px-4 py-3 text-right">Health</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {subnets.map((s) => (
                  <tr key={s.netuid} className="border-t border-ink-700/50 hover:bg-ink-800/60">
                    <td className="px-4 py-3 font-mono">{s.netuid}</td>
                    <td className="px-4 py-3 font-medium text-white">{s.name ?? "Unnamed"}</td>
                    <td className="px-4 py-3 text-right font-mono">{s.priceTao !== null ? `${s.priceTao.toFixed(6)} τ` : "n/a"}<br /><span className="text-xs text-slate-400">{usd(s.priceUsd)}</span></td>
                    <td className={`px-4 py-3 text-right font-mono ${(s.change24hPct ?? 0) < 0 ? "text-red-300" : "text-emerald-300"}`}>{pct(s.change24hPct)}</td>
                    <td className={`px-4 py-3 text-right font-mono ${(s.change7dPct ?? 0) < 0 ? "text-red-300" : "text-emerald-300"}`}>{pct(s.change7dPct)}</td>
                    <td className="px-4 py-3 text-right font-mono">{usd(s.marketCapUsd)}</td>
                    <td className="px-4 py-3 text-right font-mono">{s.emissionPct !== null ? `${s.emissionPct.toFixed(2)}%` : "n/a"}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`inline-block rounded-full border px-2 py-0.5 font-mono text-xs ${verdictColor(s.verdict)}`}>{s.healthScore} · {s.verdict}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => { setNetuid(String(s.netuid)); setTab("health"); loadReport(String(s.netuid)); }}
                        className="rounded-md border border-ink-600 bg-ink-800 px-2 py-1 text-xs text-accent"
                      >Inspect →</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">Health = decentralisation + liquidity + activity + emission + price stability (0–100). It is a debugging heuristic, not financial advice. Every figure links to its live source via the API routes.</p>
        </section>
      )}

      {/* Subnet health check */}
      {tab === "health" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              value={netuid}
              onChange={(e) => setNetuid(e.target.value)}
              placeholder="netuid, e.g. 1"
              inputMode="numeric"
              className="w-40 rounded-lg border border-ink-600 bg-ink-800 px-4 py-2 text-sm text-white"
            />
            <button onClick={() => loadReport(netuid)} className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-ink-950">Analyse subnet</button>
            <button onClick={() => loadReport("1")} className="rounded-lg border border-ink-600 bg-ink-800 px-4 py-2 text-sm text-slate-200">Try netuid 1 (Apex)</button>
            <button onClick={() => loadReport("64")} className="rounded-lg border border-ink-600 bg-ink-800 px-4 py-2 text-sm text-slate-200">Try netuid 64</button>
          </div>
          {reportLoading && <p className="text-sm text-slate-400">Analysing live metagraph…</p>}
          {reportErr && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-300">{reportErr}</p>}
          {report && (
            <div className="space-y-4">
              <div className="rounded-xl border border-ink-700/60 bg-ink-900 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-white">Subnet {report.subnet.netuid} — {report.subnet.name ?? "Unnamed"}</h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Alpha {report.subnet.priceTao !== null ? `${report.subnet.priceTao.toFixed(6)} τ` : "n/a"} ({usd(report.subnet.priceUsd)}) · 24h {pct(report.subnet.change24hPct)} · 7d {pct(report.subnet.change7dPct)} · Mcap {usd(report.subnet.marketCapUsd)} · Emission {report.subnet.emissionPct !== null ? `${report.subnet.emissionPct.toFixed(2)}%` : "n/a"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-4xl font-bold text-white">{report.health.score}<span className="text-lg text-slate-400">/100</span></p>
                    <span className={`mt-1 inline-block rounded-full border px-3 py-1 text-xs font-medium ${verdictColor(report.health.verdict)}`}>{report.health.verdict}</span>
                  </div>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {report.health.pillars.map((p) => (
                    <div key={p.name} className="rounded-lg border border-ink-700/60 bg-ink-800 p-3">
                      <p className="text-xs text-slate-400">{p.name}</p>
                      <p className="mt-1 font-mono text-lg font-bold text-white">{p.score}<span className="text-sm text-slate-400">/20</span></p>
                      <p className="mt-1 text-xs leading-snug text-slate-400">{p.detail}</p>
                    </div>
                  ))}
                </div>
                {report.health.redFlags.length > 0 && (
                  <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-4">
                    <p className="text-sm font-bold text-red-300">Red flags ({report.health.redFlags.length})</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-red-200/90">
                      {report.health.redFlags.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-ink-700/60 bg-ink-900 p-5">
                <h3 className="text-base font-bold text-white">Metagraph anomalies — debugging checklist</h3>
                <p className="mt-1 text-sm text-slate-400">
                  {report.metagraph.totalNeurons} neurons · {report.metagraph.activeNeurons} active · {report.metagraph.validators} validators · {report.metagraph.miners} miners · {report.metagraph.zeroStakeNeurons} zero-stake · {report.metagraph.staleNeurons} stale (&gt;10,000 blocks since update)
                  {report.metagraph.topValidatorSharePct !== null && <> · top neuron holds {report.metagraph.topValidatorSharePct.toFixed(1)}% of stake</>}
                </p>
                {report.metagraph.flags.length > 0 ? (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-amber-200/90">
                    {report.metagraph.flags.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-emerald-300">No metagraph anomalies detected.</p>
                )}
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide text-slate-400">
                      <tr><th className="py-2 pr-3">UID</th><th className="py-2 pr-3">Type</th><th className="py-2 pr-3">Hotkey</th><th className="py-2 pr-3 text-right">Stake</th><th className="py-2 pr-3 text-right">vTrust</th><th className="py-2 pr-3 text-right">Incentive</th><th className="py-2 pr-3 text-right">Emission</th><th className="py-2 text-right">Last update</th></tr>
                    </thead>
                    <tbody>
                      {report.metagraph.topNeurons.map((n) => (
                        <tr key={n.uid} className="border-t border-ink-700/50">
                          <td className="py-2 pr-3 font-mono">{n.uid}</td>
                          <td className="py-2 pr-3">{n.type ?? "n/a"}</td>
                          <td className="py-2 pr-3 font-mono">{shortKey(n.hotkey)}</td>
                          <td className="py-2 pr-3 text-right font-mono">{tao(n.stakeTao)}</td>
                          <td className="py-2 pr-3 text-right font-mono">{n.vtrust !== null ? n.vtrust.toFixed(3) : "n/a"}</td>
                          <td className="py-2 pr-3 text-right font-mono">{n.incentive !== null ? n.incentive.toFixed(3) : "n/a"}</td>
                          <td className="py-2 pr-3 text-right font-mono">{tao(n.emissionTao, 4)}</td>
                          <td className="py-2 text-right font-mono">{n.lastUpdateBlocks !== null ? `${n.lastUpdateBlocks.toLocaleString()} blocks` : "n/a"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Validator analyser */}
      {tab === "validators" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <select value={valSort} onChange={(e) => setValSort(e.target.value)} className="rounded-lg border border-ink-600 bg-ink-800 px-3 py-2 text-sm text-white">
              <option value="apy7d">Sort: 7d APY</option>
              <option value="apy30d">Sort: 30d APY</option>
              <option value="stake">Sort: total stake</option>
              <option value="take">Sort: take (commission)</option>
            </select>
            <button onClick={loadValidators} className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-ink-950">Refresh</button>
          </div>
          {valLoading && <p className="text-sm text-slate-400">Loading live validators…</p>}
          {valErr && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-300">{valErr}</p>}
          <div className="overflow-x-auto rounded-xl border border-ink-700/60">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-ink-800 text-xs uppercase tracking-wide text-slate-400">
                <tr><th className="px-4 py-3">Validator</th><th className="px-4 py-3">Coldkey</th><th className="px-4 py-3 text-right">Take</th><th className="px-4 py-3 text-right">7d APY</th><th className="px-4 py-3 text-right">30d APY</th><th className="px-4 py-3 text-right">Total stake</th><th className="px-4 py-3 text-right">Root</th></tr>
              </thead>
              <tbody>
                {validators.map((v) => (
                  <tr key={v.coldkey} className="border-t border-ink-700/50 hover:bg-ink-800/60">
                    <td className="px-4 py-3 font-medium text-white">{v.name ?? "Unnamed"}</td>
                    <td className="px-4 py-3 font-mono">{shortKey(v.coldkey)}</td>
                    <td className={`px-4 py-3 text-right font-mono ${(v.takePct ?? 0) >= 18 ? "text-red-300" : ""}`}>{v.takePct !== null ? `${v.takePct.toFixed(1)}%` : "n/a"}</td>
                    <td className={`px-4 py-3 text-right font-mono ${(v.apy7dPct ?? 0) < 0 ? "text-red-300" : "text-emerald-300"}`}>{pct(v.apy7dPct)}</td>
                    <td className="px-4 py-3 text-right font-mono">{pct(v.apy30dPct)}</td>
                    <td className="px-4 py-3 text-right font-mono">{tao(v.totalStakeTao, 0)}</td>
                    <td className="px-4 py-3 text-right">{v.rootRegistered ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">APY is the yield Taoswap reports for the period (TAO-denominated unless stated). A take of 18%+ or a negative 7d APY is flagged — check the validator before delegating. This tool never moves funds and never asks for keys.</p>
        </section>
      )}

      {/* Coldkey stake */}
      {tab === "coldkey" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              value={coldkey}
              onChange={(e) => setColdkey(e.target.value)}
              placeholder="ss58 coldkey, e.g. 5GsbTgfvgCH4xdqSkiPb7EaBBFLHjWH5vfEALhJaewSFpZX9"
              className="min-w-0 flex-1 rounded-lg border border-ink-600 bg-ink-800 px-4 py-2 font-mono text-sm text-white placeholder:text-slate-500"
            />
            <button onClick={loadPortfolio} className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-ink-950">Analyse stake</button>
          </div>
          <p className="text-xs text-slate-500">Read-only: the coldkey is only used as a lookup key against the public Taoswap API. No signing, no keys, no funds.</p>
          {pfLoading && <p className="text-sm text-slate-400">Loading portfolio…</p>}
          {pfErr && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-300">{pfErr}</p>}
          {portfolio && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-xl border border-ink-700/60 bg-ink-900 px-4 py-3"><p className="text-xs text-slate-400">Total balance</p><p className="mt-1 font-mono text-xl font-bold text-white">{tao(portfolio.totalTao)}</p><p className="text-sm text-slate-400">{usd(portfolio.totalUsd)}</p></div>
                <div className="rounded-xl border border-ink-700/60 bg-ink-900 px-4 py-3"><p className="text-xs text-slate-400">Free TAO</p><p className="mt-1 font-mono text-xl font-bold text-white">{tao(portfolio.freeTao)}</p></div>
                <div className="rounded-xl border border-ink-700/60 bg-ink-900 px-4 py-3"><p className="text-xs text-slate-400">Staked TAO</p><p className="mt-1 font-mono text-xl font-bold text-white">{tao(portfolio.stakedTao)}</p><p className="text-sm text-slate-400">alpha in TAO: {tao(portfolio.stakedAlphaInTao)}</p></div>
                <div className="rounded-xl border border-ink-700/60 bg-ink-900 px-4 py-3"><p className="text-xs text-slate-400">Rank</p><p className="mt-1 font-mono text-xl font-bold text-white">{portfolio.rank !== null ? `#${portfolio.rank.toLocaleString()}` : "n/a"}</p><p className="text-sm text-slate-400">of {portfolio.totalAccounts?.toLocaleString() ?? "n/a"} accounts</p></div>
              </div>
              <div className="rounded-xl border border-ink-700/60 bg-ink-900 p-5">
                <h3 className="text-base font-bold text-white">Value change (USD)</h3>
                <p className="mt-1 text-sm text-slate-300">24h {pct(portfolio.change24hUsdPct)} · 7d {pct(portfolio.change7dUsdPct)} · 30d {pct(portfolio.change30dUsdPct)}</p>
                <p className="mt-3 text-sm text-slate-400">
                  Netuids with recorded positions ({portfolio.heldNetuids.length}): {portfolio.heldNetuids.length > 0 ? portfolio.heldNetuids.join(", ") : "none"}.
                  The free Taoswap API does not expose a per-subnet alpha breakdown for a coldkey, so none is shown — only the totals above, from the latest daily row{portfolio.asOf ? ` (${portfolio.asOf})` : ""}.
                </p>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
