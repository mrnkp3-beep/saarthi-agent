import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, ChevronRight, LifeBuoy, Plus, Ticket } from "lucide-react";
import { Suspense } from "react";
import { toast } from "sonner";
import { bundleTotal, selectedOffers, tripStatus } from "@/lib/planner/bookings";
import { worthKeeping } from "@/lib/planner/guest";
import type { Itinerary } from "@/lib/planner/itinerary";
import { listTrips } from "@/lib/planner/trips.functions";
import { rupees } from "./BookingPanel";
import { usePlanner } from "./PlannerProvider";

type Entry = { key: string; itinerary: Itinerary; note: string; activate: () => void };
type Target = "trip" | "passes" | "pay" | "help";

const guestNote = "Kept on this phone. Sign in from You to open it on any device.";
const isBooked = (itinerary: Itinerary) => tripStatus(itinerary.bookings ?? []) !== "planned";
const facts = (itinerary: Itinerary) =>
  `${itinerary.days.length} days · ${itinerary.travellers} travellers${itinerary.startDate ? ` · ${itinerary.startDate}` : ""}`;

/** Itineraries lists plans with nothing paid, plus a short look at booked trips; My Trips lists trips with anything paid. */
export function TripLibrary({ booked }: { booked: boolean }) {
  const planner = usePlanner();
  const current: Entry[] = worthKeeping(planner.itinerary)
    ? [
        {
          key: "open",
          itinerary: planner.itinerary,
          note: planner.user ? "" : guestNote,
          activate: () => {},
        },
      ]
    : [];
  if (!planner.user) {
    // A guest's other trips come from this device, so a paid trip stays listed after a new chat or a reload.
    const kept = planner.guestTrips
      .filter((trip) => trip.id !== planner.tripId)
      .map((trip) => ({
        key: trip.id,
        itinerary: trip.itinerary,
        note: guestNote,
        activate: () => planner.openTrip(trip),
      }));
    return <Sections booked={booked} entries={[...current, ...kept]} />;
  }
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm text-muted-foreground">
          Opening your trips…
        </p>
      }
    >
      <SavedTrips booked={booked} current={current} />
    </Suspense>
  );
}

function SavedTrips({ booked, current }: { booked: boolean; current: Entry[] }) {
  const planner = usePlanner();
  const list = useServerFn(listTrips);
  const { data } = useSuspenseQuery({
    queryKey: ["trips", planner.user?.id],
    queryFn: () => list(),
  });
  const saved = data
    .filter((trip) => trip.id !== planner.tripId)
    .map((trip) => ({
      key: trip.id,
      itinerary: trip.itinerary,
      note: "",
      activate: () => planner.openTrip(trip),
    }));
  return <Sections booked={booked} entries={[...current, ...saved]} />;
}

function Sections({ booked, entries }: { booked: boolean; entries: Entry[] }) {
  const planner = usePlanner();
  const navigate = useNavigate();
  const go = (entry: Entry, target: Target) => {
    entry.activate();
    if (target === "pay")
      planner.setCheckoutIds(
        selectedOffers(entry.itinerary.bookings ?? []).map((offer) => offer.id),
      );
    const done =
      target === "help"
        ? navigate({ to: "/companion" })
        : navigate({ to: "/trip", search: target === "passes" ? { tab: "bookings" } : {} });
    done.catch(() => toast("Couldn't open that trip."));
  };
  const mine = entries.filter((entry) => isBooked(entry.itinerary) === booked);
  const moved = booked ? [] : entries.filter((entry) => isBooked(entry.itinerary)).slice(0, 2);
  return (
    <div className="space-y-8">
      <section aria-label={booked ? "Booked trips" : "Ready to book"} className="space-y-3">
        {!booked && mine.length > 0 && (
          <h2 className="font-display text-2xl font-semibold">Ready to book</h2>
        )}
        {mine.map((entry) => (
          <TripCard
            key={entry.key}
            itinerary={entry.itinerary}
            booked={booked}
            note={entry.note}
            onOpen={(target) => go(entry, target)}
          />
        ))}
        {!mine.length && <Empty booked={booked} />}
        {!booked && mine.length > 0 && (
          <button
            type="button"
            onClick={() => {
              planner.newTrip();
              navigate({ to: "/" }).catch(() => toast("Couldn't open Plan."));
            }}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-dashed border-primary/40 px-5 text-sm font-semibold text-primary"
          >
            <Plus className="size-4" />
            Plan another trip
          </button>
        )}
      </section>
      {moved.length > 0 && (
        <section aria-label="Booked, in My Trips">
          <h2 className="font-display text-2xl font-semibold">Booked</h2>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">
            Paid trips move to My Trips with their passes.
          </p>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card shadow-soft">
            {moved.map((entry) => {
              const left = selectedOffers(entry.itinerary.bookings ?? []).length;
              return (
                <li key={entry.key}>
                  <button
                    type="button"
                    data-testid="booked-row"
                    onClick={() => go(entry, "passes")}
                    className="grid min-h-16 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left"
                  >
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                      <Ticket className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-base font-semibold">
                        {entry.itinerary.title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {left ? `Partly booked · ${left} left to book` : "Fully booked"}
                        {entry.itinerary.startDate ? ` · ${entry.itinerary.startDate}` : ""}
                      </span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                  </button>
                </li>
              );
            })}
          </ul>
          <Link
            to="/my-trips"
            className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-primary/30 px-5 text-sm font-semibold text-primary"
          >
            See all in My Trips
            <ArrowRight className="size-4" />
          </Link>
        </section>
      )}
    </div>
  );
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
  onOpen: (target: Target) => void;
}) {
  const offers = itinerary.bookings ?? [];
  const passes = offers.filter((offer) => offer.status === "demo_confirmed");
  const left = selectedOffers(offers).length;
  const total = bundleTotal(offers, itinerary.travellers, Math.max(1, itinerary.days.length - 1));
  const outline =
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-primary/30 px-5 text-sm font-semibold text-primary";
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
      <h3 className="font-display text-2xl font-semibold">{itinerary.title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{facts(itinerary)}</p>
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
          onClick={() => onOpen(booked ? "passes" : "trip")}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          {!booked ? "Open itinerary" : left ? "Finish booking" : "Open trip"}
          <ArrowRight className="size-4" />
        </button>
        {!booked && left > 0 && (
          <button type="button" onClick={() => onOpen("pay")} className={outline}>
            Pay for whole trip · {rupees(total)}
          </button>
        )}
        {booked && (
          <button type="button" onClick={() => onOpen("help")} className={outline}>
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
