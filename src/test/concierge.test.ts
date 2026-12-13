import { describe, expect, it } from "vitest";
import { offerSchema } from "@/lib/planner/bookings";
import { conciergeCard, conciergeCopy, currentStage } from "@/lib/planner/concierge";
import { emptyItinerary, type Itinerary } from "@/lib/planner/itinerary";
import { languages } from "@/lib/planner/languages";

const item = (id: string, title: string) => ({ id, time: "", title, place: "Shirdi", durationMin: 60, note: "", status: "planned" as const });
const trip: Itinerary = {
  ...emptyItinerary(),
  title: "Shirdi from Vadodara",
  startDate: "2027-01-10",
  endDate: "2027-01-12",
  days: [
    { id: "d1", index: 1, theme: "Arrival", items: [item("a", "Check in")] },
    { id: "d2", index: 2, theme: "Darshan", items: [item("b", "Samadhi Mandir"), item("c", "Dwarkamai")] },
    { id: "d3", index: 3, theme: "Return", items: [] },
  ],
  bookings: [
    offerSchema.parse({ id: "train", category: "transport", title: "Train to Shirdi", detail: "", kind: "train", unitPrice: 600, unit: "traveller", status: "skipped" }),
    offerSchema.parse({ id: "bus", category: "transport", title: "Vadodara to Shirdi sleeper bus", detail: "", kind: "bus", unitPrice: 850, unit: "traveller" }),
    offerSchema.parse({ id: "hotel", category: "stay", title: "Hotel Sai Palace", detail: "", kind: "hotel", unitPrice: 1900, unit: "room_night" }),
  ],
};

describe("concierge", () => {
  it("picks the stage from the trip dates", () => {
    expect(currentStage(trip, "2027-01-09")).toBe("before");
    expect(currentStage(trip, "2027-01-10")).toBe("during");
    expect(currentStage(trip, "2027-01-12")).toBe("during");
    expect(currentStage(trip, "2027-01-13")).toBe("after");
    expect(currentStage({ ...trip, startDate: "", endDate: "" }, "2027-01-11")).toBe("before");
  });
  it("talks about the ride the traveller kept before leaving", () => {
    const card = conciergeCard(trip, "before", "2027-01-09");
    expect(card.title).toBe("Vadodara to Shirdi sleeper bus");
    expect(card.message).toContain("one hour");
    expect(card.help[0]?.prompt).toContain("Vadodara to Shirdi sleeper bus");
  });
  it("talks about the stay and today's stops during the trip", () => {
    const card = conciergeCard(trip, "during", "2027-01-11");
    expect(card.title).toBe("Hotel Sai Palace");
    expect(card.message).toContain("1 pm");
    expect(card.plan).toBe("Darshan: Samadhi Mandir → Dwarkamai");
  });
  it("falls back to the trip name when nothing is booked", () => {
    expect(conciergeCard({ ...trip, bookings: [] }, "before", "").title).toBe("Shirdi from Vadodara");
  });
  it("has every line in all 11 languages", () => {
    for (const { code } of languages) {
      const copy = conciergeCopy(code);
      const lines = [copy.heading, copy.disclaimer, ...Object.values(copy.stage), ...Object.values(copy.message), ...Object.values(copy.help).flat()];
      expect(lines).toHaveLength(14);
      expect(lines.every((line) => line.length > 0)).toBe(true);
    }
  });
});
