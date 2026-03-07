"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import {
  ArrowRight,
  ChartSpline,
  CirclePlay,
  Clock3,
  Flame,
  Home,
  MessageCircleMore,
  PawPrint,
  Plus,
  Rocket,
  Sparkles,
  UserRound,
  Video,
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
  icon: ReactNode;
  title: string;
  subtitle: string;
  rating: number;
  level: string;
  duration: string;
  actionLabel: string;
  onAction: () => void;
  actionKind: "start" | "add";
};

type HistoryCardProps = {
  title: string;
  body: string;
  timestamp: string;
  marker: string;
};

function DayDot({ label, active }: { label: string; active: boolean }) {
  return (
    <div
      className={[
        "flex size-8 items-center justify-center rounded-full text-xs font-extrabold transition-all lg:size-9",
        active
          ? "bg-primary text-primary-foreground shadow-[0_4px_10px_rgba(253,197,94,0.4)]"
          : "bg-[#f5f5f5] text-[#999999]",
      ].join(" ")}
    >
      {label}
    </div>
  );
}

function FilterPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={[
        "shrink-0 rounded-full px-5 py-2.5 text-[13px] font-extrabold transition-all lg:px-6",
        active
          ? "bg-primary text-primary-foreground shadow-[0_4px_12px_rgba(253,197,94,0.4)]"
          : "bg-card text-[#666666] shadow-[0_12px_40px_-12px_rgba(98,77,50,0.1)]",
      ].join(" ")}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}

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
        "rounded-[28px] border border-white/50 bg-card shadow-[0_12px_40px_-12px_rgba(98,77,50,0.1)]",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}

function DrillCard({
  icon,
  title,
  subtitle,
  rating,
  level,
  duration,
  actionLabel,
  onAction,
  actionKind,
}: DrillCardProps) {
  return (
    <SurfaceCard className="p-5 lg:p-6">
      <div className="flex items-center gap-4">
        <div className="relative flex size-20 shrink-0 items-center justify-center rounded-full bg-[#fff8e8] shadow-[0_4px_12px_rgba(0,0,0,0.05)] lg:size-24">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[17px] font-extrabold leading-tight text-foreground lg:text-[20px]">
            {title}
          </h3>
          <p className="mt-1 text-sm font-medium leading-6 text-[#666666]">
            {subtitle}
          </p>
          <div className="mt-3 flex items-center gap-1 text-xs">
            {Array.from({ length: 5 }).map((_, index) => (
              <span
                key={index}
                className={index < rating ? "text-primary" : "text-[#eeeeee]"}
              >
                ★
              </span>
            ))}
            <span className="ml-1 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#999999]">
              {level}
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[15px] font-extrabold text-foreground lg:text-base">
              {duration}
            </span>
          <button
            aria-label={
              actionKind === "start" ? `${actionLabel} ${title}` : `Add ${title}`
            }
            className={
              actionKind === "start"
                ? "rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground shadow-[0_4px_12px_rgba(253,197,94,0.35)] lg:px-5"
                  : "flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground"
              }
              onClick={onAction}
              type="button"
            >
              {actionKind === "start" ? (
                actionLabel
              ) : (
                <Plus className="size-4" strokeWidth={2.6} />
              )}
            </button>
          </div>
        </div>
      </div>
    </SurfaceCard>
  );
}

