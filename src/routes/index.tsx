import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/safar/Header";
import { Assistant } from "@/components/planner/Assistant";
import { Composer } from "@/components/planner/Composer";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Plan a trip — Saarthi" },
      {
        name: "description",
        content:
          "Speak or type in your language and plan a trip anywhere in India, one question at a time.",
      },
      { property: "og:title", content: "Plan a trip — Saarthi" },
      {
        property: "og:description",
        content: "Hold to speak, release to send. Saarthi plans with you in 11 Indian languages.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlanPage,
});
function PlanPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-2xl px-5 pb-48">
        <Assistant />
      </main>
      <Composer />
    </div>
  );
}
