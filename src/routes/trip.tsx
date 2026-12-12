import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, Plus, Check } from "lucide-react";
import { z } from "zod";
import { Header, headerButton } from "@/components/safar/Header";
import { ItineraryView } from "@/components/planner/ItineraryView";
import { usePlanner } from "@/components/planner/PlannerProvider";
import { EmailSignIn } from "@/components/planner/MyTrips";
export const Route = createFileRoute("/trip")({
  validateSearch: z.object({ tab: z.string().optional(), day: z.number().optional() }),
  head: () => ({
    meta: [
      { title: "Your itinerary — Safar" },
      {
        name: "description",
        content: "A living day-by-day plan, ideas and notes for your trip in India.",
      },
      { property: "og:title", content: "Your itinerary — Safar" },
      { property: "og:description", content: "Change your plans with a conversation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TripPage,
});
function TripPage() {
  const { tab, day } = Route.useSearch();
  const planner = usePlanner();
  return (
    <div className="min-h-screen">
      <Header
        left={
          <Link to="/" aria-label="My Trips" className={headerButton}>
            <ChevronLeft className="size-4" />
            My Trips
          </Link>
        }
        right={
          planner.user && planner.itinerary.days.length ? (
            <button
              type="button"
              onClick={planner.save}
              disabled={planner.saving || planner.saved}
              className={headerButton}
            >
              {planner.saved && <Check className="size-4" />}
              {planner.saving ? "Saving…" : planner.saved ? "Saved" : "Save trip"}
            </button>
          ) : undefined
        }
      />
      <main className="mx-auto max-w-2xl px-5 pt-6 pb-36">
        <ItineraryView tab={tab === "ideas" || tab === "bookings" ? tab : "itinerary"} day={day} />
        {!planner.user && !!planner.itinerary.days.length && (
          <div className="mt-8">
            <EmailSignIn />
          </div>
        )}
      </main>
      <div className="fixed inset-x-0 bottom-0 bg-linear-to-t from-background via-background to-background/0 pt-8">
        <div className="safe-bottom mx-auto flex max-w-2xl gap-3 px-5 pb-5">
          <Link
            to="/assistant"
            className="inline-flex h-14 flex-1 items-center justify-center rounded-full border border-primary/30 bg-card font-semibold text-primary shadow-lift"
          >
            Continue asking AI
          </Link>
          <Link
            to="/trip"
            search={{ tab: "ideas" }}
            aria-label="Add ideas to the trip"
            className="inline-flex size-14 items-center justify-center rounded-full border border-border bg-card shadow-lift"
          >
            <Plus className="size-5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
