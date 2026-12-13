import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, MessageCircleQuestion, Mic, Phone } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { companionTrips, helpline, starterQuestions, whatsappLink } from "@/lib/planner/support";
import type { Thread } from "@/lib/planner/threads";
import { listTrips } from "@/lib/planner/trips.functions";
import { ConciergeCard } from "./ConciergeCard";
import { usePlanner } from "./PlannerProvider";

/** Works with or without a trip: the helpline and Saarthi are always first. Trips come from the same places as Itineraries and My Trips. */
export function Companion() {
  const planner = usePlanner();
  if (!planner.user) return <Help stored={planner.guestTrips} />;
  return (
    <Suspense fallback={<Help stored={[]} />}>
      <SavedHelp />
    </Suspense>
  );
}

function SavedHelp() {
  const planner = usePlanner();
  const list = useServerFn(listTrips);
  const { data } = useSuspenseQuery({
    queryKey: ["trips", planner.user?.id],
    queryFn: () => list(),
  });
  return <Help stored={data} />;
}

function Help({ stored }: { stored: Thread[] }) {
  const planner = usePlanner();
  const navigate = useNavigate();
  const [pickedId, setPickedId] = useState("");
  const [queued, setQueued] = useState<{ id: string; prompt: string } | null>(null);
  const trips = companionTrips(
    { id: planner.tripId, itinerary: planner.itinerary, chat: planner.chat },
    stored,
  ).slice(0, 6);
  const trip = trips.find((entry) => entry.id === pickedId) ?? trips[0];
  // A question about a trip that is not open waits until that trip is, so it never lands in another chat.
  useEffect(() => {
    if (!queued || planner.tripId !== queued.id) return;
    setQueued(null);
    planner.send(queued.prompt);
    navigate({ to: "/" }).catch(() => toast("Couldn't open Plan."));
  }, [queued, planner, navigate]);
  const ask = (prompt: string) => {
    if (!trip) return;
    if (trip.id !== planner.tripId) planner.openTrip(trip);
    setQueued({ id: trip.id, prompt });
  };
  const outline =
    "grid min-h-16 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border border-primary/30 bg-card px-5 py-3 shadow-soft";
  return (
    <div className="pt-6">
      <h1 className="font-display text-4xl font-semibold">Companion</h1>
      <p data-testid="companion-intro" className="mt-2 text-base leading-relaxed text-muted-foreground">
        {trip
          ? `Help for ${trip.itinerary.title}, before, during and after the journey.`
          : "Ask anything, even before you book. A person or Saarthi can help you decide."}
      </p>
      {trips.length > 1 && trip && (
        <div role="group" aria-label="Choose a trip" className="mt-4 flex flex-wrap gap-2">
          {trips.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={entry.id === trip.id}
              onClick={() => setPickedId(entry.id)}
              className={`min-h-11 max-w-full truncate rounded-full px-4 text-sm font-semibold ${entry.id === trip.id ? "bg-primary text-primary-foreground" : "border border-border bg-card"}`}
            >
              {entry.itinerary.title}
            </button>
          ))}
        </div>
      )}
      <div className="mt-5 grid gap-3">
        <a
          href={helpline.href}
          className="grid min-h-16 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl bg-primary px-5 py-3 text-primary-foreground shadow-lift"
        >
          <Phone className="size-6 shrink-0" />
          <span className="min-w-0">
            <span className="block text-base font-semibold">Call the helpline</span>
            <span className="block text-sm opacity-90">{helpline.label}</span>
          </span>
        </a>
        <a
          href={whatsappLink(trip?.itinerary)}
          target="_blank"
          rel="noopener noreferrer"
          className={outline}
        >
          <MessageCircle className="size-6 shrink-0 text-primary" />
          <span className="min-w-0">
            <span className="block text-base font-semibold">Chat on WhatsApp</span>
            <span className="block text-sm text-muted-foreground">
              {trip ? "Your trip details are filled in for you" : "Message a person on our team"}
            </span>
          </span>
        </a>
        <Link to="/" className={outline}>
          <Mic className="size-6 shrink-0 text-primary" />
          <span className="min-w-0">
            <span className="block text-base font-semibold">Talk to Saarthi</span>
            <span className="block text-sm text-muted-foreground">
              Speak or type in your language
            </span>
          </span>
        </Link>
      </div>
      <div className="mt-6">
        {trip ? (
          <ConciergeCard key={trip.id} trip={trip.itinerary} onAsk={ask} />
        ) : (
          <section aria-label="Common questions">
            <h2 className="mb-3 font-display text-2xl font-semibold">Common questions</h2>
            <div className="grid gap-2">
              {starterQuestions(planner.language).map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={planner.pending}
                  onClick={() => {
                    planner.send(question);
                    navigate({ to: "/" }).catch(() => toast("Couldn't open Plan."));
                  }}
                  className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left text-base shadow-soft disabled:opacity-50"
                >
                  <MessageCircleQuestion className="size-5 shrink-0 text-primary" />
                  {question}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
