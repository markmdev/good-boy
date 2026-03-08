import { access, readFile, readdir, stat } from "node:fs/promises";
import { constants } from "node:fs";
import { join } from "node:path";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { OWNER_COOKIE_NAME } from "@/features/bootstrap/bootstrap-owner";
import { getTrainingSessionForOwner } from "@/features/sessions/session-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RecordingRouteProps = {
  params: Promise<{
    sessionId: string;
  }>;
};

async function resolveRecordingPath(sessionId: string) {
  const uploadsDir = join(process.cwd(), "data", "uploads");
  const filenames = await readdir(uploadsDir);
  const match = filenames.find(
    (filename) =>
      filename.startsWith(`${sessionId}.`) && (filename.endsWith(".webm") || filename.endsWith(".mp4")),
  );

  if (!match) {
    return null;
  }

  const recordingPath = join(uploadsDir, match);
  await access(recordingPath, constants.R_OK);
  const recordingStat = await stat(recordingPath);

  return {
    filename: match,
    path: recordingPath,
    size: recordingStat.size,
    mimeType: match.endsWith(".mp4") ? "video/mp4" : "video/webm",
  };
}

async function authorizeOwner(sessionId: string) {
  const cookieStore = await cookies();
  const ownerId = cookieStore.get(OWNER_COOKIE_NAME)?.value;

  if (!ownerId) {
    return {
      error: NextResponse.json({ error: "Owner context is missing." }, { status: 401 }),
    };
  }

  const session = await getTrainingSessionForOwner(sessionId, ownerId);

  if (!session) {
    return {
      error: NextResponse.json({ error: `Session not found: ${sessionId}` }, { status: 404 }),
    };
  }

  return { session };
}

export async function HEAD(_: Request, { params }: RecordingRouteProps) {
  try {
    const { sessionId } = await params;
    const auth = await authorizeOwner(sessionId);

    if ("error" in auth) {
      return auth.error;
    }

    const recording = await resolveRecordingPath(sessionId);

    if (!recording) {
      return NextResponse.json({ error: "Saved recording not found." }, { status: 404 });
    }

    return new NextResponse(null, {
      status: 200,
      headers: {
        "Content-Length": String(recording.size),
        "Content-Type": recording.mimeType,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown recording lookup error",
      },
      { status: 500 },
    );
  }
}

export async function GET(_: Request, { params }: RecordingRouteProps) {
  try {
    const { sessionId } = await params;
    const auth = await authorizeOwner(sessionId);

    if ("error" in auth) {
      return auth.error;
    }

    const recording = await resolveRecordingPath(sessionId);

    if (!recording) {
      return NextResponse.json({ error: "Saved recording not found." }, { status: 404 });
    }

    const fileBytes = await readFile(recording.path);

    return new NextResponse(fileBytes, {
      status: 200,
      headers: {
        "Content-Length": String(recording.size),
        "Content-Type": recording.mimeType,
        "Cache-Control": "no-store",
        "Content-Disposition": `inline; filename="${recording.filename}"`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown recording read error",
      },
      { status: 500 },
    );
  }
}
