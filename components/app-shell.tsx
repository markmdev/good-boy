"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CirclePlay,
  Flame,
  Home,
  MessageCircleMore,
  Plus,
  Sparkles,
  UserRound,
} from "lucide-react";

type Dog = {
  id: string;
  name: string;
  breed: string;
  ageMonths: number | null;
  notes: string;
};

type DrillPack = {
  id: string;
  title: string;
  description: string;
  introSteps: string[];
  successCriteria: string[];
};

type BootstrapPayload = {
  ownerId: string;
  dogs: Dog[];
  drillPacks: DrillPack[];
};

type State =
  | { status: "loading" }
  | { status: "error"; error: string }
  | { status: "success"; data: BootstrapPayload };

type ModalVariant = "launch" | "missingDog" | "comingSoon";

type DrillCardProps = {
  title: string;
  description: string;
  badge: string;
  tone: "ready" | "locked" | "ghost";
  indexLabel: string;
  cta: string;
  onAction?: () => void;
};

function SurfaceCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={[
        "rounded-[30px] border border-[#e8e0d0] bg-white/82 shadow-[0_22px_60px_-38px_rgba(91,68,34,0.28)] backdrop-blur-sm",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}

function RailButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className="group flex flex-col items-center gap-2"
      onClick={onClick}
      type="button"
    >
      <span
        className={[
          "flex size-12 items-center justify-center rounded-full border transition-all",
          active
            ? "border-[#f0a100] bg-[#f0a100] text-white shadow-[0_12px_30px_-16px_rgba(240,161,0,0.72)]"
            : "border-[#ebe2d2] bg-white text-[#c7bcab] group-hover:border-[#f0d6a3] group-hover:text-[#8a7351]",
        ].join(" ")}
      >
        {icon}
      </span>
      <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#b4a58b]">
        {label}
      </span>
    </button>
  );
}

function MobileTab({
  active,
  icon,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      className={[
        "flex size-11 items-center justify-center rounded-full transition-all",
        active ? "bg-[#f0a100] text-white" : "text-[#b7ab99]",
      ].join(" ")}
      onClick={onClick}
      type="button"
    >
      {icon}
    </button>
  );
}

function DrillCard({
  title,
  description,
  badge,
  tone,
  indexLabel,
  cta,
  onAction,
}: DrillCardProps) {
  const badgeClassName =
    tone === "ready"
      ? "bg-[#e8f2e4] text-[#4f8f3f]"
      : tone === "locked"
        ? "bg-[#f1ede7] text-[#b3ab9d]"
        : "bg-[#f5f1eb] text-[#d0c8bc]";
  const indexClassName =
    tone === "ghost" ? "text-[#f2eee7]" : "text-[#f7f3ec]";

  return (
    <SurfaceCard
      className={[
        "relative overflow-hidden p-8 transition-transform duration-300",
        onAction ? "hover:-translate-y-1" : "",
        tone === "ghost" ? "bg-white/55" : "",
      ].join(" ")}
    >
      <div className="relative z-10 flex h-full min-h-[300px] flex-col">
        <span
          className={[
            "inline-flex w-fit rounded-full px-4 py-2 text-[12px] font-extrabold uppercase tracking-[0.08em]",
            badgeClassName,
          ].join(" ")}
        >
          {badge}
        </span>
        <h3 className="mt-8 max-w-[15ch] font-display text-[36px] font-black leading-[0.94] text-[#5d451f]">
          {title}
        </h3>
        <p className="mt-5 max-w-[28ch] text-[17px] leading-8 text-[#8d7a60]">
          {description}
        </p>
        <div className="mt-auto pt-8">
          {onAction ? (
            <button
              aria-label={`${cta} ${title}`}
              className="inline-flex items-center gap-2 text-[17px] font-extrabold text-[#f0a100] transition-transform hover:translate-x-1"
              onClick={onAction}
              type="button"
            >
              {cta}
              <ArrowRight className="size-4" strokeWidth={2.8} />
            </button>
          ) : (
            <div className="h-12 rounded-[18px] bg-[#f2efeb]" />
          )}
        </div>
      </div>
      <div
        aria-hidden="true"
        className={[
          "pointer-events-none absolute bottom-[-18px] right-5 font-display text-[168px] font-black leading-none",
          indexClassName,
        ].join(" ")}
      >
        {indexLabel}
      </div>
    </SurfaceCard>
  );
}

