import type { Itinerary } from "./itinerary";

type Message = { role: "user" | "assistant"; content: string };
export type IntakeStep = "dates" | "budget";

const timing = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|tomorrow|today|this weekend|next (?:week|month|weekend)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|new year|christmas|diwali)\b|जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|अगले|कल|જાન્યુઆરી|ફેબ્રુઆરી|માર્ચ|એપ્રિલ|મે મહિન|જૂન|જુલાઈ|ઓગસ્ટ|સપ્ટેમ્બર|ઓક્ટોબર|નવેમ્બર|ડિસેમ્બર|આવતા|કાલે/i;
const spending = /(?:₹|\brs\.?|\binr\b|rupees|रुपये|रुपए|રૂપિયા)\s*[\d,]+|[\d,]+\s*(?:k\b|thousand\b|lakh\b|rupees\b|रुपये|रुपए|હજાર|રૂપિયા)|(?:budget|बजट|બજેટ)\s*(?:is|of|:|है|છે)?\s*[\d,]+/i;
const flexibleDates = /(?:dates?|timing|when).{0,30}(?:flexible|not sure|undecided|haven.t decided)|(?:flexible|not sure|undecided).{0,30}(?:dates?|timing)|तारीख.{0,20}(?:तय नहीं|लचीली)|તારીખ.{0,20}(?:નક્કી નથી|લવચીક)/i;
const flexibleBudget = /(?:budget|spend|cost).{0,30}(?:flexible|no limit|not sure|undecided)|no (?:fixed )?budget|बजट.{0,20}(?:तय नहीं|लचीला)|બજેટ.{0,20}(?:નક્કી નથી|લવચીક)/i;

export function intakeStep(itinerary: Itinerary, history: Message[], text: string): IntakeStep | null {
  if (itinerary.days.length) return null;
  const messages: Message[] = [...history, { role: "user", content: text }];
  const userText = messages.filter((message) => message.role === "user").map((message) => message.content).join("\n");
  // Discovery stays conversational; concrete trip requests start intake.
  if (!history.length && /^(?:hi|hello|hey)[!.\s]*$/i.test(text.trim())) return null;
  if (!history.length && /where should|where can|or .*\?|compare|कहाँ|ક્યાં/i.test(text) && !/plan|trip to|go to/i.test(text)) return null;
  let hasDates = Boolean(itinerary.startDate) || timing.test(userText) || flexibleDates.test(userText);
  let hasBudget = spending.test(userText) || flexibleBudget.test(userText);
  for (let index = 1; index < messages.length; index += 1) {
    const previous = messages[index - 1];
    const answer = messages[index];
    if (previous?.role !== "assistant" || answer?.role !== "user") continue;
    if (/When would you like to travel|कब यात्रा|ક્યારે મુસાફરી/.test(previous.content)) {
      if (/^(?:flexible|not sure|undecided|haven.t decided|लचीली|तय नहीं|નક્કી નથી|લવચીક)[.!\s]*$/i.test(answer.content.trim())) hasDates = true;
    }
    if (/budget for this trip|यात्रा का बजट|મુસાફરીનું બજેટ/.test(previous.content)) {
      if (/^[\d,]+(?:\s*[-–]\s*[\d,]+)?$/.test(answer.content.trim()) || /^(?:flexible|not sure|undecided|no limit|लचीला|तय नहीं|નક્કી નથી|લવચીક)[.!\s]*$/i.test(answer.content.trim())) hasBudget = true;
    }
  }
  if (!hasDates) return "dates";
  if (!hasBudget) return "budget";
  return null;
}

export function intakeQuestion(step: IntakeStep, text: string): string {
  if (/[\u0a80-\u0aff]/.test(text)) return step === "dates"
    ? "તમે ક્યારે મુસાફરી કરવા માંગો છો? તારીખ, મહિનો જણાવો અથવા તારીખ નક્કી નથી એવું કહો."
    : "આ મુસાફરીનું બજેટ કેટલું છે? કુલ રકમ રૂપિયામાં જણાવો અથવા બજેટ નક્કી નથી એવું કહો.";
  if (/[\u0900-\u097f]/.test(text)) return step === "dates"
    ? "आप कब यात्रा करना चाहते हैं? तारीख, महीना बताएं या कहें कि तारीख तय नहीं है।"
    : "इस यात्रा का बजट कितना है? कुल रकम रुपये में बताएं या कहें कि बजट तय नहीं है।";
  return step === "dates"
    ? "When would you like to travel? Share a date or month, or say your dates are flexible."
    : "What is your total budget for this trip? Share an amount in rupees, or say your budget is flexible.";
}