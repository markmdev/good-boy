import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { OWNER_COOKIE_NAME } from "@/features/bootstrap/bootstrap-owner";
import { createSessionSchema } from "@/features/sessions/session-schema";
import { createTrainingSession } from "@/features/sessions/session-service";
import { buildSessionParticipantIdentity, buildSessionRoomName } from "@/lib/livekit/room-token";
import { createId } from "@/lib/ids";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
    const parsedBody = createSessionSchema.safeParse(body);

    if (!parsedBody.success) {
      const firstError = Object.values(parsedBody.error.flatten().fieldErrors)
        .flat()
        .find(Boolean);

      return NextResponse.json(
        {
          error: firstError ?? "Session request is invalid.",
        },
        {
          status: 400,
        },
      );
    }

    const sessionId = createId("session");
    const session = await createTrainingSession(ownerId, parsedBody.data, {
      sessionId,
      livekitRoom: buildSessionRoomName(sessionId),
      participantIdentity: buildSessionParticipantIdentity(sessionId),
    });

    return NextResponse.json(
      {
        sessionId: session.id,
        liveSessionUrl: `/sessions/${session.id}/live`,
        status: session.status,
      },
      { status: 201 },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown session creation error";

    return NextResponse.json(
      {
        error: `Could not start session: ${message}`,
      },
      {
        status: 500,
      },
    );
  }
}
