import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getStarterCardTitle } from "@/features/drill-packs/starter-card-title";

type StarterCardGalleryProps = {
  steps: string[];
};

export function StarterCardGallery({ steps }: StarterCardGalleryProps) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {steps.map((step, index) => (
        <Card
          key={step}
          className="rounded-[28px] border-[#e8dfcf] bg-white/88 shadow-[0_22px_60px_-38px_rgba(91,68,34,0.28)]"
        >
          <CardHeader className="pb-3">
            <div className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#b19e84]">
              Starter card {index + 1}
            </div>
            <CardTitle className="font-display text-2xl font-black text-[#5d451f]">
              {getStarterCardTitle(index)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[15px] leading-8 text-[#7f6d54]">
            {step}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
