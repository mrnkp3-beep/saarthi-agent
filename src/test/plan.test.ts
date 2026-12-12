import { describe, expect, it } from "vitest";

import { PLACES, getPlace } from "@/data/places";
import {
  cleanNote,
  extractJson,
  isClosedOnTripDay,
  sanitizeReply,
  stripUnverified,
} from "@/lib/plan";

const stop = (placeId: string, note = "A lovely stop") => ({ placeId, note });

describe("only places from the places file are shown", () => {
  it("drops a place the file does not contain", () => {
    const reply = sanitizeReply({
      reply: "Goa is a fine idea.",
      placeIds: ["fort-aguada", "made-up-beach-shack"],
      plan: null,
    });
    expect(reply?.placeIds).toEqual(["fort-aguada"]);
  });

  it("drops unknown stops and stops from another region from a plan", () => {
    const reply = sanitizeReply({
      reply: "Here is your plan.",
      placeIds: [],
      plan: {
        title: "3-Day Goa Escape",
        why: "It flows north to south.",
        days: [
          { area: "North Goa", morning: [stop("fort-aguada")], afternoon: [stop("invented-cafe")] },
          { area: "Old Goa", morning: [stop("basilica-of-bom-jesus")], afternoon: [stop("abbey-falls")] },
          { area: "Nowhere", morning: [stop("ghost-fort")], afternoon: [] },
        ],
      },
    });
    const ids = reply?.plan?.days.flatMap((day) => [...day.morning, ...day.afternoon]).map((s) => s.placeId);
    expect(ids).toEqual(["fort-aguada", "basilica-of-bom-jesus"]);
    expect(reply?.plan?.title).toBe("2-Day Goa Escape");
    expect(reply?.plan?.region).toBe("goa");
  });

  it("gives no plan when fewer than two days survive", () => {
    const reply = sanitizeReply({
      reply: "Here is your plan.",
      placeIds: [],
      plan: { title: "Trip", why: "", days: [{ area: "A", morning: [stop("om-beach")], afternoon: [] }] },
    });
    expect(reply?.plan).toBeNull();
  });
});

describe("no price or time from the model is shown", () => {
  it("removes sentences that state a price or a clock time", () => {
    expect(
      stripUnverified("Coorg is calm in December. Entry is ₹50 per person. It opens at 9:30. You will love it."),
    ).toBe("Coorg is calm in December. You will love it.");
    expect(stripUnverified("Stay under 30k easily. Go for four days.")).toBe("Go for four days.");
  });

  it("blanks a stop note that contains any number", () => {
    expect(cleanNote("Opens at 9, entry 20 rupees")).toBe("");
    expect(cleanNote("Climb up for the sea view")).toBe("Climb up for the sea view");
  });
});

describe("reading the model's reply", () => {
  it("finds the JSON inside reasoning and code fences", () => {
    const value = extractJson('<think>hmm {x}</think>```json\n{"reply":"Hi","placeIds":[],"plan":null}\n```');
    expect(sanitizeReply(value)?.text).toBe("Hi");
  });
});

describe("closed days", () => {
  it("flags a place on the weekday it is closed", () => {
    const closedMonday = PLACES.find((place) => place.closedDays.includes("Monday"));
    expect(closedMonday).toBeDefined();
    const id = closedMonday?.id ?? "";
    // 14 December 2026 is a Monday.
    expect(isClosedOnTripDay(id, "2026-12-13", 1)).toBe(true);
    expect(isClosedOnTripDay(id, "2026-12-13", 0)).toBe(false);
  });
});

describe("the places file", () => {
  it("has complete records with unique ids", () => {
    expect(new Set(PLACES.map((place) => place.id)).size).toBe(PLACES.length);
    for (const place of PLACES) {
      expect(getPlace(place.id)).toBe(place);
      expect(place.image.startsWith("https://")).toBe(true);
    }
  });
});
