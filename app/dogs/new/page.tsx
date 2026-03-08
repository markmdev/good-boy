import { DogForm } from "@/components/dog/dog-form";
import { PageHero } from "@/components/page-hero";

export default function NewDogPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-5 py-6 lg:px-8 lg:py-8">
      <PageHero
        description="Keep profiles simple: enough context to ground coaching, not a giant intake form."
        eyebrow="Setup"
        title="New dog"
      />
      <DogForm />
    </main>
  );
}
