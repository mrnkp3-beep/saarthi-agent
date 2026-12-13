import { describe, expect, it } from "vitest";
import type { Offer } from "@/lib/planner/bookings";
import { keepGuestTrip, parseGuestTrips, worthKeeping } from "@/lib/planner/guest";
import { emptyItinerary, type Itinerary } from "@/lib/planner/itinerary";
import type { Thread } from "@/lib/planner/threads";

const offer = (status: Offer["status"]): Offer => ({
  id: "bus", category: "transport", title: "Bus", detail: "", kind: "bus", unitPrice: 850,
  unit: "traveller", status, reference: "", travellerName: "", preferences: "",
});
const planned: Itinerary = {
  ...emptyItinerary(),
  days: [{ id: "d1", index: 1, theme: "Arrive", items: [] }],
};
const paidOnly: Itinerary = { ...emptyItinerary(), bookings: [offer("demo_confirmed"), offer("selected")] };
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const trip = (n: number, itinerary: Itinerary): Thread => ({ id: uuid(n), itinerary, chat: [] });

describe("guest trips kept on the device", () => {
  it("keeps a partly booked trip even when it has no day plan", () => {
    expect(worthKeeping(paidOnly)).toBe(true);
    expect(keepGuestTrip([], trip(1, paidOnly))).toHaveLength(1);
  });
  it("does not keep a trip with no plan and nothing paid", () => {
    expect(keepGuestTrip([], trip(1, emptyItinerary()))).toEqual([]);
    expect(keepGuestTrip([], trip(1, { ...emptyItinerary(), bookings: [offer("selected")] }))).toEqual([]);
  });
  it("lists a trip once, newest first", () => {
    const list = keepGuestTrip(keepGuestTrip([trip(1, planned)], trip(2, planned)), trip(1, paidOnly));
    expect(list.map((entry) => entry.id)).toEqual([uuid(1), uuid(2)]);
    expect(list[0]?.itinerary.bookings).toHaveLength(2);
  });
  it("never drops a paid trip to make room for newer plans", () => {
    let list = keepGuestTrip([], trip(0, paidOnly));
    for (let n = 1; n <= 40; n += 1) list = keepGuestTrip(list, trip(n, planned));
    expect(list).toHaveLength(30);
    expect(list.some((entry) => entry.id === uuid(0))).toBe(true);
    expect(list[0]?.id).toBe(uuid(40));
  });
  it("reads back what it stored and ignores damaged entries", () => {
    const stored = JSON.stringify([trip(1, planned), { id: "x" }, "junk"]);
    expect(parseGuestTrips(stored).map((entry) => entry.id)).toEqual([uuid(1)]);
    expect(parseGuestTrips("not json")).toEqual([]);
    expect(parseGuestTrips(null)).toEqual([]);
  });
});
