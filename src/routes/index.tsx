import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Header, headerButton } from "@/components/safar/Header";
import { usePlanner } from "@/components/planner/PlannerProvider";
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
  const planner = usePlanner();
  const started = planner.chat.length > 0 || planner.itinerary.days.length > 0;
  return (
    <div className="min-h-screen">
      <Header
        left={
          started && (
            // Leaving keeps the conversation in recent chats when the traveller said something in it.
            <button type="button" onClick={planner.newTrip} className={headerButton}>
              <ChevronLeft className="size-5" />
              Back
            </button>
          )
        }
      />
      <main className="mx-auto max-w-2xl px-5 pb-48">
        <Assistant />
      </main>
      <Composer />
    </div>
  );
}
