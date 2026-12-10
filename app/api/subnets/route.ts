import { NextResponse } from "next/server";
import { getTaoUsd, listSubnets, TaoswapError } from "@/lib/taoswap";
import { scoreSubnet } from "@/lib/health";

export const dynamic = "force-dynamic";

/**
 * GET /api/subnets?sort=market_cap|emission|change24h|health&order=desc|asc&q=<name or netuid>&limit=50
 * Returns every subnet with a health score. Sorted by market cap by default.
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const sort = url.searchParams.get("sort") ?? "market_cap";
    const order = url.searchParams.get("order") ?? "desc";
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? "50") || 50, 1), 200);

    const taoUsd = await getTaoUsd();
    const subnets = await listSubnets(taoUsd);
    const scored = subnets.map((s) => {
      const health = scoreSubnet(s);
      return { ...s, healthScore: health.score, verdict: health.verdict, redFlags: health.redFlags };
    });

    let rows = scored;
    if (q !== "") {
      rows = rows.filter(
        (s) =>
          String(s.netuid) === q ||
          (s.name ?? "").toLowerCase().includes(q) ||
          (s.symbol ?? "").toLowerCase().includes(q),
      );
    }
    const key: Record<string, (s: (typeof rows)[number]) => number> = {
      market_cap: (s) => s.marketCapUsd ?? -1,
      emission: (s) => s.emissionPct ?? -1,
      change24h: (s) => s.change24hPct ?? -9999,
      change7d: (s) => s.change7dPct ?? -9999,
      health: (s) => s.healthScore,
      price: (s) => s.priceTao ?? -1,
      volume: (s) => s.volume24hUsd ?? -1,
      holders: (s) => s.holders ?? -1,
    };
    const fn = key[sort] ?? key.market_cap;
    rows = [...rows].sort((a, b) => (order === "asc" ? fn(a) - fn(b) : fn(b) - fn(a)));

    return NextResponse.json({
      ok: true,
      count: rows.length,
      taoUsd,
      subnets: rows.slice(0, limit),
      sources: ["https://api.taoswap.org/v2/subnets/", "https://api.coingecko.com/api/v3/simple/price?ids=bittensor&vs_currencies=usd"],
    });
  } catch (err) {
    const status = err instanceof TaoswapError && err.status ? err.status : 502;
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Subnet list unavailable." }, { status });
  }
}
