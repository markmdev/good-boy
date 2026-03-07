import { NextResponse } from "next/server";

import { ensureCoreDrillPacks, getDrillPackById } from "@/features/drill-packs/drill-pack-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type DrillPackRouteProps = {
  params: Promise<{
    drillId: string;
  }>;
};

export async function GET(_: Request, { params }: DrillPackRouteProps) {
  await ensureCoreDrillPacks();

  const { drillId } = await params;
  const drillPack = await getDrillPackById(drillId);

  if (!drillPack) {
    return NextResponse.json(
      {
        error: `Drill pack not found: ${drillId}`,
      },
      {
        status: 404,
      },
    );
  }

  return NextResponse.json({ drillPack });
}
