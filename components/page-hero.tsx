import Link from "next/link";
import { type ReactNode } from "react";

type PageHeroProps = {
  eyebrow: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  children?: ReactNode;
};

export function PageHero({
  eyebrow,
  title,
  description,
  actionLabel = "Back home",
  actionHref = "/",
  children,
}: PageHeroProps) {
  return (
    <div className="rounded-[34px] border border-[#ece2d3] bg-[linear-gradient(180deg,rgba(255,253,248,0.96),rgba(255,248,236,0.92))] px-6 py-7 shadow-[0_28px_60px_-44px_rgba(91,68,34,0.35)] lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-3">
          <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#b19e84]">
            {eyebrow}
          </p>
          <h1 className="font-display text-[48px] font-black leading-[0.92] text-[#5d451f] md:text-[62px]">
            {title}
          </h1>
          <p className="max-w-[42ch] text-[16px] leading-8 text-[#87745b]">
            {description}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {children}
          <Link
            className="rounded-full border border-[#e8dcc8] bg-white px-5 py-3 text-sm font-extrabold text-[#6b593f] shadow-[0_14px_28px_-18px_rgba(91,68,34,0.18)] transition-transform hover:-translate-y-0.5"
            href={actionHref}
          >
            {actionLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
