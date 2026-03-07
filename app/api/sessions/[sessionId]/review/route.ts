import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { OWNER_COOKIE_NAME } from "@/features/bootstrap/bootstrap-owner";
import {
  getSessionReviewForOwner,
  upsertSessionReview,
} from "@/features/sessions/session-review-service";
import { getTrainingSessionForOwner } from "@/features/sessions/session-service";
import { generateSessionReview } from "@/lib/gemini/session-review";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

type ReviewRouteProps = {
  params: Promise<{
    sessionId: string;
  }>;
};

export async function GET(_: Request, { params }: ReviewRouteProps) {
  try {
    const cookieStore = await cookies();
    const ownerId = cookieStore.get(OWNER_COOKIE_NAME)?.value;

    if (!ownerId) {
      return NextResponse.json({ error: "Owner context is missing." }, { status: 401 });
    }

    const { sessionId } = await params;
    const review = await getSessionReviewForOwner(sessionId, ownerId);

    return NextResponse.json({ review });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown review lookup error",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request, { params }: ReviewRouteProps) {
  try {
    const cookieStore = await cookies();
    const ownerId = cookieStore.get(OWNER_COOKIE_NAME)?.value;

    if (!ownerId) {
      return NextResponse.json({ error: "Owner context is missing." }, { status: 401 });
    }

    const { sessionId } = await params;
    const session = await getTrainingSessionForOwner(sessionId, ownerId);

    if (!session) {
      return NextResponse.json({ error: `Session not found: ${sessionId}` }, { status: 404 });
    }

    const formData = await request.formData();
    const recording = formData.get("recording");

    if (!(recording instanceof File)) {
      return NextResponse.json(
        { error: "A recording file is required to generate a review." },
        { status: 400 },
      );
    }

    await upsertSessionReview({
      sessionId,
      status: "reviewing",
    });

    const { review, debugEntries } = await generateSessionReview({
      sessionId,
      dogName: session.dogName,
      drillPackId: session.drillPackId,
      recordingFile: recording,
    });

    const savedReview = await upsertSessionReview({
      sessionId,
      status: "ready",
      payload: {
        summary: review.summary,
        strengths: review.strengths,
        priorities: review.priorities,
        findings: review.findings,
        nextSessionPlan: review.nextSessionPlan,
        cards: review.cards,
      },
    });

    return NextResponse.json({
      review: savedReview,
      debugEntries,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown review generation error";

    const { sessionId } = await params;

    await upsertSessionReview({
      sessionId,
      status: "failed",
      errorMessage: message,
    }).catch(() => {
      // Ignore persistence failures when surfacing the original review error.
    });

    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 },
    );
  }
}
