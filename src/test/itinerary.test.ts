import { describe, expect, it } from "vitest";
import { applyPatch, emptyItinerary, roomCount, type Itinerary } from "@/lib/planner/itinerary";
const base: Itinerary = {
  ...emptyItinerary(),
  startDate: "2026-12-17",
  days: [
    {
      id: "forts",
      index: 1,
      theme: "Forts",
      items: [
        {
          id: "fort",
          title: "Fort Aguada",
          place: "Goa",
          time: "09:00",
          durationMin: 60,
          note: "",
          status: "planned",
        },
      ],
    },
    {
      id: "beaches",
      index: 2,
      theme: "Beach day",
      items: [
        {
          id: "beach",
          title: "Baga",
          place: "Goa",
          time: "09:00",
          durationMin: 90,
          note: "",
          status: "planned",
        },
      ],
    },
  ],
};
describe("Itinerary patches", () => {
  it("moves a beach day to Friday without rebuilding its stops", () => {
    const result = applyPatch(base, [{ op: "move_day", dayId: "beaches", position: 1 }]);
    expect(result.days[1]).toEqual(base.days[1]);
    expect(result.endDate).toBe("2026-12-18");
  });
  it("inserts one coffee stop and leaves every other day unchanged", () => {
    const result = applyPatch(base, [
      {
        op: "add_item",
        dayId: "forts",
        position: 1,
        item: {
          id: "coffee",
          title: "Coffee",
          place: "Candolim",
          time: "",
          durationMin: 30,
          note: "Near the hotel",
          status: "planned",
        },
      },
    ]);
    expect(result.days[0]?.items.map((item) => item.id)).toEqual(["fort", "coffee"]);
    expect(result.days[1]).toEqual(base.days[1]);
    expect(base.days[0]?.items).toHaveLength(1);
  });
  it("updates four travellers and rechecks two double occupancy rooms", () => {
    const result = applyPatch(base, [{ op: "set_travellers", travellers: 4 }]);
    expect(result.travellers).toBe(4);
    expect(roomCount(result.travellers)).toBe(2);
  });
  it("moves a stop between days, preserving its identity", () => {
    const result = applyPatch(base, [
      { op: "move_item", itemId: "fort", dayId: "beaches", position: 0 },
    ]);
    expect(result.days[0]?.items).toHaveLength(0);
    expect(result.days[1]?.items[0]).toEqual(base.days[0]?.items[0]);
  });
  it("saves a highlight into To be planned", () => {
    const result = applyPatch(base, [
      {
        op: "move_to_planned",
        item: {
          id: "coffee",
          title: "Coffee",
          place: "Goa",
          time: "",
          durationMin: 0,
          note: "",
          status: "idea",
        },
      },
    ]);
    expect(result.toBePlanned[0]?.title).toBe("Coffee");
  });
  it("keeps removed day stops as unscheduled ideas", () => {
    const result = applyPatch(base, [{ op: "remove_day", dayId: "beaches" }]);
    expect(result.toBePlanned[0]?.id).toBe("beach");
  });
  it("rejects an invalid patch atomically", () => {
    expect(() =>
      applyPatch(base, [
        { op: "set_travellers", travellers: 4 },
        { op: "move_item", itemId: "missing", dayId: "forts", position: 0 },
      ]),
    ).toThrow();
    expect(base.travellers).toBe(2);
  });
});
