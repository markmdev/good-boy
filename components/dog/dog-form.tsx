"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type FormState = {
  name: string;
  breed: string;
  ageMonths: string;
  notes: string;
};

const initialState: FormState = {
  name: "",
  breed: "",
  ageMonths: "",
  notes: "",
};

export function DogForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState<FormState>(initialState);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const response = await fetch("/api/dogs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(form),
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      setError(data?.error ?? "Could not save your dog right now.");
      return;
    }

    startTransition(() => {
      router.push("/");
      router.refresh();
    });
  }

  return (
    <Card className="rounded-[32px] border-[#e8dfcf] bg-white/88 shadow-[0_22px_60px_-38px_rgba(91,68,34,0.28)]">
      <CardHeader className="space-y-3">
        <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#b19e84]">
          Dog profile
        </p>
        <CardTitle className="font-display text-4xl font-black text-[#5d451f]">
          Add the dog you are training
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="text-sm font-bold text-[#6c593f]" htmlFor="name">
              Dog name
            </label>
            <Input
              id="name"
              name="name"
              placeholder="Milo"
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
            />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-bold text-[#6c593f]" htmlFor="breed">
                Breed
              </label>
              <Input
                id="breed"
                name="breed"
                placeholder="Golden Retriever"
                value={form.breed}
                onChange={(event) =>
                  setForm((current) => ({ ...current, breed: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-[#6c593f]" htmlFor="ageMonths">
                Age in months
              </label>
              <Input
                id="ageMonths"
                inputMode="numeric"
                name="ageMonths"
                placeholder="18"
                value={form.ageMonths}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    ageMonths: event.target.value,
                  }))
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-[#6c593f]" htmlFor="notes">
              Training notes
            </label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="Beginner. Gets excited when I step away."
              value={form.notes}
              onChange={(event) =>
                setForm((current) => ({ ...current, notes: event.target.value }))
              }
            />
          </div>
          {error ? (
            <p className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button disabled={isPending} size="lg" type="submit">
            {isPending ? "Saving profile..." : "Save dog"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
