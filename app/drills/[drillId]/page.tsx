import Link from "next/link";
import { notFound } from "next/navigation";

import { StarterCardGallery } from "@/components/drill/starter-card-gallery";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ensureCoreDrillPacks, getDrillPackById } from "@/features/drill-packs/drill-pack-service";

type DrillPageProps = {
  params: Promise<{
    drillId: string;
  }>;
};

export default async function DrillPage({ params }: DrillPageProps) {
  const { drillId } = await params;
  await ensureCoreDrillPacks();
  const drillPack = await getDrillPackById(drillId);

  if (!drillPack) {
    notFound();
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-10 md:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Badge className="rounded-full bg-accent px-4 py-1 text-[0.7rem] uppercase tracking-[0.22em] text-accent-foreground">
            Drill pack
          </Badge>
          <h1 className="font-display text-5xl text-foreground md:text-6xl">
            {drillPack.title}
          </h1>
        </div>
        <Link
          className="rounded-full border border-border bg-card px-5 py-3 text-sm font-extrabold text-foreground shadow-[0_12px_40px_-12px_rgba(98,77,50,0.1)] transition-transform hover:-translate-y-0.5"
          href="/"
        >
          Back home
        </Link>
      </div>

      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="border-border/80 bg-card/90">
          <CardHeader className="space-y-3">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
              What this drill teaches
            </p>
            <CardTitle className="font-display text-4xl">
              Stable stillness before distance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-7 text-muted-foreground">
            <p>{drillPack.description}</p>
            <div className="space-y-2">
              {drillPack.successCriteria.map((criterion) => (
                <div
                  key={criterion}
                  className="rounded-2xl border border-border/80 bg-background/70 px-4 py-3"
                >
                  {criterion}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <StarterCardGallery steps={drillPack.introSteps} />
      </section>
    </main>
  );
}
