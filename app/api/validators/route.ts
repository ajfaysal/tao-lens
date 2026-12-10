import { NextResponse } from "next/server";
import { listValidators, TaoswapError } from "@/lib/taoswap";
import { flagValidators } from "@/lib/health";

export const dynamic = "force-dynamic";

/**
 * GET /api/validators?sort=apy7d|stake|take&limit=50
 * Validators ranked by 7d APY by default. Flags high-take / negative-APY validators.
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const sort = url.searchParams.get("sort") ?? "apy7d";
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? "50") || 50, 1), 200);
    const validators = await listValidators();
    const key: Record<string, (v: (typeof validators)[number]) => number> = {
      apy7d: (v) => v.apy7dPct ?? -9999,
      apy30d: (v) => v.apy30dPct ?? -9999,
      stake: (v) => v.totalStakeTao ?? -1,
      take: (v) => v.takePct ?? -1,
    };
    const fn = key[sort] ?? key.apy7d;
    const rows = [...validators].sort((a, b) => fn(b) - fn(a));
    return NextResponse.json({
      ok: true,
      count: rows.length,
      validators: rows.slice(0, limit),
      flags: flagValidators(validators),
      sources: ["https://api.taoswap.org/v2/validators/"],
    });
  } catch (err) {
    const status = err instanceof TaoswapError && err.status ? err.status : 502;
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Validator list unavailable." }, { status });
  }
}
