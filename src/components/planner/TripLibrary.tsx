import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, LifeBuoy, Ticket } from "lucide-react";
import { Suspense } from "react";
import { toast } from "sonner";
import { selectedOffers, tripStatus } from "@/lib/planner/bookings";
import type { Itinerary } from "@/lib/planner/itinerary";
import { listTrips } from "@/lib/planner/trips.functions";
import { usePlanner } from "./PlannerProvider";

const inSection = (itinerary: Itinerary, booked: boolean) =>
  (tripStatus(itinerary.bookings ?? []) !== "planned") === booked;

/** Itineraries lists plans with nothing paid; My Trips lists trips with anything paid. */
export function TripLibrary({ booked }: { booked: boolean }) {
  const planner = usePlanner();
  const navigate = useNavigate();
  const showOpen = planner.itinerary.days.length > 0 && inSection(planner.itinerary, booked);
  const go = (help: boolean) => {
    const done = help
      ? navigate({ to: "/companion" })
      : navigate({ to: "/trip", search: booked ? { tab: "bookings" } : {} });
    done.catch(() => toast("Couldn't open that trip."));
  };
  return (
    <div className="space-y-3">
      {showOpen && (
        <TripCard
          itinerary={planner.itinerary}
          booked={booked}
          note={planner.user ? "" : "Not saved yet. Sign in from You to keep it."}
          onOpen={go}
        />
      )}
      {planner.user ? (
        <Suspense
          fallback={
            <p role="status" className="text-sm text-muted-foreground">
              Opening your trips…
            </p>
          }
        >
          <SavedTrips booked={booked} showOpen={showOpen} onOpen={go} />
        </Suspense>
      ) : (
        !showOpen && <Empty booked={booked} />
      )}
    </div>
  );
}

function SavedTrips({
  booked,
  showOpen,
  onOpen,
}: {
  booked: boolean;
  showOpen: boolean;
  onOpen: (help: boolean) => void;
}) {
  const planner = usePlanner();
  const list = useServerFn(listTrips);
  const { data } = useSuspenseQuery({
    queryKey: ["trips", planner.user?.id],
    queryFn: () => list(),
  });
  const trips = data.filter(
    (trip) => trip.id !== planner.tripId && inSection(trip.itinerary, booked),
  );
  if (!trips.length) return showOpen ? null : <Empty booked={booked} />;
  return trips.map((trip) => (
    <TripCard
      key={trip.id}
      itinerary={trip.itinerary}
      booked={booked}
      note=""
      onOpen={(help) => {
        planner.openTrip(trip);
        onOpen(help);
      }}
    />
  ));
}

function TripCard({
  itinerary,
  booked,
  note,
  onOpen,
}: {
  itinerary: Itinerary;
  booked: boolean;
  note: string;
  onOpen: (help: boolean) => void;
}) {
  const offers = itinerary.bookings ?? [];
  const passes = offers.filter((offer) => offer.status === "demo_confirmed");
  const left = selectedOffers(offers).length;
  return (
    <article
      data-testid="trip-card"
      className="rounded-2xl border border-border bg-card p-5 shadow-soft"
    >
      {booked && (
        <p className="mb-2 inline-flex rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
          {left ? `Partly booked · ${left} left to book` : "Fully booked"}
        </p>
      )}
      <h2 className="font-display text-2xl font-semibold">{itinerary.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {itinerary.days.length} days · {itinerary.travellers} travellers
        {itinerary.startDate ? ` · ${itinerary.startDate}` : ""}
      </p>
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
      {passes.length > 0 && (
        <ul className="mt-4 space-y-2">
          {passes.map((offer) => (
            <li
              key={offer.id}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl bg-secondary px-3 py-2"
            >
              <Ticket className="mt-0.5 size-4 shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{offer.title}</span>
                <span className="block truncate font-mono text-xs text-muted-foreground">
                  {offer.reference}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 grid gap-2">
        <button
          type="button"
          onClick={() => onOpen(false)}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          {!booked ? "Open itinerary" : left ? "Finish booking" : "Open trip"}
          <ArrowRight className="size-4" />
        </button>
        {booked && (
          <button
            type="button"
            onClick={() => onOpen(true)}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-primary/30 px-5 text-sm font-semibold text-primary"
          >
            <LifeBuoy className="size-4" />
            Get help for this trip
          </button>
        )}
      </div>
    </article>
  );
}

function Empty({ booked }: { booked: boolean }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-6 text-center">
      <p className="text-base leading-relaxed text-muted-foreground">
        {booked
          ? "Nothing booked yet. Once you pay for any part of an itinerary, the trip moves here with its passes."
          : "No itineraries yet. Plan a trip and it will appear here."}
      </p>
      <Link
        to={booked ? "/itineraries" : "/"}
        className="mt-4 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
      >
        {booked ? "See my itineraries" : "Plan a trip"}
      </Link>
    </div>
  );
}
