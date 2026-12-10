import { NextResponse } from "next/server";
import { getNetworkStats, getTaoUsd, TaoswapError } from "@/lib/taoswap";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const taoUsd = await getTaoUsd();
    const stats = await getNetworkStats(taoUsd);
    return NextResponse.json({ ok: true, stats, sources: ["https://api.taoswap.org/network-stats/", "https://api.coingecko.com/api/v3/simple/price?ids=bittensor&vs_currencies=usd"] });
  } catch (err) {
    const status = err instanceof TaoswapError && err.status ? err.status : 502;
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Network data unavailable." }, { status });
  }
}