function StepCard({
  index,
  title,
  body,
}: {
  index: number;
  title: string;
  body: string;
}) {
  return (
    <SurfaceCard className="p-5">
      <div className="flex items-start gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#fff0cf] text-sm font-black text-[#f0a100]">
          0{index + 1}
        </div>
        <div>
          <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#ae9c83]">
            Starter card
          </p>
          <h3 className="mt-2 font-display text-[24px] font-black text-[#5d451f]">
            {title}
          </h3>
          <p className="mt-3 text-[15px] leading-7 text-[#87755c]">{body}</p>
        </div>
      </div>
    </SurfaceCard>
  );
}

function ReviewNote({
  title,
  body,
  timestamp,
  success = false,
}: {
  title: string;
  body: string;
  timestamp: string;
  success?: boolean;
}) {
  return (
    <div className="relative border-l border-[#eadfcf] pl-8">
      <div
        className={[
          "absolute left-[-8px] top-1 size-4 rounded-full border-[3px] bg-white",
          success ? "border-[#5b9a46]" : "border-[#f0a100]",
        ].join(" ")}
      />
      <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#b19e83]">
        {timestamp}
      </p>
      <div
        className={[
          "mt-3 rounded-[22px] border px-5 py-4",
          success
            ? "border-[#d7e8d5] bg-[#eff7ed]"
            : "border-[#f1e1bf] bg-[#fff7e8]",
        ].join(" ")}
      >
        <h3 className="font-display text-[24px] font-black text-[#5d451f]">
          {title}
        </h3>
        <p className="mt-2 text-[15px] leading-7 text-[#7f6d54]">{body}</p>
      </div>
    </div>
  );
}

function StarterTitle(index: number) {
  if (index === 0) {
    return "Set the rep";
  }

  if (index === 1) {
    return "Hold the criteria";
  }

  return "Pay the win";
}

