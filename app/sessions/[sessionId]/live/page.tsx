import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/page-hero";
import { LiveSessionShell } from "@/components/session/live-session-shell";
import { OWNER_COOKIE_NAME } from "@/features/bootstrap/bootstrap-owner";
import { getTrainingSessionForOwner } from "@/features/sessions/session-service";
import { env } from "@/lib/env";
import { createSessionParticipantToken } from "@/lib/livekit/room-token";

type LiveSessionPageProps = {
  params: Promise<{
    sessionId: string;
  }>;
};

export default async function LiveSessionPage({ params }: LiveSessionPageProps) {
  const cookieStore = await cookies();
  const ownerId = cookieStore.get(OWNER_COOKIE_NAME)?.value;

  if (!ownerId) {
    notFound();
  }

  const { sessionId } = await params;
  const session = await getTrainingSessionForOwner(sessionId, ownerId);

  if (!session) {
    notFound();
  }

  const participantToken = await createSessionParticipantToken({
    roomName: session.livekitRoom,
    participantIdentity: session.participantIdentity,
    participantName: `${session.dogName} handler`,
  });

  return (
    <main className="mx-auto min-h-screen w-full max-w-[1460px] px-5 py-6 lg:px-8 lg:py-8">
      <div className="mb-8">
        <PageHero
          description="Sparse live hints, one clear video lane, and a review surface that keeps the session grounded after the rep ends."
          eyebrow="Live session"
          title={`${session.dogName} · ${session.drillTitle}`}
        />
      </div>

      <LiveSessionShell
        drillTitle={session.drillTitle}
        dogName={session.dogName}
        initialSessionStatus={session.status}
        livekitUrl={env.LIVEKIT_URL}
        maxDurationSeconds={env.SESSION_MAX_DURATION_SECONDS}
        participantToken={participantToken}
        roomName={session.livekitRoom}
        sessionId={session.id}
      />
    </main>
  );
}