function HistoryCard({ title, body, timestamp, marker }: HistoryCardProps) {
  return (
    <div className="rounded-[22px] bg-white px-4 py-4 shadow-[0_12px_40px_-12px_rgba(98,77,50,0.1)]">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex size-5 items-center justify-center rounded-full bg-[#fff2cf] text-[10px] font-extrabold text-foreground">
          C
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
          {timestamp}
        </span>
      </div>
      <p className="text-sm font-medium leading-6 text-[#666666]">{body}</p>
      <div className="mt-4 flex gap-3 border-t border-border pt-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#333333] text-[10px] font-semibold text-white">
          ▶ {marker}
        </div>
        <div>
          <h3 className="font-display text-sm font-extrabold text-foreground">
            {title}
          </h3>
          <p className="text-xs font-medium leading-5 text-[#666666]">
            Clickable timestamps and replay markers will live here.
          </p>
        </div>
      </div>
    </div>
  );
}

function DesktopNav({
  activeNav,
  setActiveNav,
}: {
  activeNav: string;
  setActiveNav: (value: string) => void;
}) {
  const navItems = [
    { id: "home", icon: Home, label: "Home" },
    { id: "play", icon: CirclePlay, label: "Sessions" },
    { id: "chat", icon: MessageCircleMore, label: "Coach" },
    { id: "profile", icon: UserRound, label: "Dog" },
  ];

  return (
    <div className="hidden rounded-[26px] bg-[#1a1a1a] p-3 xl:block">
      <div className="space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;

          return (
            <button
              key={item.id}
              className={[
                "flex w-full items-center gap-3 rounded-[18px] px-4 py-3 text-left transition-all",
                active
                  ? "bg-white/8 text-primary"
                  : "text-white/55 hover:bg-white/5 hover:text-white/80",
              ].join(" ")}
              onClick={() => setActiveNav(item.id)}
              type="button"
            >
              <Icon className="size-5" strokeWidth={2.1} />
              <span className="text-sm font-extrabold">{item.label}</span>
              <span
                className={[
                  "ml-auto size-1.5 rounded-full transition-opacity",
                  active ? "bg-primary opacity-100" : "bg-primary opacity-0",
                ].join(" ")}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MobileDock({
  activeNav,
  setActiveNav,
}: {
  activeNav: string;
  setActiveNav: (value: string) => void;
}) {
  const navItems = [
    { id: "home", icon: Home },
    { id: "play", icon: CirclePlay },
    { id: "chat", icon: MessageCircleMore },
    { id: "profile", icon: UserRound },
  ];

  return (
    <nav className="fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-48px)] max-w-[380px] -translate-x-1/2 justify-around rounded-full bg-[#1a1a1a] px-4 py-4 shadow-[0_15px_40px_rgba(0,0,0,0.2)] xl:hidden">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = activeNav === item.id;

        return (
          <button
            key={item.id}
            className="flex flex-col items-center gap-1"
            onClick={() => setActiveNav(item.id)}
            type="button"
          >
            <Icon
              className={active ? "size-6 text-primary" : "size-6 text-white/50"}
              strokeWidth={2.1}
            />
            <span
              className={
                active
                  ? "size-1 rounded-full bg-primary"
                  : "size-1 rounded-full bg-primary/0"
              }
            />
          </button>
        );
      })}
    </nav>
  );
}

export function AppShell() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [activeFilter, setActiveFilter] = useState("For You");
  const [activeNav, setActiveNav] = useState("home");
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
      <main className="mx-auto min-h-screen w-full max-w-7xl px-6 pb-28 pt-6 lg:px-8 lg:pb-10 xl:px-10">
        <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <div className="h-48 animate-pulse rounded-[28px] bg-white/80" />
            <div className="hidden h-52 animate-pulse rounded-[28px] bg-[#1a1a1a] xl:block" />
          </div>
          <div className="space-y-6">
            <div className="h-28 animate-pulse rounded-[28px] bg-white/80" />
            <div className="h-36 animate-pulse rounded-[28px] bg-white/80" />
            <div className="h-36 animate-pulse rounded-[28px] bg-[#1a1a1a]" />
          </div>
          <div className="space-y-6">
            <div className="h-60 animate-pulse rounded-[28px] bg-white/80" />
            <div className="h-44 animate-pulse rounded-[28px] bg-white/80" />
          </div>
        </div>
      </main>
    );
  }

  if (state.status === "error") {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-6 pb-16 pt-6">
        <SurfaceCard className="w-full p-8">
          <h1 className="font-display text-3xl font-extrabold text-foreground">
            Bootstrap failed
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#666666]">
            {state.error}
          </p>
          <button
            className="mt-6 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-primary-foreground shadow-[0_4px_12px_rgba(253,197,94,0.35)]"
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
  const streakDays = [true, true, true, false, false, false, false];
  const filters = ["For You", "Obedience", "Tricks", "Agility"];
  const displayName = primaryDog ? `${primaryDog.name} & You` : "Training Day";
  const dogBadge = primaryDog
    ? `Lvl ${Math.min(5, state.data.dogs.length + 1)}`
    : "Lvl 1";
  const canLaunchSession = Boolean(primaryDog && sitStayPack);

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
      <main className="mx-auto min-h-screen w-full max-w-7xl px-6 pb-28 pt-6 lg:px-8 lg:pb-10 xl:px-10 xl:pt-8">
        <header className="mb-6 flex flex-col gap-4 lg:mb-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[13px] font-medium text-[#666666]">Good Morning,</p>
            <h1 className="font-display text-[32px] font-extrabold leading-tight text-foreground md:text-[42px]">
              {displayName}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-[#666666] md:text-[15px]">
              A desktop-first workspace for homework sessions, coach feedback, and
              the live sit-stay review flow we&apos;re wiring next.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full bg-white px-4 py-2 shadow-[0_12px_40px_-12px_rgba(98,77,50,0.1)]">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-foreground">
                {dogBadge}
              </span>
              <div className="ml-3 flex size-8 items-center justify-center rounded-full bg-[#fff2cf] text-sm font-extrabold text-foreground">
                {primaryDog ? primaryDog.name.slice(0, 1).toUpperCase() : "D"}
              </div>
            </div>
            <button
              className="rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-primary-foreground shadow-[0_4px_12px_rgba(253,197,94,0.35)]"
              onClick={() => router.push("/dogs/new")}
              type="button"
            >
              Add dog
            </button>
          </div>
        </header>

        <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)_360px]">
          <aside className="space-y-6">
            <SurfaceCard className="relative overflow-hidden p-6 lg:p-7">
              <div className="pointer-events-none absolute right-1 top-1 size-24 rounded-full border border-border" />
              <div className="pointer-events-none absolute right-4 top-4 size-20 rounded-full border border-dashed border-primary/40" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[20px] font-extrabold text-foreground">
                    Weekly Streak
                  </h2>
                  <button
                    className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#eeb54d]"
                    type="button"
                  >
                    View Stats
                  </button>
                </div>
                <p className="mt-2 text-sm font-medium leading-7 text-[#666666]">
                  Consistency is the product. The app should make it obvious what
                  to repeat next session.
                </p>
                <div className="mt-5 flex gap-2">
                  {["M", "T", "W", "T", "F", "S", "S"].map((label, index) => (
                    <DayDot
                      key={`${label}-${index}`}
                      active={streakDays[index]}
                      label={label}
                    />
                  ))}
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-[20px] bg-[#fff8ea] px-4 py-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                      Today
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-foreground">12m</p>
                  </div>
                  <div className="rounded-[20px] bg-[#fff8ea] px-4 py-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                      Focus
                    </p>
                    <p className="mt-1 text-base font-extrabold text-foreground">
                      Sit-Stay
                    </p>
                  </div>
                </div>
              </div>
            </SurfaceCard>

            <DesktopNav activeNav={activeNav} setActiveNav={setActiveNav} />

            <SurfaceCard className="hidden bg-[#1a1a1a] p-6 text-white xl:block">
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.05em] text-primary">
                <Sparkles className="size-3.5" strokeWidth={2.4} />
                Coach snapshot
              </div>
              <h2 className="mt-3 font-display text-[22px] font-extrabold">
                Great focus happens before the hard rep.
              </h2>
              <p className="mt-3 text-sm leading-7 text-white/70">
                {primaryDog
                  ? `${primaryDog.name} is a strong candidate for short successful reps. Keep the first win easy and return before the break.`
                  : "This block becomes the last-session highlight reel once uploads and reviews are wired."}
              </p>
              <div className="mt-5 rounded-[20px_20px_20px_0] border border-white/10 bg-white/10 px-4 py-3 text-sm backdrop-blur-sm">
                <span className="font-extrabold text-primary">Hint:</span>{" "}
                <span className="text-white">
                  Wait for visible stillness before you take the first step back.
                </span>
              </div>
            </SurfaceCard>
          </aside>

          <section className="space-y-6">
            <SurfaceCard className="p-6 lg:p-7">
              <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                  <Flame className="size-3.5 text-primary" strokeWidth={2.4} />
                  Homework home
                </div>
                <h2 className="mt-3 font-display text-[30px] font-extrabold leading-tight text-foreground lg:text-[38px]">
                  Between lessons is where training either compounds or leaks.
                </h2>
                  <p className="mt-3 text-sm leading-7 text-[#666666] lg:max-w-xl">
                    The shell is now running on the real local data store. Next up:
                    live sessions, local recording, and the review player on top of
                    this desktop workspace.
                  </p>
                </div>
                <button
                  aria-label="Open sit-stay session"
                  className="inline-flex items-center gap-2 self-start rounded-full bg-[#1a1a1a] px-5 py-3 text-sm font-extrabold text-white shadow-[0_12px_30px_-16px_rgba(0,0,0,0.45)]"
                  onClick={() =>
                    openModal(
                      sitStayPack?.title ?? "Sit-Stay",
                      canLaunchSession ? "launch" : "missingDog",
                    )
                  }
                  type="button"
                >
                  {canLaunchSession ? "Start sit-stay" : "Add your first dog"}
                  <ArrowRight className="size-4" strokeWidth={2.5} />
                </button>
              </div>
            </SurfaceCard>

            <div className="filters-scroll flex gap-3 overflow-x-auto pb-1">
              {filters.map((filter) => (
                <FilterPill
                  key={filter}
                  active={activeFilter === filter}
                  label={filter}
                  onClick={() => setActiveFilter(filter)}
                />
              ))}
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              <DrillCard
                actionKind="start"
                actionLabel="Start"
                duration="5 min"
                icon={<PawPrint className="size-10 text-primary" strokeWidth={2.1} />}
                level="Beginner"
                onAction={() =>
                  openModal(
                    sitStayPack?.title ?? "Sit & Stay",
                    canLaunchSession ? "launch" : "missingDog",
                  )
                }
                rating={3}
                subtitle={
                  sitStayPack?.description ??
                  "Practice stillness first, then layer on duration and distance."
                }
                title={sitStayPack?.title ?? "Sit & Stay"}
              />
              <DrillCard
                actionKind="add"
                actionLabel="Add"
                duration="10 min"
                icon={<Rocket className="size-10 text-primary" strokeWidth={2.1} />}
                level="Intermediate"
                onAction={() => openModal("Recall Practice", "comingSoon")}
                rating={4}
                subtitle="Planned next drill pack. Included here so the desktop layout feels like a real library."
                title="Recall Practice"
              />
            </div>

            <SurfaceCard className="overflow-hidden bg-[#1a1a1a] p-6 text-white xl:hidden">
              <div className="mb-3 flex items-center justify-between gap-3 text-[11px] font-extrabold uppercase tracking-[0.05em]">
                <span className="text-primary">Live coaching preview</span>
                <span className="text-white/60">{sitStayPack?.title ?? "Sit & Stay"}</span>
              </div>
              <h2 className="font-display text-[20px] font-extrabold">
                Great focus happens before the hard rep.
              </h2>
              <p className="mt-2 text-[13px] font-medium leading-6 text-white/70">
                {primaryDog
                  ? `${primaryDog.name} is a great candidate for short successful reps. Keep the first win easy.`
                  : "This is where the live hints and last session summary will surface once the recording flow is wired in."}
              </p>
              <div className="mt-4 rounded-[20px_20px_20px_0] border border-white/10 bg-white/10 px-4 py-3 text-sm backdrop-blur-sm">
                <span className="font-extrabold text-primary">Hint:</span>{" "}
                <span className="text-white">
                  Wait for visible stillness before you take the first step back.
                </span>
              </div>
            </SurfaceCard>

            <SurfaceCard className="p-6 lg:p-7">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                    <Video className="size-3.5 text-primary" strokeWidth={2.3} />
                    Last session review
                  </div>
                  <h2 className="mt-3 font-display text-[26px] font-extrabold text-foreground">
                    Review findings should feel clickable, not buried in chat.
                  </h2>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:min-w-[210px]">
                  <div className="rounded-[20px] bg-[#fff8ea] px-4 py-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                      Timestamps
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-foreground">6</p>
                  </div>
                  <div className="rounded-[20px] bg-[#fff8ea] px-4 py-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                      Mode
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-foreground">Video</p>
                  </div>
                </div>
              </div>
              <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="rounded-[24px] border border-white/10 bg-[#252525] p-4 text-white shadow-inner">
                  <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.05em] text-white/60">
                    <span>Replay player</span>
                    <span>2h ago</span>
                  </div>
                  <div className="mt-4 aspect-video rounded-[20px] bg-[linear-gradient(135deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02))] p-5">
                    <div className="flex h-full flex-col justify-between">
                      <div className="flex items-center gap-2 text-white/75">
                        <CirclePlay className="size-8 text-primary" strokeWidth={2.1} />
                        <div>
                          <p className="text-sm font-extrabold text-white">
                            Sit-stay session replay
                          </p>
                          <p className="text-xs text-white/60">
                            Review markers will anchor to the uploaded recording.
                          </p>
                        </div>
                      </div>
                      <div>
                        <div className="relative h-2 rounded-full bg-white/10">
                          <div className="absolute inset-y-0 left-[14%] w-[34%] rounded-full bg-primary" />
                          <div className="absolute -top-1.5 left-[18%] size-5 rounded-full border-4 border-[#252525] bg-white" />
                          <div className="absolute -top-1 left-[48%] size-4 rounded-full bg-primary" />
                          <div className="absolute -top-1 left-[72%] size-4 rounded-full bg-white/55" />
                        </div>
                        <div className="mt-3 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.05em] text-white/45">
                          <span>0:42 body position</span>
                          <span>1:18 clean rep</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-[24px] bg-[#fff8e1] p-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                      Priority
                    </p>
                    <p className="mt-2 text-sm font-medium leading-7 text-[#666666]">
                      Start the rep only after a full beat of stillness. This is the
                      cleanest early coaching win for casual owners.
                    </p>
                  </div>
                  <div className="rounded-[24px] bg-[#fff8ea] p-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                      Next session plan
                    </p>
                    <p className="mt-2 text-sm font-medium leading-7 text-[#666666]">
                      Three short reps. No added distance until the first two reps
                      are clean.
                    </p>
                  </div>
                </div>
              </div>
            </SurfaceCard>
          </section>

          <aside className="space-y-6">
            <SurfaceCard className="p-6 lg:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                    <ChartSpline className="size-3.5 text-primary" strokeWidth={2.3} />
                    Coach history
                  </div>
                  <h2 className="mt-3 font-display text-[24px] font-extrabold text-foreground">
                    Feedback should read like a case file.
                  </h2>
                </div>
              </div>
              <div className="mt-5 space-y-4">
                <HistoryCard
                  body={
                    primaryDog
                      ? `${primaryDog.name} breaks the rep when you move too early. Wait for stillness before stepping back.`
                      : "Your review findings will land here with clickable timestamps once uploads are wired."
                  }
                  marker="0:42"
                  timestamp="Example review • 10:30 AM"
                  title="Body positioning"
                />
                <div className="ml-8 rounded-[20px_4px_20px_20px] bg-[#fff8e1] p-4 shadow-[0_12px_40px_-12px_rgba(98,77,50,0.1)]">
                  <p className="text-sm font-medium leading-6 text-[#666666]">
                    Got it. Tomorrow we&apos;ll keep the reps shorter and reward before
                    the break.
                  </p>
                </div>
              </div>
            </SurfaceCard>

            <SurfaceCard className="p-6 lg:p-7">
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                <Clock3 className="size-3.5 text-primary" strokeWidth={2.3} />
                Starter visuals
              </div>
              <h2 className="mt-3 font-display text-[24px] font-extrabold text-foreground">
                Pre-session cues for the next rep
              </h2>
              <div className="mt-5 space-y-3">
                {(sitStayPack?.introSteps ?? []).map((step, index) => (
                  <div
                    key={step}
                    className="rounded-[22px] bg-[#fff8ea] px-4 py-4"
                  >
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#999999]">
                      Card {index + 1}
                    </p>
                    <p className="mt-2 text-sm font-medium leading-7 text-[#666666]">
                      {step}
                    </p>
                  </div>
                ))}
              </div>
            </SurfaceCard>
          </aside>
        </div>
      </main>

      <MobileDock activeNav={activeNav} setActiveNav={setActiveNav} />

      {showModal ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 px-6"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-[420px] rounded-[28px] bg-white px-6 py-8 shadow-[0_20px_50px_-10px_rgba(98,77,50,0.25)]"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="font-display text-[22px] font-extrabold text-foreground">
              {modalTitle}
            </h2>
            <p className="mt-3 text-sm font-medium leading-7 text-[#666666]">
              {modalVariant === "launch"
                ? "Ready to start this drill? Make sure you have treats, simple criteria, and a low-distraction setup."
                : modalVariant === "missingDog"
                  ? "Create a dog profile first so the session can be saved against the right training history."
                  : "This card is part of the design system. The real workflow for this drill has not been wired yet."}
            </p>
            {launchError ? (
              <div className="mt-4 rounded-[20px] border border-[#f6ddb0] bg-[#fff2cf] px-4 py-3 text-sm font-medium leading-6 text-[#7b5d2d]">
                {launchError}
              </div>
            ) : null}
            <div className="mt-6 flex gap-3">
              <button
                className="flex-1 rounded-full border-2 border-primary bg-transparent px-4 py-3 text-sm font-extrabold text-foreground"
                disabled={isLaunchingSession}
                onClick={() => setShowModal(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="flex-1 rounded-full bg-primary px-4 py-3 text-sm font-extrabold text-primary-foreground shadow-[0_4px_12px_rgba(253,197,94,0.4)] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isLaunchingSession}
                onClick={() => {
                  if (modalVariant === "launch") {
                    void handlePrimaryAction();
                    return;
                  }

                  setShowModal(false);

                  if (modalVariant === "missingDog") {
                    router.push("/dogs/new");
                  }
                }}
                type="button"
              >
                {modalVariant === "launch"
                  ? isLaunchingSession
                    ? "Starting..."
                    : "Let's Go"
                  : modalVariant === "missingDog"
                    ? "Add Dog"
                    : "Coming Soon"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
