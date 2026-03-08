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
    <main className="mx-auto min-h-screen w-full max-w-[1460px] px-5 py-6 lg:px-8 lg:py-8">
      <div className="mb-8 rounded-[34px] border border-[#ece2d3] bg-[linear-gradient(180deg,rgba(255,253,248,0.96),rgba(255,248,236,0.92))] px-6 py-7 shadow-[0_28px_60px_-44px_rgba(91,68,34,0.35)] lg:px-8 lg:py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-3">
            <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#b19e84]">
            Live session
            </p>
            <h1 className="font-display text-[48px] font-black leading-[0.92] text-[#5d451f] md:text-[62px]">
              {session.dogName} · {session.drillTitle}
            </h1>
            <p className="max-w-[42ch] text-[16px] leading-8 text-[#87745b]">
              Sparse live hints, one clear video lane, and a review surface that
              keeps the session grounded after the rep ends.
            </p>
          </div>
          <Link
            className="rounded-full border border-[#e8dcc8] bg-white px-5 py-3 text-sm font-extrabold text-[#6b593f] shadow-[0_14px_28px_-18px_rgba(91,68,34,0.18)] transition-transform hover:-translate-y-0.5"
            href="/"
          >
            Back home
          </Link>
        </div>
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
