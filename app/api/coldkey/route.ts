import { NextResponse } from "next/server";
import { getColdkeyPortfolio, getTaoUsd, TaoswapError } from "@/lib/taoswap";

export const dynamic = "force-dynamic";

/**
 * GET /api/coldkey?coldkey=5...
 * Stake portfolio for an ss58 coldkey. Unknown/empty keys return
 * ok:false with a clear message — never invented holdings.
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const coldkey = (url.searchParams.get("coldkey") ?? "").trim();
    if (coldkey.length < 10) {
      return NextResponse.json({ ok: false, error: "Provide a full ss58 coldkey address (starts with 5, ~48 characters)." }, { status: 400 });
    }
    const taoUsd = await getTaoUsd();
    const portfolio = await getColdkeyPortfolio(coldkey, taoUsd);
    if (!portfolio) {
      return NextResponse.json({ ok: false, error: "No stake found for this coldkey — it may be unknown, unstaked, or mistyped. Nothing was invented." }, { status: 404 });
    }
    return NextResponse.json({
      ok: true,
      taoUsd,
      portfolio,
      sources: [`https://api.taoswap.org/portfolio-balance/?coldkey=${encodeURIComponent(coldkey)}`],
    });
  } catch (err) {
    const status = err instanceof TaoswapError && err.status ? err.status : 502;
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Portfolio unavailable." }, { status });
  }
}
