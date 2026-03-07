import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { OWNER_COOKIE_NAME } from "@/features/bootstrap/bootstrap-owner";
import { createDog, listDogsForOwner } from "@/features/dogs/dog-service";
import { createDogSchema } from "@/features/dogs/dog-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const cookieStore = await cookies();
  const ownerId = cookieStore.get(OWNER_COOKIE_NAME)?.value;

  if (!ownerId) {
    return NextResponse.json(
      {
        error: "Owner context is missing. Bootstrap the app before loading dogs.",
      },
      {
        status: 401,
      },
    );
  }

  const dogs = await listDogsForOwner(ownerId);

  return NextResponse.json({ dogs });
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const ownerId = cookieStore.get(OWNER_COOKIE_NAME)?.value;

    if (!ownerId) {
      return NextResponse.json(
        {
          error: "Owner context is missing. Reload the app and try again.",
        },
        {
          status: 401,
        },
      );
    }

    const body = await request.json();
    const parsedBody = createDogSchema.safeParse(body);

    if (!parsedBody.success) {
      const firstError = Object.values(parsedBody.error.flatten().fieldErrors)
        .flat()
        .find(Boolean);

      return NextResponse.json(
        {
          error: firstError ?? "Dog profile is invalid.",
        },
        {
          status: 400,
        },
      );
    }

    const dog = await createDog(ownerId, parsedBody.data);

    return NextResponse.json({ dog }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown dog creation error";

    return NextResponse.json(
      {
        error: `Could not create dog: ${message}`,
      },
      {
        status: 500,
      },
    );
  }
}
