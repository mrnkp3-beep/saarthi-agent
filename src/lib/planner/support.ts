import { tripStatus } from "./bookings";
import type { Itinerary } from "./itinerary";
import type { Language } from "./languages";
import type { Thread } from "./threads";

/** The helpline number the owner gave. */
export const helpline = { label: "81223 57909", href: "tel:+918122357909" };

const english = [
  "Which month is best for Shirdi with elderly parents?",
  "Do I need a darshan pass in advance?",
  "Is a sleeper bus or a train better for an overnight journey?",
] as const;
const questions: Partial<Record<Language, readonly string[]>> = {
  "hi-IN": [
    "बुज़ुर्ग माता-पिता के साथ शिरडी जाने के लिए कौन सा महीना अच्छा है?",
    "क्या दर्शन पास पहले से लेना ज़रूरी है?",
    "रात के सफ़र के लिए स्लीपर बस अच्छी है या ट्रेन?",
  ],
  "gu-IN": [
    "વડીલ માતા-પિતા સાથે શિરડી જવા કયો મહિનો સારો છે?",
    "શું દર્શન પાસ પહેલેથી લેવો જરૂરી છે?",
    "રાતની મુસાફરી માટે સ્લીપર બસ સારી કે ટ્રેન?",
  ],
};
/** Questions people ask before they have a trip; other languages fall back to English. */
export function starterQuestions(language: Language) {
  return questions[language] ?? english;
}

const booked = { planned: "not booked yet", partly: "partly booked", booked: "fully booked" } as const;
/** Opens a WhatsApp chat with the helpline, already saying which trip the traveller needs help with. */
export function whatsappLink(itinerary?: Itinerary): string {
  let text = "Hi Saarthi team, I need help planning a trip.";
  if (itinerary) {
    const offers = itinerary.bookings ?? [];
    const reference = offers.find((offer) => offer.status === "demo_confirmed")?.reference;
    text = `Hi Saarthi team, I need help with my trip: ${itinerary.title} (${booked[tripStatus(offers)]}${reference ? `, ref ${reference}` : ""}).`;
  }
  return `https://wa.me/918122357909?text=${encodeURIComponent(text)}`;
}

/** Trips Companion can help with: the open one first, then those kept on the phone or in the account, once each. */
export function companionTrips(open: Thread, stored: Thread[]): Thread[] {
  const seen = new Set<string>();
  return [open, ...stored].filter((trip) => {
    if (!trip.id || seen.has(trip.id) || !trip.itinerary.days.length) return false;
    seen.add(trip.id);
    return true;
  });
}
