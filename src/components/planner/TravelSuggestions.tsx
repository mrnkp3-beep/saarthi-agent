import { BedDouble, Lightbulb, MapPin, Plus, TrainFront } from "lucide-react";
import { PLACES } from "@/data/places";
import type { TurnResult } from "@/lib/planner/itinerary";
import { InlineOffers } from "./InlineOffers";
import { usePlanner } from "./PlannerProvider";

export function TravelSuggestions({ result }: { result: TurnResult }) {
  const planner = usePlanner();
  const card = "rounded-2xl border border-border bg-card p-4 shadow-soft";
  const bookable = (category: "transport" | "stay") =>
    (planner.itinerary.bookings ?? []).filter(
      (offer) => offer.category === category && offer.status !== "skipped",
    );
  return (
    <>
      {result.highlights.length > 0 && (
        <div>
          <h2 className="mb-3 font-display text-2xl font-semibold">Local highlights</h2>
          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
            {result.highlights.map((spot) => {
              const photo = PLACES.find(
                (place) =>
                  place.name.toLowerCase().includes(spot.title.toLowerCase()) ||
                  spot.title.toLowerCase().includes(place.name.toLowerCase()),
              )?.image;
              const isSaved = planner.itinerary.toBePlanned.some(
                (item) => item.title === spot.title,
              );
              return (
                <article
                  key={spot.title}
                  className={`relative w-[80%] shrink-0 snap-start overflow-hidden rounded-2xl ${photo ? "aspect-[4/3] bg-scrim text-on-image" : "border border-border bg-card p-5"}`}
                >
                  {photo && (
                    <>
                      <img
                        src={photo}
                        alt={spot.title}
                        width={800}
                        height={600}
                        loading="lazy"
                        className="absolute inset-0 size-full object-cover"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-scrim via-scrim/20 to-transparent" />
                    </>
                  )}
                  <div className={photo ? "absolute inset-x-0 bottom-0 p-5" : ""}>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                      <div>
                        <h3 className="font-display text-2xl font-semibold">{spot.title}</h3>
                        <p className="mt-1 flex items-center gap-1 text-xs opacity-80">
                          <MapPin className="size-3.5" />
                          {spot.place}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Save ${spot.title}`}
                        disabled={isSaved}
                        onClick={() =>
                          planner.change(
                            [
                              {
                                op: "move_to_planned",
                                item: {
                                  id: crypto.randomUUID(),
                                  title: spot.title,
                                  place: spot.place,
                                  note: spot.note,
                                  time: "",
                                  durationMin: 0,
                                  status: "idea",
                                },
                              },
                            ],
                            `${spot.title} saved to To be planned.`,
                          )
                        }
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-foreground disabled:opacity-50"
                      >
                        <Plus className="size-5" />
                      </button>
                    </div>
                    {!photo && <p className="mt-3 text-sm text-muted-foreground">{spot.note}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
      {!!result.transport.length && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-semibold">
            <TrainFront className="size-5 text-primary" />
            Transport Suggestions
          </h2>
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            <div className="hidden grid-cols-3 gap-4 border-b border-border bg-secondary px-4 py-3 text-xs font-semibold sm:grid">
              <span>Route</span>
              <span>City transfers</span>
              <span>Recommendation</span>
            </div>
            {result.transport.map((row) => (
              <div
                key={row.route}
                className="grid gap-3 border-b border-border p-4 text-sm last:border-0 sm:grid-cols-3"
              >
                <p className="font-semibold">{row.route}</p>
                <p className="text-muted-foreground">
                  <span className="mb-1 block text-[10px] font-semibold tracking-wider uppercase sm:hidden">
                    City transfers
                  </span>
                  {row.transfers}
                </p>
                <p className="text-muted-foreground">
                  <span className="mb-1 block text-[10px] font-semibold tracking-wider uppercase sm:hidden">
                    Recommendation
                  </span>
                  {row.recommendation}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-3 empty:hidden">
            <InlineOffers offers={bookable("transport")} />
          </div>
        </section>
      )}
      {!!result.stays.length && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-semibold">
            <BedDouble className="size-5 text-primary" />
            Stay Suggestions
          </h2>
          <div className={card}>
            {result.stays.map((stay) => (
              <div key={stay.area} className="border-b border-border py-3 first:pt-0 last:border-0">
                <p className="text-sm font-semibold">{stay.area}</p>
                <p className="mt-1 text-sm text-muted-foreground">{stay.reason}</p>
              </div>
            ))}
            <div className="mt-3 empty:hidden">
              <InlineOffers offers={bookable("stay")} />
            </div>
            <button
              type="button"
              onClick={() =>
                planner.send(
                  "Find accommodation area options for the entire itinerary. Give search suggestions only, no bookings or invented availability.",
                )
              }
              className="mt-3 w-full rounded-full border border-primary/30 px-4 py-3 text-sm font-semibold text-primary hover:bg-accent"
            >
              Find accommodation for the entire itinerary
            </button>
          </div>
        </section>
      )}
      {!!result.tips.length && (
        <section>
          <h2 className="mb-3 font-display text-2xl font-semibold">Travel Tips</h2>
          <ul className={`${card} space-y-3`}>
            {result.tips.map((tip) => (
              <li key={tip} className="flex items-start gap-2 text-sm text-muted-foreground">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
                {tip}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-[11px] text-muted-foreground">
        {result.searchStatus === "verified"
          ? "Grounded in current search results. Still confirm details before travelling."
          : "Live search isn't connected. Suggestions and times are unverified estimates."}
        {result.sources.map((source) => (
          <a
            key={source.url}
            href={source.url}
            target="_blank"
            rel="noreferrer"
            className="ml-2 underline"
          >
            {source.title}
          </a>
        ))}
      </p>
    </>
  );
}
