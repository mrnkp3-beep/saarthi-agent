import { z } from "zod";
export const offerSchema = z.object({
  id: z.string().min(1).max(100), category: z.enum(["transport", "stay", "activity"]),
  title: z.string().max(500), detail: z.string().max(1000),
  kind: z.enum(["flight", "train", "bus", "metro", "cab", "local_bus", "hotel", "resort", "homestay", "rental_stay", "adventure", "biking", "darshan", "experience"]),
  unitPrice: z.number().min(0).max(100000).transform((value) => Math.round(value)),
  unit: z.enum(["traveller", "room_night", "trip"]),
  status: z.enum(["selected", "skipped", "demo_confirmed"]).default("selected"),
  reference: z.string().max(100).default(""),
  travellerName: z.string().max(100).default(""), preferences: z.string().max(500).default(""),
});
export type Offer = z.infer<typeof offerSchema>;
export function offerQuantity(offer: Offer, travellers: number, nights: number): number {
  if (offer.unit === "room_night") return Math.ceil(travellers / 2) * Math.max(1, nights);
  return offer.unit === "traveller" ? travellers : 1;
}
export function offerTotal(offer: Offer, travellers: number, nights: number): number {
  return offer.unitPrice * offerQuantity(offer, travellers, nights);
}
export function selectedOffers(offers: Offer[]) { return offers.filter((offer) => offer.status === "selected"); }
export function bundleTotal(offers: Offer[], travellers: number, nights: number) {
  return selectedOffers(offers).reduce((total, offer) => total + offerTotal(offer, travellers, nights), 0);
}
export function confirmDemo(offers: Offer[], ids: string[], reference: string, travellerName: string, preferences: string): Offer[] {
  const selected = offers.filter((offer) => ids.includes(offer.id));
  if (!selected.length || selected.length !== new Set(ids).size || selected.some((offer) => offer.status !== "selected")) throw new Error("Please review your selected demo items again.");
  if (!travellerName.trim()) throw new Error("Add a traveller name before confirming.");
  return offers.map((offer) => ids.includes(offer.id) ? { ...offer, status: "demo_confirmed", reference: `DEMO-${reference}-${offer.id}`, travellerName: travellerName.trim(), preferences } satisfies Offer : offer);
}
export function demoQrPayload(ids: string[], total: number) {
  return `SAARTHI INTERNAL DEMO — NOT PAYABLE\nItems: ${ids.join(",")}\nSample total: INR ${total}\nNo tickets or reservations issued.`;
}
export function demoPassPayload(offer: Offer) {
  return `SAARTHI INTERNAL DEMO PASS — NOT A REAL TICKET\n${offer.title}\nReference: ${offer.reference}\nTraveller: ${offer.travellerName}`;
}
const groups: Record<Offer["kind"], string> = {
  flight: "intercity", train: "intercity", bus: "intercity",
  metro: "local", cab: "local", local_bus: "local",
  hotel: "stay", resort: "stay", homestay: "stay", rental_stay: "stay",
  adventure: "", biking: "", darshan: "", experience: "",
};
/** Alternatives for the same need (bus or train, hotel or homestay) start with only the first one in the trip total. */
export function preselect(offers: Offer[]): Offer[] {
  const taken = new Set<string>();
  return offers.map((offer) => {
    const group = offer.category === "activity" ? "" : groups[offer.kind];
    if (!group) return offer;
    if (taken.has(group)) return { ...offer, status: "skipped" } satisfies Offer;
    taken.add(group);
    return offer;
  });
}
/** A trip with anything paid belongs in My Trips; it is fully booked once nothing chosen is left to pay. */
export function tripStatus(offers: Offer[]): "planned" | "partly" | "booked" {
  if (!offers.some((offer) => offer.status === "demo_confirmed")) return "planned";
  return selectedOffers(offers).length ? "partly" : "booked";
}
const filler = new Set(["pass", "passes", "ticket", "tickets", "entry", "booking", "visit", "tour", "with", "from", "demo"]);
const keywords = (text: string) =>
  text.toLowerCase().split(/[^\p{L}]+/u).filter((word) => word.length >= 4 && !filler.has(word));
/** Where each offer shows in the day plan: an activity beside the stop it names, everything else on the first day. Keys are item or day IDs. */
export function placeOffers(
  days: { id: string; items: { id: string; title: string }[] }[],
  offers: Offer[],
): Record<string, Offer[]> {
  const placed: Record<string, Offer[]> = {};
  const first = days[0]?.id;
  if (!first) return placed;
  for (const offer of offers) {
    if (offer.status === "skipped") continue;
    let key = first;
    if (offer.category === "activity") {
      const wanted = new Set(keywords(offer.title));
      let best = 0;
      for (const day of days)
        for (const item of day.items) {
          const score = keywords(item.title).filter((word) => wanted.has(word)).length;
          if (score > best) {
            best = score;
            key = item.id;
          }
        }
    }
    (placed[key] ??= []).push(offer);
  }
  return placed;
}
