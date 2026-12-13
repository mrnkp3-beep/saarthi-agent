import { describe, expect, it } from "vitest";
import type { Offer } from "@/lib/planner/bookings";
import { emptyItinerary, type Itinerary } from "@/lib/planner/itinerary";
import { companionTrips, whatsappLink } from "@/lib/planner/support";
import type { Thread } from "@/lib/planner/threads";

const offer = (status: Offer["status"], reference = ""): Offer => ({
  id: "bus", category: "transport", title: "Bus", detail: "", kind: "bus", unitPrice: 850,
  unit: "traveller", status, reference, travellerName: "", preferences: "",
});
const goa: Itinerary = {
  ...emptyItinerary(),
  title: "Goa with friends",
  days: [{ id: "d1", index: 1, theme: "Arrive", items: [] }],
};
const trip = (id: string, itinerary: Itinerary): Thread => ({ id, itinerary, chat: [] });
const message = (link: string) => new URL(link).searchParams.get("text");

describe("Companion", () => {
  it("helps with a trip kept on the phone when no trip is open", () => {
    const trips = companionTrips(trip("new", emptyItinerary()), [trip("a", goa)]);
    expect(trips.map((entry) => entry.id)).toEqual(["a"]);
  });
  it("puts the open trip first and lists each trip once", () => {
    const trips = companionTrips(trip("a", goa), [trip("b", goa), trip("a", goa)]);
    expect(trips.map((entry) => entry.id)).toEqual(["a", "b"]);
  });
  it("has no trip to help with when nothing is planned", () => {
    expect(companionTrips(trip("new", emptyItinerary()), [])).toEqual([]);
  });
  it("opens WhatsApp on the helpline number with the trip and its booking reference", () => {
    const link = whatsappLink({
      ...goa,
      bookings: [offer("demo_confirmed", "DEMO-1-bus"), offer("selected")],
    });
    expect(link.startsWith("https://wa.me/918122357909?")).toBe(true);
    expect(message(link)).toBe(
      "Hi Saarthi team, I need help with my trip: Goa with friends (partly booked, ref DEMO-1-bus).",
    );
  });
  it("opens WhatsApp with a planning question when there is no trip", () => {
    expect(message(whatsappLink())).toBe("Hi Saarthi team, I need help planning a trip.");
  });
});
