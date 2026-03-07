import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type StarterCardGalleryProps = {
  steps: string[];
};

export function StarterCardGallery({ steps }: StarterCardGalleryProps) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {steps.map((step, index) => (
        <Card
          key={step}
          className="border-border/80 bg-card/90 shadow-[0_20px_50px_-30px_rgba(42,76,58,0.38)]"
        >
          <CardHeader className="pb-3">
            <div className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
              Starter card {index + 1}
            </div>
            <CardTitle className="font-display text-2xl text-foreground">
              {index === 0
                ? "Set the rep"
                : index === 1
                  ? "Hold the criteria"
                  : "Pay the win"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-7 text-muted-foreground">
            {step}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
