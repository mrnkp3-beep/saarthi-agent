import { z } from "zod";
import { offerSchema } from "./bookings";
import { languageSchema } from "./languages";

const text = z.string().max(1000);
export const itemSchema = z.object({
  id: z.string().min(1).max(100),
  time: z.string().max(40).default(""),
  title: text,
  place: text,
  durationMin: z.number().int().min(0).max(1440).default(0),
  note: text.default(""),
  status: z.enum(["planned", "visited", "idea"]).default("planned"),
});
export const daySchema = z.object({
  id: z.string().min(1).max(100),
  index: z.number().int().min(1).max(31),
  theme: text,
  items: z.array(itemSchema).max(30),
});
export const itinerarySchema = z.object({
  title: text,
  startDate: z.string().max(10),
  endDate: z.string().max(10),
  travellers: z.number().int().min(1).max(30),
  days: z.array(daySchema).max(31),
  toBePlanned: z.array(itemSchema).max(100),
  notes: z.string().max(10000),
  bookings: z.array(offerSchema).max(30).optional(),
  language: languageSchema.optional(),
});
const id = z.string().min(1).max(100);
export const operationSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("set_bookings"), bookings: z.array(offerSchema).max(30) }),
  z.object({
    op: z.literal("move_item"),
    itemId: id,
    dayId: id,
    position: z.number().int().min(0).max(30),
  }),
  z.object({
    op: z.literal("add_item"),
    dayId: id,
    item: itemSchema,
    position: z.number().int().min(0).max(30),
  }),
  z.object({ op: z.literal("remove_item"), itemId: id }),
  z.object({
    op: z.literal("edit_item"),
    itemId: id,
    changes: itemSchema.omit({ id: true }).partial(),
  }),
  z.object({ op: z.literal("add_day"), day: daySchema, position: z.number().int().min(0).max(31) }),
  z.object({ op: z.literal("remove_day"), dayId: id }),
  z.object({ op: z.literal("set_travellers"), travellers: z.number().int().min(1).max(30) }),
  z.object({
    op: z.literal("move_to_planned"),
    itemId: id.optional(),
    item: itemSchema.optional(),
  }),
  // Day-level moves and metadata are explicit, so a beach day is moved, not rebuilt.
  z.object({ op: z.literal("move_day"), dayId: id, position: z.number().int().min(0).max(30) }),
  z.object({ op: z.literal("edit_day"), dayId: id, theme: text }),
  z.object({
    op: z.literal("set_details"),
    changes: itinerarySchema.pick({ title: true, startDate: true, notes: true, language: true }).partial(),
  }),
]);
export type Itinerary = z.infer<typeof itinerarySchema>;
export type TripItem = z.infer<typeof itemSchema>;
export type Operation = z.infer<typeof operationSchema>;
export const chatSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant", "notice"]),
  text: z.string().max(12000),
});
export type Chat = z.infer<typeof chatSchema>;
export const turnResultSchema = z.object({
  transcript: z.string().max(6000),
  reply: z.string().max(4000),
  patch: z.array(operationSchema).max(100),
  questions: z.array(z.string().max(500)).max(1),
  summary: z.string().max(500).default(""),
  highlights: z
    .array(z.object({ title: text, place: text, note: text.default("") }))
    .max(8)
    .default([]),
  transport: z
    .array(z.object({ route: text, transfers: text, recommendation: text }))
    .max(6)
    .default([]),
  stays: z
    .array(z.object({ area: text, reason: text }))
    .max(6)
    .default([]),
  tips: z.array(text).max(6).default([]),
  sources: z
    .array(z.object({ title: text, url: z.string().url() }))
    .max(10)
    .default([]),
  searchStatus: z.enum(["verified", "unavailable"]).default("unavailable"),
  audio: z.string().nullable().default(null),
  language: languageSchema.default("en-IN"),
  bookingOptions: z.array(offerSchema).max(12).default([]),
  bookingAction: z.object({ type: z.enum(["checkout", "skip"]), ids: z.array(z.string()).max(30) }).nullable().default(null),
});
export type TurnResult = z.infer<typeof turnResultSchema>;
export function emptyItinerary(): Itinerary {
  return {
    title: "Your next adventure",
    startDate: "",
    endDate: "",
    travellers: 2,
    days: [],
    toBePlanned: [],
    notes: "",
  };
}
export function roomCount(travellers: number): number {
  return Math.ceil(travellers / 2);
}
export function applyPatch(original: Itinerary, operations: Operation[]): Itinerary {
  const trip = structuredClone(original);
  const requireDay = (dayId: string) => {
    const day = trip.days.find((entry) => entry.id === dayId);
    if (!day) throw new Error("That day no longer exists. Please ask again.");
    return day;
  };
  const findItem = (itemId: string) =>
    [...trip.days.flatMap((day) => day.items), ...trip.toBePlanned].find(
      (item) => item.id === itemId,
    );
  const removeItem = (itemId: string) => {
    const item = findItem(itemId);
    if (!item) throw new Error("That stop no longer exists. Please ask again.");
    for (const day of trip.days) day.items = day.items.filter((entry) => entry.id !== itemId);
    trip.toBePlanned = trip.toBePlanned.filter((entry) => entry.id !== itemId);
    return item;
  };
  const ensureNew = (item: TripItem) => {
    if (findItem(item.id))
      throw new Error("The assistant repeated a stop ID. No changes were made.");
  };
  for (const operation of operations) {
    switch (operation.op) {
      case "set_bookings":
        if (new Set(operation.bookings.map((offer) => offer.id)).size !== operation.bookings.length) throw new Error("Repeated booking ID.");
        trip.bookings = structuredClone(operation.bookings);
        break;
      case "add_day":
        if (trip.days.some((day) => day.id === operation.day.id))
          throw new Error("The assistant repeated a day ID. No changes were made.");
        for (const item of operation.day.items) ensureNew(item);
        trip.days.splice(operation.position, 0, structuredClone(operation.day));
        break;
      case "remove_day": {
        const day = requireDay(operation.dayId);
        trip.toBePlanned.push(
          ...day.items.map((item) => ({ ...item, status: "idea" }) satisfies TripItem),
        );
        trip.days = trip.days.filter((entry) => entry.id !== day.id);
        break;
      }
      case "move_day": {
        const day = requireDay(operation.dayId);
        trip.days = trip.days.filter((entry) => entry.id !== day.id);
        trip.days.splice(operation.position, 0, day);
        break;
      }
      case "edit_day":
        requireDay(operation.dayId).theme = operation.theme;
        break;
      case "add_item":
        ensureNew(operation.item);
        requireDay(operation.dayId).items.splice(
          operation.position,
          0,
          structuredClone(operation.item),
        );
        break;
      case "move_item": {
        const day = requireDay(operation.dayId);
        const item = removeItem(operation.itemId);
        day.items.splice(operation.position, 0, { ...item, status: "planned" });
        break;
      }
      case "remove_item":
        removeItem(operation.itemId);
        break;
      case "edit_item": {
        const item = findItem(operation.itemId);
        if (!item) throw new Error("That stop no longer exists.");
        Object.assign(item, operation.changes);
        break;
      }
      case "set_travellers":
        trip.travellers = operation.travellers;
        break;
      case "move_to_planned": {
        const item = operation.itemId ? removeItem(operation.itemId) : operation.item;
        if (!item) throw new Error("The assistant didn't name a spot to save.");
        ensureNew(item);
        trip.toBePlanned.push({ ...item, status: "idea" });
        break;
      }
      case "set_details":
        Object.assign(trip, operation.changes);
        break;
    }
  }
  trip.days = trip.days.map((day, index) => ({ ...day, index: index + 1 }));
  if (trip.startDate && /^\d{4}-\d{2}-\d{2}$/.test(trip.startDate)) {
    const end = new Date(`${trip.startDate}T12:00:00Z`);
    if (!Number.isFinite(end.getTime())) throw new Error("Please choose a valid departure date.");
    end.setUTCDate(end.getUTCDate() + Math.max(0, trip.days.length - 1));
    trip.endDate = end.toISOString().slice(0, 10);
  } else trip.endDate = "";
  const ids = [...trip.days.flatMap((day) => day.items), ...trip.toBePlanned].map(
    (item) => item.id,
  );
  if (new Set(ids).size !== ids.length)
    throw new Error("A stop was repeated. No changes were made.");
  return itinerarySchema.parse(trip);
}
