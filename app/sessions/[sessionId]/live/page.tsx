import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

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
    <main className="mx-auto min-h-screen w-full max-w-7xl px-6 py-8 lg:px-8 xl:px-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Live session
          </p>
          <h1 className="font-display text-4xl text-foreground md:text-5xl">
            {session.dogName} · {session.drillTitle}
          </h1>
        </div>
        <Link
          className="rounded-full border border-border bg-card px-5 py-3 text-sm font-extrabold text-foreground shadow-[0_12px_40px_-12px_rgba(98,77,50,0.1)] transition-transform hover:-translate-y-0.5"
          href="/"
        >
          Back home
        </Link>
      </div>

      <LiveSessionShell
        drillTitle={session.drillTitle}
        dogName={session.dogName}
        livekitUrl={env.LIVEKIT_URL}
        maxDurationSeconds={env.SESSION_MAX_DURATION_SECONDS}
        participantToken={participantToken}
        roomName={session.livekitRoom}
        sessionId={session.id}
      />
    </main>
  );
}
