import { notFound } from "next/navigation";

import { PageHero } from "@/components/page-hero";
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
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-5 py-6 lg:px-8 lg:py-8">
      <PageHero
        description="Pre-session setup should feel clean and reassuring: just enough guidance, a short checklist, and a clear path into the live rep."
        eyebrow="Drill pack"
        title={drillPack.title}
      >
        <Badge className="rounded-full bg-[#eef6e7] px-4 py-1.5 text-[0.72rem] uppercase tracking-[0.22em] text-[#4d7d3f]">
          Drill pack
        </Badge>
      </PageHero>

      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="rounded-[32px] border-[#e8dfcf] bg-white/88 shadow-[0_22px_60px_-38px_rgba(91,68,34,0.28)]">
          <CardHeader className="space-y-3">
            <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#b19e84]">
              What this drill teaches
            </p>
            <CardTitle className="font-display text-4xl font-black leading-tight text-[#5d451f]">
              Stable stillness before distance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-[15px] leading-8 text-[#7f6d54]">
            <p>{drillPack.description}</p>
            <div className="space-y-2">
              {drillPack.successCriteria.map((criterion) => (
                <div
                  key={criterion}
                  className="rounded-[22px] border border-[#ece3d3] bg-[#fbf6ee] px-4 py-3"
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
