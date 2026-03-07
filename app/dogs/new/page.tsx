import Link from "next/link";

import { DogForm } from "@/components/dog/dog-form";

export default function NewDogPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-8 px-6 py-10 md:py-14">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Setup
          </p>
          <h1 className="font-display text-5xl text-foreground">New dog</h1>
        </div>
        <Link
          className="rounded-full border border-border bg-card px-5 py-3 text-sm font-extrabold text-foreground shadow-[0_12px_40px_-12px_rgba(98,77,50,0.1)] transition-transform hover:-translate-y-0.5"
          href="/"
        >
          Back home
        </Link>
      </div>
      <DogForm />
    </main>
  );
}
