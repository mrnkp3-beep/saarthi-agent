import { describe, expect, it } from "vitest";
import { bundleTotal, confirmDemo, offerTotal, placeOffers, preselect, type Offer } from "@/lib/planner/bookings";
import { applyPatch, emptyItinerary } from "@/lib/planner/itinerary";
import { intakeQuestion, intakeStep, intakeSteps, questionStep } from "@/lib/planner/intake";
import { detectLanguage, languages } from "@/lib/planner/languages";

const offer = (id: string, category: Offer["category"], unitPrice: number, unit: Offer["unit"]): Offer => ({
  id, category, title: id, detail: "", kind: "bus", unitPrice, unit,
  status: "selected", reference: "", travellerName: "", preferences: "",
});
// The owner's example: bus 1,700 + hotel 3,800 + darshan 400 = 5,900 for two travellers.
const bus = offer("bus", "transport", 850, "traveller");
const hotel = offer("hotel", "stay", 1900, "room_night");
const darshan = offer("darshan", "activity", 200, "traveller");
const all = [bus, hotel, darshan];

describe("Demo bookings", () => {
  it("shows a paid activity beside its stop, and transport and stay on the first day", () => {
    const days = [
      { id: "d1", items: [{ id: "i1", title: "Arrive in Shirdi" }] },
      { id: "d2", items: [{ id: "i2", title: "Sai Baba Samadhi Mandir darshan" }] },
    ];
    const pass = { ...darshan, title: "Sai Baba darshan pass" };
    const placed = placeOffers(days, [bus, hotel, pass, { ...bus, id: "train", status: "skipped" }]);
    expect(placed["i2"]?.map((entry) => entry.id)).toEqual(["darshan"]);
    expect(placed["d1"]?.map((entry) => entry.id)).toEqual(["bus", "hotel"]);
  });
  it("prices one item for the travellers and rooms on the trip", () => {
    expect(offerTotal(bus, 2, 2)).toBe(1700);
    expect(offerTotal(hotel, 2, 2)).toBe(3800);
    expect(offerTotal(hotel, 4, 2)).toBe(7600);
  });
  it("pays once for everything still selected", () => {
    expect(bundleTotal(all, 2, 2)).toBe(5900);
  });
  it("leaves a self-arranged stay out of the whole-trip total", () => {
    expect(bundleTotal([bus, { ...hotel, status: "skipped" }, darshan], 2, 2)).toBe(2100);
  });
  it("books the bus alone and leaves the stay and activity open", () => {
    const result = confirmDemo(all, ["bus"], "ABC123", "Nehal", "");
    expect(result.map((entry) => entry.status)).toEqual(["demo_confirmed", "selected", "selected"]);
    expect(result[0]?.reference).toBe("DEMO-ABC123-bus");
    expect(bundleTotal(result, 2, 2)).toBe(4200);
  });
  it("never confirms a skipped or already confirmed item, or one without a traveller name", () => {
    expect(() => confirmDemo([{ ...bus, status: "skipped" }], ["bus"], "A", "Nehal", "")).toThrow();
    expect(() => confirmDemo(confirmDemo(all, ["bus"], "A", "Nehal", ""), ["bus"], "B", "Nehal", "")).toThrow();
    expect(() => confirmDemo(all, ["bus"], "A", "  ", "")).toThrow();
  });
  it("does not charge the whole trip for both the bus and the train, or two stays", () => {
    const train: Offer = { ...offer("train", "transport", 600, "traveller"), kind: "train" };
    const homestay: Offer = { ...offer("homestay", "stay", 800, "room_night"), kind: "homestay" };
    const options = preselect([bus, train, { ...hotel, kind: "hotel" }, homestay, { ...darshan, kind: "darshan" }]);
    expect(options.map((entry) => entry.status)).toEqual(["selected", "skipped", "selected", "skipped", "selected"]);
    expect(bundleTotal(options, 2, 2)).toBe(5900);
  });
  it("changes bookings without touching the days of the plan", () => {
    const trip = { ...emptyItinerary(), days: [{ id: "d1", index: 1, theme: "Shirdi", items: [] }] };
    const result = applyPatch(trip, [{ op: "set_bookings", bookings: all }]);
    expect(result.days).toEqual(trip.days);
    expect(result.bookings).toHaveLength(3);
  });
});

describe("Languages", () => {
  it("matches the script the traveller wrote in", () => {
    expect(detectLanguage("मुझे गोवा जाना है")).toBe("hi-IN");
    expect(detectLanguage("મારે ગોવા જવું છે")).toBe("gu-IN");
    expect(detectLanguage("நான் கோவா போக வேண்டும்")).toBe("ta-IN");
    expect(detectLanguage("ನಾನು ಗೋವಾಗೆ ಹೋಗಬೇಕು")).toBe("kn-IN");
    expect(detectLanguage("I want to go to Goa")).toBe("en-IN");
  });
  it("keeps the chosen language for romanised speech and honours a request to switch", () => {
    expect(detectLanguage("mujhe Goa jana hai", "hi-IN")).toBe("hi-IN");
    expect(detectLanguage("मला गोव्याला जायचे आहे", "mr-IN")).toBe("mr-IN");
    expect(detectLanguage("Please talk to me in Hindi")).toBe("hi-IN");
  });
  it("asks the intake questions in every supported language and accepts the answer", () => {
    for (const { code } of languages) {
      const history = intakeSteps.flatMap((step) => {
        const question = intakeQuestion(step, "", code);
        expect(questionStep(question)).toBe(step);
        return [
          { role: "assistant" as const, content: question },
          { role: "user" as const, content: "ok" },
        ];
      });
      history.pop();
      expect(intakeStep(emptyItinerary(), history.slice(0, -2), "ok")).toBe("budget");
      expect(intakeStep(emptyItinerary(), history, "ok")).toBeNull();
    }
  });
});

describe("which section a trip belongs to", () => {
  it("moves to My Trips once any part is paid, and is fully booked when nothing chosen is left", async () => {
    const { tripStatus, offerSchema } = await import("@/lib/planner/bookings");
    const make = (id: string, status: string) =>
      offerSchema.parse({ id, category: "transport", title: id, detail: "", kind: "bus", unitPrice: 100, unit: "trip", status });
    expect(tripStatus([make("bus", "selected"), make("hotel", "skipped")])).toBe("planned");
    expect(tripStatus([make("bus", "demo_confirmed"), make("hotel", "selected")])).toBe("partly");
    expect(tripStatus([make("bus", "demo_confirmed"), make("hotel", "skipped")])).toBe("booked");
  });
});
