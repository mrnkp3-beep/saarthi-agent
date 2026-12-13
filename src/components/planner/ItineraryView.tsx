import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Check, Pencil, Plus, Users, Undo2, Circle } from "lucide-react";
import { useState } from "react";
import { placeOffers } from "@/lib/planner/bookings";
import { roomCount } from "@/lib/planner/itinerary";
import { usePlanner } from "./PlannerProvider";
import { BookingPanel } from "./BookingPanel";
import { BundleBar, InlineOffers } from "./InlineOffers";
import { TravelSuggestions } from "./TravelSuggestions";

export function ChangeSummary() {
  const { summary, undo, canUndo } = usePlanner();
  if (!summary) return null;
  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-3 rounded-2xl border border-primary/20 bg-accent px-4 py-3 text-sm"
    >
      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">{summary}</span>
      {canUndo && (
        <button
          type="button"
          onClick={undo}
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary"
        >
          <Undo2 className="size-3.5" />
          Undo
        </button>
      )}
    </div>
  );
}
export function ItineraryView({
  compact = false,
  tab = "itinerary",
  day,
}: {
  compact?: boolean;
  tab?: string;
  day?: number | undefined;
}) {
  const planner = usePlanner();
  const { itinerary, changed, change } = planner;
  const [editing, setEditing] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const card = "rounded-2xl border border-border bg-card p-5 shadow-soft";
  const placed = compact ? {} : placeOffers(itinerary.days, itinerary.bookings ?? []);
  if (!itinerary.days.length)
    return compact ? null : (
      <div className={`${card} mt-8 text-center`}>
        <h1 className="font-display text-3xl">A trip starts with a conversation.</h1>
        <p className="mt-3 text-muted-foreground">Tell Saarthi where you'd like to go.</p>
        <Link
          to="/"
          className="mt-5 inline-flex rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground"
        >
          Ask Saarthi
        </Link>
      </div>
    );
  return (
    <section aria-label="Your itinerary">
      <div className="mb-5">
        {compact && (
          <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
            Your plan · updated in place
          </p>
        )}
        {editing ? (
          <input
            aria-label="Trip name"
            defaultValue={itinerary.title}
            autoFocus
            onBlur={(event) => {
              if (event.target.value.trim())
                change(
                  [{ op: "set_details", changes: { title: event.target.value.trim() } }],
                  "Trip renamed.",
                );
              setEditing(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            className="w-full rounded-xl border border-border bg-card px-3 py-2 font-display text-3xl"
          />
        ) : (
          <h1 className={`font-display font-semibold ${compact ? "text-2xl" : "text-3xl"}`}>
            {itinerary.title}
            <button
              type="button"
              aria-label="Rename trip"
              onClick={() => setEditing(true)}
              className="ml-2 inline-flex size-8 items-center justify-center rounded-full align-middle text-muted-foreground hover:bg-secondary"
            >
              <Pencil className="size-4" />
            </button>
          </h1>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <button
            type="button"
            onClick={() => setDateOpen(!dateOpen)}
            className="inline-flex items-center gap-2 hover:text-primary"
          >
            <CalendarDays className="size-4" />
            {itinerary.startDate || "Set departure date"}
          </button>
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-4" />
            {itinerary.travellers} travellers
          </span>
          <span>{roomCount(itinerary.travellers)} rooms estimated</span>
        </div>
        {dateOpen && (
          <input
            type="date"
            aria-label="Departure date"
            value={itinerary.startDate}
            onChange={(event) =>
              change(
                [{ op: "set_details", changes: { startDate: event.target.value } }],
                "Departure date updated; trip dates recalculated.",
              )
            }
            className="mt-3 rounded-xl border border-border bg-card px-3 py-2"
          />
        )}
        <p className="mt-2 text-[11px] text-muted-foreground">
          Times and room counts are estimates. Confirm opening hours and room capacity before
          travelling.
        </p>
      </div>
      {!compact && (
        <>
          {tab === "itinerary" && (
            <nav
              aria-label="Itinerary days"
              className="no-scrollbar mb-5 flex gap-2 overflow-x-auto"
            >
              <Link
                to="/trip"
                className={`shrink-0 rounded-full border px-4 py-2 text-sm ${!day ? "border-foreground bg-foreground text-background" : "border-border bg-card"}`}
              >
                Overview
              </Link>
              {itinerary.days.map((entry) => (
                <Link
                  key={entry.id}
                  to="/trip"
                  search={{ day: entry.index }}
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm ${day === entry.index ? "border-foreground bg-foreground text-background" : "border-border bg-card"}`}
                >
                  Day {entry.index}
                </Link>
              ))}
              <button
                type="button"
                aria-label="Add day"
                onClick={() =>
                  change(
                    [
                      {
                        op: "add_day",
                        position: itinerary.days.length,
                        day: {
                          id: crypto.randomUUID(),
                          index: itinerary.days.length + 1,
                          theme: "A little room to explore",
                          items: [],
                        },
                      },
                    ],
                    "Added a day to your trip.",
                  )
                }
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card"
              >
                <Plus className="size-4" />
              </button>
            </nav>
          )}
        </>
      )}
      <ChangeSummary />
      {tab === "bookings" ? (
        <div className="space-y-5">
          <Link
            to="/trip"
            className="inline-flex min-h-12 items-center text-sm font-semibold text-primary"
          >
            Back to itinerary
          </Link>
          <BookingPanel />
        </div>
      ) : (
        <div className="space-y-3">
          {!compact && !day && <BundleBar />}
          {tab !== "ideas" &&
            itinerary.days
              .filter((entry) => !day || compact || entry.index === day)
              .map((entry) => (
                <article
                  key={entry.id}
                  data-testid={`day-${entry.index}`}
                  className={`${card} ${changed.includes(entry.id) ? "patch-card border-primary/40" : ""}`}
                >
                  <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
                    <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent">
                      {entry.index}
                    </span>
                    Day {entry.index}
                    {itinerary.startDate && (
                      <span className="ml-auto text-muted-foreground">
                        {dayDate(itinerary.startDate, entry.index)}
                      </span>
                    )}
                  </div>
                  <h2 className="text-base leading-snug font-bold">
                    Day {entry.index} · {entry.theme}
                  </h2>
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                    {entry.items.map((item, index) => (
                      <span key={item.id} className="inline-flex items-center gap-2">
                        {index > 0 && <ArrowRight className="size-3" />}
                        {item.title}
                      </span>
                    ))}
                    {!entry.items.length && "No stops yet. Tell Saarthi what you'd like to add."}
                  </p>
                  {!compact &&
                    entry.items.map((item) => (
                      <div
                        key={item.id}
                        className="mt-4 grid grid-cols-[52px_minmax(0,1fr)] gap-3 border-t border-border pt-3"
                      >
                        <span className="text-xs font-medium text-primary">
                          {item.time || "Flexible"}
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{item.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.place}
                            {item.durationMin > 0 ? ` · about ${item.durationMin} min` : ""}
                          </p>
                          {item.note && (
                            <p className="mt-1 text-sm text-muted-foreground">{item.note}</p>
                          )}
                        </div>
                        <div className="col-span-2 empty:hidden">
                          <InlineOffers offers={placed[item.id] ?? []} />
                        </div>
                      </div>
                    ))}
                  <div className="mt-4 border-t border-border pt-3 empty:hidden">
                    <InlineOffers offers={placed[entry.id] ?? []} />
                  </div>
                </article>
              ))}
          {itinerary.toBePlanned.length > 0 && (
            <div className={`${card} border-dashed`}>
              <h2 className="flex items-center gap-2 font-display text-xl">
                <Circle className="size-4 text-primary" />
                To be planned
                <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 font-sans text-xs">
                  {itinerary.toBePlanned.length}
                </span>
              </h2>
              {itinerary.toBePlanned.length ? (
                itinerary.toBePlanned.map((item) => (
                  <div key={item.id} className="mt-3 flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.place}</p>
                    </div>
                    {!compact && (
                      <select
                        aria-label={`Schedule ${item.title}`}
                        value=""
                        onChange={(event) =>
                          change(
                            [
                              {
                                op: "move_item",
                                itemId: item.id,
                                dayId: event.target.value,
                                position: 30,
                              },
                            ],
                            `${item.title} added to the itinerary.`,
                          )
                        }
                        className="max-w-28 rounded-lg border border-border bg-card p-1 text-xs"
                      >
                        <option value="">Add to day</option>
                        {itinerary.days.map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            Day {entry.index}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Save a spot with +. We'll find it a place in your days.
                </p>
              )}
            </div>
          )}
          {!compact && !day && planner.suggestions && (
            <details className={card}>
              <summary className="cursor-pointer text-base font-semibold">
                Travel suggestions
              </summary>
              <div className="mt-4 space-y-5">
                <TravelSuggestions result={planner.suggestions} />
              </div>
            </details>
          )}
          {!compact && (
            <Link
              to="/trip"
              search={{ tab: "bookings" }}
              className="flex min-h-12 items-center justify-center rounded-full border border-primary/30 bg-card px-5 py-3 text-sm font-semibold text-primary"
            >
              {(itinerary.bookings ?? []).some((offer) => offer.status === "demo_confirmed")
                ? "View passes and bookings"
                : "View booking options"}
            </Link>
          )}
          {!compact && (
            <div className="pt-5">
              <label htmlFor="notes" className="font-display text-2xl font-semibold">
                Notes
              </label>
              <textarea
                id="notes"
                defaultValue={itinerary.notes}
                key={itinerary.notes}
                onBlur={(event) => {
                  if (event.target.value !== itinerary.notes)
                    change(
                      [{ op: "set_details", changes: { notes: event.target.value } }],
                      "Trip notes saved.",
                    );
                }}
                rows={4}
                placeholder="Little reminders, big ideas…"
                className="mt-3 w-full rounded-2xl border border-border bg-card p-4 shadow-soft"
              />
            </div>
          )}
        </div>
      )}
      {compact && (
        <Link
          to="/trip"
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary"
        >
          Open full itinerary
          <ArrowRight className="size-4" />
        </Link>
      )}
    </section>
  );
}
function dayDate(start: string, index: number) {
  const date = new Date(`${start}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + index - 1);
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })
    : "";
}
