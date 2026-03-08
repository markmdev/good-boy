import Link from "next/link";

import { DogForm } from "@/components/dog/dog-form";

export default function NewDogPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-5 py-6 lg:px-8 lg:py-8">
      <div className="rounded-[34px] border border-[#ece2d3] bg-[linear-gradient(180deg,rgba(255,253,248,0.96),rgba(255,248,236,0.92))] px-6 py-7 shadow-[0_28px_60px_-44px_rgba(91,68,34,0.35)] lg:px-8 lg:py-8">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-3">
            <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#b19e84]">
            Setup
            </p>
            <h1 className="font-display text-[52px] font-black leading-[0.92] text-[#5d451f]">
              New dog
            </h1>
            <p className="max-w-[40ch] text-[16px] leading-8 text-[#87745b]">
              Keep profiles simple: enough context to ground coaching, not a giant
              intake form.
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
      <DogForm />
    </main>
  );
}
