import { NextResponse } from "next/server";
import { getMetagraph, getSubnet, getTaoUsd, taostatsSubnetUrl, taoswapSubnetUrl, TaoswapError } from "@/lib/taoswap";
import { analyseMetagraph, scoreSubnet } from "@/lib/health";

export const dynamic = "force-dynamic";

/**
 * GET /api/subnet?netuid=1
 * Full health report for one subnet: detail + health score + metagraph anomalies.
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const netuid = Number(url.searchParams.get("netuid"));
    if (!Number.isInteger(netuid) || netuid < 0 || netuid > 10000) {
      return NextResponse.json({ ok: false, error: "netuid must be an integer between 0 and 10000." }, { status: 400 });
    }
    const taoUsd = await getTaoUsd();
    const [subnet, meta] = await Promise.all([getSubnet(netuid, taoUsd), getMetagraph(netuid)]);
    // The subnet payload does not report a neuron count; the metagraph does.
    subnet.neurons = meta.count;
    const health = scoreSubnet(subnet);
    const anomalies = analyseMetagraph(meta.neurons);
    return NextResponse.json({
      ok: true,
      taoUsd,
      subnet,
      health,
      metagraph: anomalies,
      sources: [
        `https://api.taoswap.org/v2/subnets/${netuid}/`,
        `https://api.taoswap.org/metagraph/${netuid}/`,
        taoswapSubnetUrl(netuid),
        taostatsSubnetUrl(netuid),
      ],
    });
  } catch (err) {
    const status = err instanceof TaoswapError && err.status ? err.status : 502;
    const msg = err instanceof Error ? err.message : "Subnet unavailable.";
    if (status === 404) {
      return NextResponse.json({ ok: false, error: `No subnet with that netuid was found (HTTP 404 from Taoswap).` }, { status: 404 });
    }
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
