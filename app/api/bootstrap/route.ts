import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ensureOwner, OWNER_COOKIE_MAX_AGE_SECONDS, OWNER_COOKIE_NAME } from "@/features/bootstrap/bootstrap-owner";
import { listDogsForOwner } from "@/features/dogs/dog-service";
import { ensureCoreDrillPacks, listDrillPacks } from "@/features/drill-packs/drill-pack-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handleBootstrap() {
  try {
    const cookieStore = await cookies();
    const ownerIdFromCookie = cookieStore.get(OWNER_COOKIE_NAME)?.value;
    const owner = await ensureOwner(ownerIdFromCookie);

    await ensureCoreDrillPacks();

    const [dogs, drillPacks] = await Promise.all([
      listDogsForOwner(owner.ownerId),
      listDrillPacks(),
    ]);

    const response = NextResponse.json({
      ownerId: owner.ownerId,
      dogs,
      drillPacks,
    });

    if (owner.created) {
      response.cookies.set({
        name: OWNER_COOKIE_NAME,
        value: owner.ownerId,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: OWNER_COOKIE_MAX_AGE_SECONDS,
      });
    }

    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown bootstrap error";

    return NextResponse.json(
      {
        error: `Bootstrap failed: ${message}`,
      },
      {
        status: 500,
      },
    );
  }
}

export async function GET() {
  return handleBootstrap();
}

export async function POST() {
  return handleBootstrap();
}
