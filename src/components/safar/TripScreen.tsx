import { Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { ArrowRight, CalendarDays, Check, LayoutList, Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { closedLabel, getPlace, hoursLabel, placesIn, priceLabel } from "@/data/places";
import { MAX_DAYS, isClosedOnTripDay, weekdayOfTripDay } from "@/lib/plan";
import { useSafar, type Trip, type TripDay } from "@/lib/safar-context";

export type TripTab = "itinerary" | "ideas" | "bookings";

const card = "rounded-2xl border border-border bg-card p-4 shadow-soft";
const TABS: { id: TripTab; label: string }[] = [
  { id: "itinerary", label: "Itinerary" },
  { id: "ideas", label: "Ideas" },
  { id: "bookings", label: "Bookings" },
];

function dayHeading(day: TripDay, index: number): string {
  return day.title ? `Day ${index + 1} · ${day.title}` : `Day ${index + 1}`;
}

function TripTitle({ trip }: { trip: Trip }) {
  const { renameTrip, current, setDeparture } = useSafar();
  const [editing, setEditing] = useState(false);
  const [pickingDate, setPickingDate] = useState(false);

  return (
    <div>
      {editing ? (
        <input
          autoFocus
          defaultValue={trip.title}
          aria-label="Trip name"
          onBlur={(event) => {
            renameTrip(event.target.value);
            setEditing(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          className="w-full rounded-xl border border-border bg-card px-3 py-2 font-display text-3xl font-bold focus-visible:outline-2 focus-visible:outline-ring"
        />
      ) : (
        <h1 className="font-display text-3xl leading-tight font-bold">
          {trip.title}{" "}
          <button
            type="button"
            aria-label="Rename trip"
            onClick={() => setEditing(true)}
            className="inline-flex size-9 items-center justify-center rounded-full align-middle text-muted-foreground hover:bg-secondary"
          >
            <Pencil className="size-4" />
          </button>
        </h1>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setPickingDate((open) => !open)}
          className="inline-flex h-10 items-center gap-2 rounded-full pr-3 text-sm font-medium hover:text-primary"
        >
          <CalendarDays className="size-4" />
          {current.departure
            ? `Leaving ${format(parseISO(current.departure), "EEE, d MMM yyyy")}`
            : "Set departure date"}
        </button>
        {pickingDate ? (
          <input
            type="date"
            autoFocus
            aria-label="Departure date"
            value={current.departure}
            onChange={(event) => setDeparture(event.target.value)}
            className="h-10 rounded-xl border border-border bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
          />
        ) : null}
      </div>
    </div>
  );
}

function Route({ placeIds }: { placeIds: string[] }) {
  if (placeIds.length === 0) {
    return <p className="mt-2 text-sm text-muted-foreground">No stops yet.</p>;
  }
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      {placeIds.map((id, index) => (
        <span key={id} className="inline-flex items-center gap-2">
          {index > 0 ? <ArrowRight aria-hidden="true" className="size-3.5" /> : null}
          {getPlace(id)?.name}
        </span>
      ))}
    </p>
  );
}

function Overview({ trip }: { trip: Trip }) {
  const { current, setNotes } = useSafar();
  const saved = current.saved.map((id) => getPlace(id)?.name).filter(Boolean);

  return (
    <div className="space-y-3">
      {trip.days.map((day, index) => (
        <Link
          key={`${index}-${day.title}`}
          to="/trip"
          search={{ day: index + 1 }}
          className={`${card} block transition-shadow hover:shadow-lift`}
        >
          <h2 className="text-lg leading-snug font-bold">{dayHeading(day, index)}</h2>
          <Route placeIds={day.placeIds} />
        </Link>
      ))}

      <div className={card}>
        <h2 className="text-lg font-bold">To be planned</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {saved.length > 0
            ? saved.join(", ")
            : "Nothing saved yet. Tap + on a place to keep it here."}
        </p>
      </div>

      <div className="pt-4">
        <label htmlFor="trip-notes" className="font-display text-2xl font-semibold">
          Notes
        </label>
        <textarea
          id="trip-notes"
          rows={3}
          value={current.notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Add notes"
          className="mt-3 w-full rounded-2xl border border-border bg-card px-4 py-3 shadow-soft placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
        />
      </div>
    </div>
  );
}

function DayDetail({ trip, dayIndex }: { trip: Trip; dayIndex: number }) {
  const { current, addToDay } = useSafar();
  const day = trip.days[dayIndex];
  if (!day) return null;
  const weekday = current.departure ? weekdayOfTripDay(current.departure, dayIndex) : null;
  const waiting = current.saved.filter((id) => getPlace(id)?.region === trip.region);

  return (
    <div className="space-y-3">
      <div className={card}>
        <h2 className="text-lg leading-snug font-bold">{dayHeading(day, dayIndex)}</h2>
        {weekday ? <p className="text-sm text-muted-foreground">{weekday}</p> : null}
        {day.placeIds.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No stops yet. Save a place from Ideas, then add it here.
          </p>
        ) : (
          <ol className="mt-3 divide-y divide-border">
            {day.placeIds.map((id) => {
              const place = getPlace(id);
              if (!place) return null;
              const closedThatDay = isClosedOnTripDay(id, current.departure, dayIndex);
              const closed = closedLabel(place);
              return (
                <li key={id} className="py-3">
                  <p className="font-semibold">{place.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {place.town} · {hoursLabel(place)} · {priceLabel(place)}
                    {closed ? ` · ${closed}` : ""}
                  </p>
                  {closedThatDay ? (
                    <p className="mt-1 text-sm font-medium text-destructive">
                      Closed on this day of your trip ({weekday}).
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {waiting.length > 0 ? (
        <div className={card}>
          <h2 className="text-lg font-bold">Add from To be planned</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {waiting.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => addToDay(dayIndex, id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-medium hover:bg-secondary"
              >
                <Plus className="size-4" /> {getPlace(id)?.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Ideas({ trip }: { trip: Trip }) {
  const { current, toggleSaved } = useSafar();
  const planned = new Set(trip.days.flatMap((day) => day.placeIds));
  const ideas = placesIn(trip.region).filter((place) => !planned.has(place.id));

  if (ideas.length === 0) {
    return (
      <p className="text-muted-foreground">Every place I know here is already in your plan.</p>
    );
  }
  return (
    <ul className="space-y-3">
      {ideas.map((place) => {
        const saved = current.saved.includes(place.id);
        return (
          <li
            key={place.id}
            className={`${card} grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3`}
          >
            <img
              src={place.image}
              alt=""
              loading="lazy"
              className="size-16 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <p className="truncate font-semibold">{place.name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {place.category} · {place.town}
              </p>
              <p className="truncate text-sm text-muted-foreground">
                {hoursLabel(place)} · {priceLabel(place)}
              </p>
            </div>
            <button
              type="button"
              aria-pressed={saved}
              aria-label={
                saved ? `Remove ${place.name} from the trip` : `Save ${place.name} to the trip`
              }
              onClick={() => toggleSaved(place.id)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border text-primary hover:bg-secondary"
            >
              {saved ? <Check className="size-5" /> : <Plus className="size-5" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function dayChip(active: boolean): string {
  return `inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
    active
      ? "border-foreground bg-foreground text-background"
      : "border-border bg-card hover:bg-secondary"
  }`;
}

export function TripScreen({ tab, day }: { tab: TripTab; day: number | null }) {
  const { current, addDay } = useSafar();
  const trip = current.trip;

  if (!trip) {
    return (
      <div className="pt-10 text-center">
        <h1 className="font-display text-3xl font-bold">No trip yet</h1>
        <p className="mt-3 text-muted-foreground">
          Ask Saarthi to plan a trip and your itinerary will appear here.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          Start a conversation
        </Link>
      </div>
    );
  }

  const dayIndex = day !== null && day >= 1 && day <= trip.days.length ? day - 1 : null;
  return (
    <div className="pt-2">
      <TripTitle trip={trip} />

      <nav aria-label="Trip sections" className="mt-5 grid grid-cols-3 border-b border-border">
        {TABS.map((item) => (
          <Link
            key={item.id}
            to="/trip"
            search={item.id === "itinerary" ? {} : { tab: item.id }}
            aria-current={tab === item.id ? "page" : undefined}
            className={`-mb-px border-b-2 py-3 text-center text-sm transition-colors ${
              tab === item.id
                ? "border-foreground font-bold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-5">
        {tab === "itinerary" ? (
          <>
            <div className="no-scrollbar -mx-5 mb-5 flex gap-2 overflow-x-auto px-5">
              <Link to="/trip" search={{}} className={dayChip(dayIndex === null)}>
                <LayoutList className="size-4" /> Overview
              </Link>
              {trip.days.map((item, index) => (
                <Link
                  key={`${index}-${item.title}`}
                  to="/trip"
                  search={{ day: index + 1 }}
                  className={dayChip(dayIndex === index)}
                >
                  Day {index + 1}
                </Link>
              ))}
              <button
                type="button"
                aria-label="Add a day"
                disabled={trip.days.length >= MAX_DAYS}
                onClick={addDay}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-40"
              >
                <Plus className="size-5" />
              </button>
            </div>
            {dayIndex === null ? (
              <Overview trip={trip} />
            ) : (
              <DayDetail trip={trip} dayIndex={dayIndex} />
            )}
          </>
        ) : null}
        {tab === "ideas" ? <Ideas trip={trip} /> : null}
        {tab === "bookings" ? (
          <div className={card}>
            <h2 className="text-lg font-bold">Nothing booked</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Saarthi plans the trip but doesn't make bookings, so there is nothing to show here.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
