import { z } from "zod";
import { tripStatus } from "./bookings";
import { chatSchema, itinerarySchema, type Itinerary } from "./itinerary";
import type { Thread } from "./threads";

const key = "saarthi-guest-trips";
const limit = 30;
const tripSchema = z.object({
  id: z.string().uuid(),
  itinerary: itinerarySchema,
  chat: z.array(chatSchema).max(100),
});

/** A trip is worth keeping once it has a day plan or anything paid; an untouched one is dropped. */
export function worthKeeping(itinerary: Itinerary): boolean {
  return itinerary.days.length > 0 || tripStatus(itinerary.bookings ?? []) !== "planned";
}

/** A guest's trips on this device, newest first and once each. */
export function keepGuestTrip(list: Thread[], trip: Thread): Thread[] {
  if (!trip.id || !worthKeeping(trip.itinerary)) return list;
  const next = [
    { ...trip, chat: trip.chat.slice(-100) },
    ...list.filter((entry) => entry.id !== trip.id),
  ];
  if (next.length <= limit) return next;
  // When the device is full, paid trips stay and the oldest unpaid plans go first.
  const paid = next.filter((entry) => tripStatus(entry.itinerary.bookings ?? []) !== "planned");
  const kept = new Set([...paid, ...next].slice(0, limit));
  return next.filter((entry) => kept.has(entry));
}

/** Reads what was stored, leaving out anything that is no longer a valid trip. */
export function parseGuestTrips(raw: string | null): Thread[] {
  if (!raw) return [];
  let stored: unknown;
  try {
    stored = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((entry) => {
    const trip = tripSchema.safeParse(entry);
    return trip.success ? [trip.data] : [];
  });
}

export function readGuestTrips(): Thread[] {
  try {
    return parseGuestTrips(localStorage.getItem(key));
  } catch {
    return [];
  }
}

export function writeGuestTrips(trips: Thread[]) {
  try {
    if (trips.length) localStorage.setItem(key, JSON.stringify(trips));
    else localStorage.removeItem(key);
  } catch {
    // Storage can be blocked or full; the trip then lasts for this visit only.
  }
}
