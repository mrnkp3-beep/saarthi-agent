import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, Check } from "lucide-react";
import { z } from "zod";
import { Header, headerButton } from "@/components/safar/Header";
import { TripCheckout } from "@/components/planner/BookingPanel";
import { ItineraryView } from "@/components/planner/ItineraryView";
import { usePlanner } from "@/components/planner/PlannerProvider";
import { TripPasses } from "@/components/planner/TripPasses";
import { EmailSignIn } from "@/components/planner/YouSheet";
import { tripStatus } from "@/lib/planner/bookings";
export const Route = createFileRoute("/trip")({
  validateSearch: z.object({ tab: z.string().optional(), day: z.number().optional() }),
  head: () => ({
    meta: [
      { title: "Your itinerary — Saarthi" },
      {
        name: "description",
        content: "A living day-by-day plan, ideas and notes for your trip in India.",
      },
      { property: "og:title", content: "Your itinerary — Saarthi" },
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
  // A trip with anything paid belongs to My Trips: it goes back there and opens on its passes.
  const booked = tripStatus(planner.itinerary.bookings ?? []) !== "planned";
  return (
    <div className="min-h-screen">
      <Header
        left={
          <Link
            to={booked ? "/my-trips" : "/itineraries"}
            aria-label={booked ? "Back to My Trips" : "Back to Itineraries"}
            className={headerButton}
          >
            <ChevronLeft className="size-4" />
            {booked ? "My Trips" : "Itineraries"}
          </Link>
        }
      />
      <main className="mx-auto max-w-2xl px-5 pt-6 pb-44">
        {planner.user && planner.itinerary.days.length ? (
          <button
            type="button"
            onClick={planner.save}
            disabled={planner.saving || planner.saved}
            className={`${headerButton} mb-3 ml-auto flex border border-border bg-card`}
          >
            {planner.saved && <Check className="size-4" />}
            {planner.saving ? "Saving…" : planner.saved ? "Saved" : "Save trip"}
          </button>
        ) : null}
        {booked && tab === "bookings" ? (
          <TripPasses />
        ) : (
          <ItineraryView tab={tab === "bookings" ? tab : "itinerary"} day={day} />
        )}
        <TripCheckout />
        {planner.ready && !planner.user && planner.nudge && !!planner.itinerary.days.length && (
          <div className="mt-8">
            <EmailSignIn
              title={`Save your ${planner.itinerary.title} plan?`}
              text="Sign in with an email link to open it anytime, on any device. Until then it is kept on this phone."
              onSkip={planner.dismissNudge}
            />
          </div>
        )}
      </main>
      <div className="fixed inset-x-0 bottom-[calc(4rem_+_env(safe-area-inset-bottom))] z-30 bg-linear-to-t from-background via-background to-background/0 pt-8">
        <div className="mx-auto flex max-w-2xl gap-3 px-5 pb-3">
          <Link
            to="/"
            className="inline-flex h-14 flex-1 items-center justify-center rounded-full border border-primary/30 bg-card font-semibold text-primary shadow-lift"
          >
            Continue asking AI
          </Link>
        </div>
      </div>
    </div>
  );
}
