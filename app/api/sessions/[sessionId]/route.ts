import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { OWNER_COOKIE_NAME } from "@/features/bootstrap/bootstrap-owner";
import {
  completeTrainingSessionForOwner,
  getTrainingSessionForOwner,
} from "@/features/sessions/session-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SessionRouteProps = {
  params: Promise<{
    sessionId: string;
  }>;
};

export async function GET(_: Request, { params }: SessionRouteProps) {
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

    const { sessionId } = await params;
    const session = await getTrainingSessionForOwner(sessionId, ownerId);

    if (!session) {
      return NextResponse.json(
        {
          error: `Session not found: ${sessionId}`,
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown session lookup error";

    return NextResponse.json(
      {
        error: `Could not load session: ${message}`,
      },
      {
        status: 500,
      },
    );
  }
}

export async function PATCH(_: Request, { params }: SessionRouteProps) {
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

    const { sessionId } = await params;
    const updatedSession = await completeTrainingSessionForOwner(sessionId, ownerId);

    if (!updatedSession) {
      return NextResponse.json(
        {
          error: `Session not found: ${sessionId}`,
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json({ session: updatedSession });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown session update error";

    return NextResponse.json(
      {
        error: `Could not update session: ${message}`,
      },
      {
        status: 500,
      },
    );
  }
}
