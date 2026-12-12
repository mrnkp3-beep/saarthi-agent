import { describe, expect, it } from "vitest";
import { emptyItinerary } from "@/lib/planner/itinerary";
import { intakeStep, intakeQuestion } from "@/lib/planner/intake";

describe("Initial trip intake", () => {
  it("asks only for timing when destination has no date or budget", () => {
    expect(intakeStep(emptyItinerary(), [], "I want to go to Goa")).toBe("dates");
  });
  it("does not mistake a budget-style trip for an actual budget", () => {
    expect(intakeStep(emptyItinerary(), [], "A budget trip to Goa in December")).toBe("budget");
  });
  it("asks for budget after the timing answer without forgetting Goa", () => {
    expect(intakeStep(emptyItinerary(), [
      { role: "user", content: "I want to go to Goa" },
      { role: "assistant", content: intakeQuestion("dates", "Goa") },
    ], "2026-12-20")).toBe("budget");
  });
  it("keeps provided budget while asking for timing", () => {
    expect(intakeStep(emptyItinerary(), [], "Goa under 30k")).toBe("dates");
  });
  it("allows planning when both details are already provided", () => {
    expect(intakeStep(emptyItinerary(), [], "Goa in January under INR 30000")).toBeNull();
  });
  it("accepts a bare amount as an answer to the budget question", () => {
    expect(intakeStep(emptyItinerary(), [
      { role: "user", content: "Goa in January" },
      { role: "assistant", content: intakeQuestion("budget", "Goa") },
    ], "30000")).toBeNull();
  });
  it("accepts explicitly flexible dates and budget", () => {
    expect(intakeStep(emptyItinerary(), [
      { role: "user", content: "Goa" },
      { role: "assistant", content: intakeQuestion("dates", "Goa") },
      { role: "user", content: "My dates are flexible" },
      { role: "assistant", content: intakeQuestion("budget", "Goa") },
    ], "My budget is flexible")).toBeNull();
  });
  it("never treats assistant-suggested details as user answers", () => {
    expect(intakeStep(emptyItinerary(), [
      { role: "assistant", content: "December would work for INR 30000." },
    ], "Let's go to Goa")).toBe("dates");
  });
  it("does not interrupt changes to an existing plan", () => {
    const itinerary = { ...emptyItinerary(), days: [{ id: "d1", index: 1, theme: "Goa", items: [] }] };
    expect(intakeStep(itinerary, [], "We're four now")).toBeNull();
  });
  it("understands Hindi timing and budget", () => {
    expect(intakeStep(emptyItinerary(), [], "दिसंबर में गोवा जाना है, 30000 रुपये का बजट है")).toBeNull();
  });
  it("understands Gujarati timing and budget", () => {
    expect(intakeStep(emptyItinerary(), [], "ડિસેમ્બરમાં ગોવા જવું છે, બજેટ 30000 રૂપિયા છે")).toBeNull();
  });
});