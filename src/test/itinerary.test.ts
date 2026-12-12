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
    const fridayTrip = { ...base, startDate: "2026-12-18" };
    const result = applyPatch(fridayTrip, [{ op: "move_day", dayId: "beaches", position: 0 }]);
    expect(result.days[0]?.id).toBe("beaches");
    expect(result.days[0]?.items).toEqual(base.days[1]?.items);
    expect(result.days[1]?.id).toBe("forts");
    expect(result.endDate).toBe("2026-12-19");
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
  it("edits one stop and preserves the other day", () => {
    const result = applyPatch(base, [
      { op: "edit_item", itemId: "fort", changes: { time: "10:00", note: "A later start" } },
    ]);
    expect(result.days[0]?.items[0]?.time).toBe("10:00");
    expect(result.days[1]).toEqual(base.days[1]);
  });
  it("removes only the named stop", () => {
    const result = applyPatch(base, [{ op: "remove_item", itemId: "fort" }]);
    expect(result.days[0]?.items).toHaveLength(0);
    expect(result.days[1]).toEqual(base.days[1]);
  });
  it("adds a day in position and recalculates indexes and end date", () => {
    const result = applyPatch(base, [
      {
        op: "add_day",
        position: 1,
        day: { id: "coffee-day", index: 3, theme: "Slow day", items: [] },
      },
    ]);
    expect(result.days.map((day) => day.id)).toEqual(["forts", "coffee-day", "beaches"]);
    expect(result.days.map((day) => day.index)).toEqual([1, 2, 3]);
    expect(result.endDate).toBe("2026-12-19");
  });
  it("can undo by restoring the untouched original snapshot", () => {
    const before = structuredClone(base);
    const next = applyPatch(base, [{ op: "set_travellers", travellers: 4 }]);
    expect(next.travellers).toBe(4);
    expect(before).toEqual(base);
    expect(before.travellers).toBe(2);
  });
});
