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
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-5 py-6 lg:px-8 lg:py-8">
      <div className="rounded-[34px] border border-[#ece2d3] bg-[linear-gradient(180deg,rgba(255,253,248,0.96),rgba(255,248,236,0.92))] px-6 py-7 shadow-[0_28px_60px_-44px_rgba(91,68,34,0.35)] lg:px-8 lg:py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-3">
            <Badge className="rounded-full bg-[#eef6e7] px-4 py-1.5 text-[0.72rem] uppercase tracking-[0.22em] text-[#4d7d3f]">
            Drill pack
            </Badge>
            <h1 className="font-display text-[52px] font-black leading-[0.92] text-[#5d451f] md:text-[68px]">
              {drillPack.title}
            </h1>
            <p className="max-w-[42ch] text-[16px] leading-8 text-[#87745b]">
              Pre-session setup should feel clean and reassuring: just enough guidance,
              a short checklist, and a clear path into the live rep.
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
