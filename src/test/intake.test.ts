import { describe, expect, it } from "vitest";
import { emptyItinerary } from "@/lib/planner/itinerary";
import { intakeStep, intakeQuestion, intakeSteps, questionStep, type IntakeStep } from "@/lib/planner/intake";
import { fromLocales } from "@/lib/planner/preference";
import { nearestCity } from "@/lib/planner/cities";

type Message = { role: "user" | "assistant"; content: string };
/** A conversation in which Saarthi has asked, and the traveller answered, every step up to `upTo`. */
function answered(upTo: IntakeStep, language = ""): Message[] {
  const replies: Record<IntakeStep, string> = {
    destination: "Goa", origin: "Vadodara", people: "My wife", reason: "Just a break",
    days: "Not sure", dates: "Sometime soon", budget: "Whatever works",
  };
  const messages: Message[] = [];
  for (const step of intakeSteps) {
    messages.push({ role: "assistant", content: intakeQuestion(step, language) }, { role: "user", content: replies[step] });
    if (step === upTo) break;
  }
  return messages;
}

describe("Agent-led trip intake", () => {
  it("asks the starting city once the destination is named", () => {
    expect(intakeStep(emptyItinerary(), [{ role: "assistant", content: intakeQuestion("destination", "") }], "Goa")).toBe("origin");
  });
  it("asks for the destination again when the reply is only a greeting", () => {
    expect(intakeStep(emptyItinerary(), [{ role: "assistant", content: intakeQuestion("destination", "") }], "Hello")).toBe("destination");
  });
  it("asks one thing at a time in the agreed order", () => {
    const order: IntakeStep[] = ["origin", "people", "reason", "days", "dates", "budget"];
    intakeSteps.slice(0, 6).forEach((step, index) => {
      const history = answered(step);
      const last = history.pop();
      expect(intakeStep(emptyItinerary(), history, last?.content ?? "")).toBe(order[index]);
    });
  });
  it("starts planning once every question is answered", () => {
    const history = answered("budget");
    const last = history.pop();
    expect(intakeStep(emptyItinerary(), history, last?.content ?? "")).toBeNull();
  });
  it("counts any reply to a question as its answer in another language", () => {
    const history = answered("reason", "ગુજરાતી");
    const last = history.pop();
    expect(intakeStep(emptyItinerary(), history, last?.content ?? "")).toBe("days");
  });
  it("skips what the first message already says", () => {
    expect(intakeStep(emptyItinerary(), [], "From Vadodara to Shirdi with my wife for darshan, 3 days in January under INR 30000")).toBeNull();
    expect(intakeStep(emptyItinerary(), [], "Goa in January under INR 30000")).toBe("origin");
  });
  it("does not mistake a budget-style trip for an actual budget", () => {
    const history = answered("dates");
    history[1] = { role: "user", content: "A budget trip to Goa" };
    const last = history.pop();
    expect(intakeStep(emptyItinerary(), history, last?.content ?? "")).toBe("budget");
  });
  it("never treats assistant-suggested details as user answers", () => {
    expect(intakeStep(emptyItinerary(), [
      { role: "assistant", content: "From Mumbai, 3 days in December would work for INR 30000 with friends for a party." },
    ], "Let's go to Goa")).toBe("origin");
  });
  it("lets a first question about where to go stay a conversation", () => {
    expect(intakeStep(emptyItinerary(), [{ role: "assistant", content: intakeQuestion("destination", "") }], "Where should I go in the hills?")).toBeNull();
  });
  it("does not interrupt changes to an existing plan", () => {
    const itinerary = { ...emptyItinerary(), days: [{ id: "d1", index: 1, theme: "Goa", items: [] }] };
    expect(intakeStep(itinerary, [], "We're four now")).toBeNull();
  });
  it("recognises each question in every language", () => {
    for (const language of ["English", "Hindi", "Gujarati", "Marathi", "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam", "Punjabi", "Odia"])
      for (const step of intakeSteps) expect(questionStep(intakeQuestion(step, language))).toBe(step);
  });
});

describe("Opening language", () => {
  it("uses the phone's language when it is a supported Indian language", () => {
    expect(fromLocales(["gu-IN", "en-IN"])).toBe("gu-IN");
    expect(fromLocales(["or"])).toBe("od-IN");
  });
  it("gives no preference for an English phone", () => {
    expect(fromLocales(["en-IN", "hi-IN"])).toBeNull();
    expect(fromLocales([])).toBeNull();
  });
});

describe("Use my current location", () => {
  it("picks the nearest big city", () => {
    expect(nearestCity(22.3, 73.2)).toBe("Vadodara");
    expect(nearestCity(19.77, 74.48)).toBe("Nashik");
  });
});
