import { z } from "zod";
export const offerSchema = z.object({
  id: z.string().min(1).max(100), category: z.enum(["transport", "stay", "activity"]),
  title: z.string().max(500), detail: z.string().max(1000),
  kind: z.enum(["flight", "train", "bus", "metro", "cab", "local_bus", "hotel", "resort", "homestay", "rental_stay", "adventure", "biking", "darshan", "experience"]),
  unitPrice: z.number().int().min(0).max(100000),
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
  return `SAFAR INTERNAL DEMO — NOT PAYABLE\nItems: ${ids.join(",")}\nSample total: INR ${total}\nNo tickets or reservations issued.`;
}