export function AppShell() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [activeNav, setActiveNav] = useState("home");
  const [activeFilter, setActiveFilter] = useState("today");
  const [showModal, setShowModal] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalVariant, setModalVariant] = useState<ModalVariant>("launch");
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [isLaunchingSession, setIsLaunchingSession] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function bootstrap() {
      const response = await fetch("/api/bootstrap", {
        method: "POST",
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;

        if (!isCancelled) {
          setState({
            status: "error",
            error:
              data?.error ??
              "The app could not load its setup. Check the local database and try again.",
          });
        }

        return;
      }

      const data = (await response.json()) as BootstrapPayload;

      if (!isCancelled) {
        setState({
          status: "success",
          data,
        });
      }
    }

    void bootstrap();

    return () => {
      isCancelled = true;
    };
  }, []);

  if (state.status === "loading") {
    return (
      <main className="min-h-screen px-5 py-6 lg:px-8 lg:py-8">
        <div className="mx-auto grid max-w-[1460px] gap-6 lg:grid-cols-[96px_minmax(0,1fr)]">
          <div className="hidden rounded-[34px] bg-white/70 lg:block" />
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-6">
              <div className="h-48 animate-pulse rounded-[34px] bg-white/70" />
              <div className="grid gap-6 xl:grid-cols-3">
                <div className="h-[320px] animate-pulse rounded-[34px] bg-white/70" />
                <div className="h-[320px] animate-pulse rounded-[34px] bg-white/70" />
                <div className="h-[320px] animate-pulse rounded-[34px] bg-white/55" />
              </div>
            </div>
            <div className="space-y-6">
              <div className="h-52 animate-pulse rounded-[34px] bg-white/70" />
              <div className="h-72 animate-pulse rounded-[34px] bg-white/70" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (state.status === "error") {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 py-10">
        <SurfaceCard className="w-full max-w-2xl p-8 lg:p-10">
          <p className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-[#b19f84]">
            Bootstrap failed
          </p>
          <h1 className="mt-4 font-display text-[44px] font-black leading-none text-[#5d451f]">
            We couldn&apos;t load the training workspace.
          </h1>
          <p className="mt-5 max-w-[42ch] text-[16px] leading-8 text-[#88765d]">
            {state.error}
          </p>
          <button
            className="mt-8 rounded-full bg-[#f0a100] px-6 py-3 text-sm font-extrabold text-white shadow-[0_14px_28px_-16px_rgba(240,161,0,0.86)]"
            onClick={() => window.location.reload()}
            type="button"
          >
            Try again
          </button>
        </SurfaceCard>
      </main>
    );
  }

  const primaryDog = state.data.dogs[0];
  const sitStayPack = state.data.drillPacks.find((pack) => pack.id === "sit_stay");
  const canLaunchSession = Boolean(primaryDog && sitStayPack);
  const greetingName = primaryDog ? primaryDog.name : "friend";
  const avatarLetter = primaryDog ? primaryDog.name.slice(0, 1).toUpperCase() : "D";
  const filters = [
    { id: "today", label: "Today" },
    { id: "library", label: "Drill Library" },
    { id: "review", label: "Review Queue" },
  ];
  const starterSteps = sitStayPack?.introSteps ?? [];
  const successCriteria = sitStayPack?.successCriteria ?? [];

  function openModal(title: string, nextVariant: ModalVariant) {
    setModalTitle(title);
    setModalVariant(nextVariant);
    setLaunchError(null);
    setShowModal(true);
  }

  async function handlePrimaryAction() {
    if (!primaryDog) {
      setShowModal(false);
      router.push("/dogs/new");
      return;
    }

    if (!sitStayPack) {
      setLaunchError("The Sit-Stay drill pack is missing.");
      return;
    }

    try {
      setIsLaunchingSession(true);
      setLaunchError(null);

      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          dogId: primaryDog.id,
          drillPackId: sitStayPack.id,
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | { error?: string; liveSessionUrl?: string; sessionId?: string }
        | null;

      if (!response.ok) {
        throw new Error(data?.error ?? "The live session could not be created.");
      }

      setShowModal(false);
      router.push(data?.liveSessionUrl ?? `/sessions/${data?.sessionId}/live`);
    } catch (error) {
      setLaunchError(
        error instanceof Error
          ? error.message
          : "The live session could not be created.",
      );
    } finally {
      setIsLaunchingSession(false);
    }
  }

  return (
    <>
      <main className="min-h-screen px-5 pb-28 pt-5 lg:px-8 lg:pb-8 lg:pt-8">
        <div className="mx-auto grid max-w-[1460px] gap-6 lg:grid-cols-[96px_minmax(0,1fr)]">
          <aside className="hidden min-h-[calc(100vh-4rem)] rounded-[34px] border border-[#eee5d8] bg-white/78 px-4 py-7 lg:flex lg:flex-col lg:items-center lg:justify-between">
            <div className="flex flex-col items-center gap-8">
              <div className="flex size-12 items-center justify-center rounded-full bg-[#fff4dd] font-display text-[28px] font-black text-[#f0a100]">
                D
              </div>
              <div className="flex flex-col gap-4">
                <RailButton
                  active={activeNav === "home"}
                  icon={<Home className="size-5" strokeWidth={2.3} />}
                  label="Home"
                  onClick={() => setActiveNav("home")}
                />
                <RailButton
                  active={activeNav === "sessions"}
                  icon={<CirclePlay className="size-5" strokeWidth={2.3} />}
                  label="Live"
                  onClick={() => setActiveNav("sessions")}
                />
                <RailButton
                  active={activeNav === "coach"}
                  icon={<MessageCircleMore className="size-5" strokeWidth={2.3} />}
                  label="Coach"
                  onClick={() => setActiveNav("coach")}
                />
                <RailButton
                  active={activeNav === "dog"}
                  icon={<UserRound className="size-5" strokeWidth={2.3} />}
                  label="Dog"
                  onClick={() => setActiveNav("dog")}
                />
              </div>
            </div>
            <button
              aria-label="Add dog"
              className="flex size-12 items-center justify-center rounded-full border border-[#eddcc0] bg-[#fff4dd] text-[#f0a100]"
              onClick={() => router.push("/dogs/new")}
              type="button"
            >
              <Plus className="size-5" strokeWidth={2.5} />
            </button>
          </aside>

          <div className="space-y-6">
            <header className="rounded-[34px] border border-[#ece4d7] bg-[linear-gradient(180deg,rgba(255,252,245,0.96),rgba(255,249,240,0.92))] px-6 py-7 shadow-[0_28px_60px_-44px_rgba(91,68,34,0.35)] lg:px-8 lg:py-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-[13px] font-extrabold uppercase tracking-[0.2em] text-[#927d5b]">
                    Welcome back
                  </p>
                  <h1 className="mt-3 font-display text-[50px] font-black leading-[0.92] text-[#5d451f] md:text-[68px]">
                    Hello, {greetingName}
                  </h1>
                  <p className="mt-5 max-w-[54ch] text-[16px] leading-8 text-[#87745b]">
                    Clean, confidence-building homework for sit-stay sessions:
                    quick setup, sparse live hints, and review notes that are easy to
                    replay.
                  </p>
                </div>
                <div className="flex items-center gap-4 self-start lg:pt-1">
                  <div className="text-right">
                    <p className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-[#b29d80]">
                      Last session
                    </p>
                    <p className="mt-2 text-[17px] font-bold text-[#7f6b50]">
                      {primaryDog ? "2 days ago" : "Not yet started"}
                    </p>
                  </div>
                  <div className="flex size-24 items-center justify-center rounded-full border-[5px] border-white bg-[#f0a100] text-[44px] font-black text-white shadow-[0_24px_44px_-26px_rgba(240,161,0,0.88)]">
                    {avatarLetter}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                {filters.map((filter) => (
                  <button
                    key={filter.id}
                    className={[
                      "rounded-full px-5 py-2.5 text-[13px] font-extrabold uppercase tracking-[0.08em] transition-all",
                      activeFilter === filter.id
                        ? "bg-[#f0a100] text-white shadow-[0_14px_28px_-18px_rgba(240,161,0,0.86)]"
                        : "bg-white text-[#8d7a60]",
                    ].join(" ")}
                    onClick={() => setActiveFilter(filter.id)}
                    type="button"
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </header>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              <section className="space-y-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                  <div>
                    <p className="text-[12px] font-extrabold uppercase tracking-[0.2em] text-[#b5a286]">
                      Today&apos;s drills
                    </p>
                    <h2 className="mt-2 font-display text-[42px] font-black leading-none text-[#f0a100]">
                      A calmer, warmer practice board
                    </h2>
                  </div>
                  <button
                    className="inline-flex items-center gap-2 self-start rounded-full border border-[#ecdabf] bg-white px-5 py-3 text-sm font-extrabold text-[#6c593f]"
                    onClick={() =>
                      openModal(
                        sitStayPack?.title ?? "Sit-Stay",
                        canLaunchSession ? "launch" : "missingDog",
                      )
                    }
                    type="button"
                  >
                    {canLaunchSession ? "Start drill" : "Add your first dog"}
                    <ArrowRight className="size-4" strokeWidth={2.5} />
                  </button>
                </div>

                <div className="grid gap-6 xl:grid-cols-3">
                  <DrillCard
                    badge="Recommended"
                    cta="Start Drill"
                    description={
                      sitStayPack?.description ??
                      "Build impulse control with shorter, cleaner reps."
                    }
                    indexLabel="01"
                    onAction={() =>
                      openModal(
                        sitStayPack?.title ?? "Sit-Stay",
                        canLaunchSession ? "launch" : "missingDog",
                      )
                    }
                    title={sitStayPack?.title ?? "Sit-Stay Mastery"}
                    tone="ready"
                  />
                  <DrillCard
                    badge="Locked"
                    cta="Locked"
                    description="Layer in distance only after the first sit-stay reps are calm and repeatable."
                    indexLabel="02"
                    title="Recall Basics"
                    tone="locked"
                  />
                  <DrillCard
                    badge="Soon"
                    cta="Coming Soon"
                    description="A placeholder slot for the next drill pack and the personalized review lane."
                    indexLabel="03"
                    title="Personalized Review"
                    tone="ghost"
                  />
                </div>

                <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                  <SurfaceCard className="p-6 lg:p-7">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[#b19e84]">
                          Session shape
                        </p>
                        <h3 className="mt-3 font-display text-[32px] font-black leading-[0.98] text-[#5d451f]">
                          The best rep should feel easy before it feels impressive.
                        </h3>
                      </div>
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#fff1ce] text-[#f0a100]">
                        <Flame className="size-5" strokeWidth={2.5} />
                      </div>
                    </div>
                    <div className="mt-6 grid gap-4 sm:grid-cols-3">
                      <div className="rounded-[24px] bg-[#fff7e8] px-5 py-5">
                        <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#b5a286]">
                          Duration
                        </p>
                        <p className="mt-3 font-display text-[34px] font-black text-[#5d451f]">
                          3 min
                        </p>
                      </div>
                      <div className="rounded-[24px] bg-[#fff7e8] px-5 py-5">
                        <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#b5a286]">
                          Reps
                        </p>
                        <p className="mt-3 font-display text-[34px] font-black text-[#5d451f]">
                          5
                        </p>
                      </div>
                      <div className="rounded-[24px] bg-[#fff7e8] px-5 py-5">
                        <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#b5a286]">
                          Focus
                        </p>
                        <p className="mt-3 font-display text-[30px] font-black text-[#5d451f]">
                          Stillness
                        </p>
                      </div>
                    </div>
                    <div className="mt-6 rounded-[24px] bg-[#5f9a46] px-5 py-5 text-white">
                      <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-white/70">
                        Coach note
                      </p>
                      <p className="mt-3 text-[16px] leading-8">
                        Reward the first calm beat. The app should reinforce clarity,
                        not make the session feel more chaotic.
                      </p>
                    </div>
                  </SurfaceCard>

                  <SurfaceCard className="p-6 lg:p-7">
                    <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[#b19e84]">
                      Starter visuals
                    </p>
                    <h3 className="mt-3 font-display text-[32px] font-black leading-[0.98] text-[#5d451f]">
                      What to review before you hit record
                    </h3>
                    <div className="mt-6 space-y-4">
                      {starterSteps.length > 0 ? (
                        starterSteps.map((step, index) => (
                          <StepCard
                            key={step}
                            body={step}
                            index={index}
                            title={StarterTitle(index)}
                          />
                        ))
                      ) : (
                        <p className="rounded-[24px] bg-[#faf5ed] px-5 py-5 text-[15px] leading-7 text-[#88765d]">
                          Starter cards will appear here after bootstrap seeds the drill
                          pack.
                        </p>
                      )}
                    </div>
                  </SurfaceCard>
                </div>
              </section>

              <aside className="space-y-6">
                <SurfaceCard className="p-6 lg:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[#b19e84]">
                        Review lane
                      </p>
                      <h3 className="mt-3 font-display text-[30px] font-black leading-[0.98] text-[#5d451f]">
                        Notes should feel like a case file.
                      </h3>
                    </div>
                    <div className="flex size-12 items-center justify-center rounded-full bg-[#fff1ce] text-[#f0a100]">
                      <Sparkles className="size-5" strokeWidth={2.4} />
                    </div>
                  </div>
                  <div className="mt-6 space-y-6">
                    <ReviewNote
                      body={
                        primaryDog
                          ? `${primaryDog.name} settles faster when you wait a full beat before stepping away.`
                          : "The review pipeline will turn uploads into grounded replay notes."
                      }
                      success
                      timestamp="00:42"
                      title="Strong hold"
                    />
                    <ReviewNote
                      body="The first correction should shorten the rep and reward before the break, not add more difficulty."
                      timestamp="01:30"
                      title="Broke early"
                    />
                  </div>
                </SurfaceCard>

                <SurfaceCard className="p-6 lg:p-7">
                  <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[#b19e84]">
                    Progress markers
                  </p>
                  <h3 className="mt-3 font-display text-[30px] font-black leading-[0.98] text-[#5d451f]">
                    Success criteria for this drill
                  </h3>
                  <div className="mt-6 space-y-3">
                    {successCriteria.length > 0 ? (
                      successCriteria.map((criterion) => (
                        <div
                          key={criterion}
                          className="flex items-start gap-3 rounded-[22px] bg-[#fbf6ee] px-4 py-4"
                        >
                          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e8f2e4] text-[#5b9a46]">
                            <Check className="size-4" strokeWidth={2.8} />
                          </div>
                          <p className="text-[15px] leading-7 text-[#7f6d54]">
                            {criterion}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="rounded-[24px] bg-[#faf5ed] px-5 py-5 text-[15px] leading-7 text-[#88765d]">
                        Drill success criteria will load here when the sit-stay pack is
                        available.
                      </p>
                    )}
                  </div>
                </SurfaceCard>

                <SurfaceCard className="p-6 lg:p-7">
                  <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[#b19e84]">
                    Dog snapshot
                  </p>
                  <h3 className="mt-3 font-display text-[30px] font-black leading-[0.98] text-[#5d451f]">
                    Keep the profile light and useful.
                  </h3>
                  <div className="mt-6 space-y-4">
                    <div className="rounded-[24px] bg-[#fff7e8] px-5 py-4">
                      <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#b5a286]">
                        Breed
                      </p>
                      <p className="mt-2 text-[17px] font-bold text-[#5d451f]">
                        {primaryDog?.breed || "Add a dog to begin"}
                      </p>
                    </div>
                    <div className="rounded-[24px] bg-[#fff7e8] px-5 py-4">
                      <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#b5a286]">
                        Age
                      </p>
                      <p className="mt-2 text-[17px] font-bold text-[#5d451f]">
                        {primaryDog?.ageMonths ? `${primaryDog.ageMonths} months` : "Unknown"}
                      </p>
                    </div>
                    <div className="rounded-[24px] bg-[#fbf6ee] px-5 py-4">
                      <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#b5a286]">
                        Notes
                      </p>
                      <p className="mt-2 text-[15px] leading-7 text-[#7f6d54]">
                        {primaryDog?.notes || "Store the one detail that changes how the rep should start."}
                      </p>
                    </div>
                  </div>
                </SurfaceCard>
              </aside>
            </div>
          </div>
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-5 z-50 mx-auto flex w-[calc(100%-32px)] max-w-[360px] items-center justify-between rounded-full border border-[#eadfce] bg-white/92 px-4 py-3 shadow-[0_24px_44px_-28px_rgba(91,68,34,0.35)] lg:hidden">
        <MobileTab
          active={activeNav === "home"}
          icon={<Home className="size-5" strokeWidth={2.4} />}
          onClick={() => setActiveNav("home")}
        />
        <MobileTab
          active={activeNav === "sessions"}
          icon={<CirclePlay className="size-5" strokeWidth={2.4} />}
          onClick={() => setActiveNav("sessions")}
        />
        <MobileTab
          active={activeNav === "coach"}
          icon={<MessageCircleMore className="size-5" strokeWidth={2.4} />}
          onClick={() => setActiveNav("coach")}
        />
        <MobileTab
          active={activeNav === "dog"}
          icon={<UserRound className="size-5" strokeWidth={2.4} />}
          onClick={() => setActiveNav("dog")}
        />
      </nav>

      {showModal ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[rgba(58,44,20,0.42)] px-5"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-[34px] border border-[#ece2d3] bg-[linear-gradient(180deg,#fffdf8,#fff8ec)] px-6 py-7 shadow-[0_32px_80px_-36px_rgba(91,68,34,0.46)]"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-[#b09d81]">
              {modalVariant === "launch"
                ? "Ready to practice"
                : modalVariant === "missingDog"
                  ? "Dog profile required"
                  : "Coming soon"}
            </p>
            <h2 className="mt-3 font-display text-[36px] font-black leading-none text-[#5d451f]">
              {modalTitle}
            </h2>
            <p className="mt-4 text-[16px] leading-8 text-[#87745b]">
              {modalVariant === "launch"
                ? "Treats nearby, easy criteria, one calm rep at a time. The goal is a clean session, not a dramatic one."
                : modalVariant === "missingDog"
                  ? "Create a dog profile first so the session history and review notes stay grounded in the right dog."
                  : "This card is here to establish the library shape. The workflow behind it is not wired yet."}
            </p>
            {launchError ? (
              <div className="mt-5 rounded-[24px] border border-[#f1dcb5] bg-[#fff3d9] px-4 py-4 text-[15px] leading-7 text-[#84622c]">
                {launchError}
              </div>
            ) : null}
            <div className="mt-7 flex gap-3">
              <button
                className="flex-1 rounded-full border border-[#e8dcc8] bg-white px-4 py-3 text-sm font-extrabold text-[#6b593f]"
                disabled={isLaunchingSession}
                onClick={() => setShowModal(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="flex-1 rounded-full bg-[#f0a100] px-4 py-3 text-sm font-extrabold text-white shadow-[0_14px_28px_-18px_rgba(240,161,0,0.86)] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isLaunchingSession}
                onClick={() => {
                  if (modalVariant === "launch") {
                    void handlePrimaryAction();
                    return;
                  }

                  setShowModal(false);

                  if (modalVariant === "missingDog") {
                    router.push("/dogs/new");
                    return;
                  }

                  setShowModal(false);
                }}
                type="button"
              >
                {modalVariant === "launch"
                  ? isLaunchingSession
                    ? "Starting..."
                    : "Start session"
                  : modalVariant === "missingDog"
                    ? "Add dog"
                    : "Close"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
