import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Map } from "lucide-react";
import { Header, headerButton } from "@/components/safar/Header";
import { Assistant } from "@/components/planner/Assistant";
import { Composer } from "@/components/planner/Composer";
import { usePlanner } from "@/components/planner/PlannerProvider";
export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "Ask Safar — a voice-first trip planner" },
      {
        name: "description",
        content:
          "Hold to speak, release to send. Plan and change an Indian itinerary in one conversation.",
      },
      { property: "og:title", content: "Ask Safar — a voice-first trip planner" },
      { property: "og:description", content: "Chat on top, a living itinerary underneath." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssistantPage,
});
function AssistantPage() {
  const planner = usePlanner();
  return (
    <div className="min-h-screen">
      <Header
        left={
          <Link to="/" className={headerButton} aria-label="My Trips">
            <ChevronLeft className="size-4" />
            <span className="hidden sm:inline">My Trips</span>
          </Link>
        }
        right={
          planner.itinerary.days.length ? (
            <Link to="/trip" className={headerButton}>
              <Map className="size-4" />
              Trip
            </Link>
          ) : undefined
        }
      />
      <main className="mx-auto max-w-2xl px-5 pb-56">
        <Assistant />
      </main>
      <Composer />
    </div>
  );
}
