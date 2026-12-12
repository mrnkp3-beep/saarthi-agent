import { z } from "zod";

import { getPlace, placesIn, type RegionId } from "@/data/places";

export type Stop = { placeId: string; note: string };
export type PlanDay = { area: string; morning: Stop[]; afternoon: Stop[] };
export type Plan = { title: string; why: string; region: RegionId; days: PlanDay[] };
export type AssistantReply = { text: string; placeIds: string[]; plan: Plan | null };

export const MIN_DAYS = 2;
export const MAX_DAYS = 7;
const MAX_CAROUSEL = 8;
const MAX_NOTE_LENGTH = 160;

const rawStop = z.object({ placeId: z.string(), note: z.string().catch("") });
const rawDay = z.object({
  area: z.string().catch(""),
  morning: z.array(rawStop).catch([]),
  afternoon: z.array(rawStop).catch([]),
});
const rawReply = z.object({
  reply: z.string(),
  placeIds: z.array(z.string()).catch([]),
  plan: z
    .object({ title: z.string(), why: z.string().catch(""), days: z.array(rawDay) })
    .nullable()
    .catch(null),
});

// Money, clock times and large numbers. The model has no way to know these, so any
// sentence carrying one is dropped: prices and hours are shown from the places file only.
const UNVERIFIED =
  /₹|\brs\.?\s?\d|\binr\b|\brupees?\b|\d{1,2}[:.]\d{2}|\d\s?(?:am|pm)\b|\d\s?k\b|\d{3,}|\d\s?(?:km|kms|kilometres?|kilometers?|hours?|hrs?|minutes?|mins?)\b/i;

export const FALLBACK_TEXT = "Here is what I would suggest from the places I know.";

/** Removes every sentence that states a price, a clock time, a distance or a duration. */
export function stripUnverified(text: string): string {
  const kept = text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0 && !UNVERIFIED.test(sentence));
  return kept.join(" ");
}

/** A stop's one-line note: no numbers at all, since the app prints hours and prices itself. */
export function cleanNote(note: string): string {
  const trimmed = note.trim();
  if (/\d|₹/.test(trimmed) || UNVERIFIED.test(trimmed)) return "";
  return (trimmed.charAt(0).toUpperCase() + trimmed.slice(1)).slice(0, MAX_NOTE_LENGTH);
}

/** Pulls the JSON object out of a model reply that may wrap it in reasoning or code fences. */
export function extractJson(content: string): unknown {
  const withoutThinking = content.replace(/<think>[\s\S]*?<\/think>/gi, "");
  const start = withoutThinking.indexOf("{");
  const end = withoutThinking.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    const parsed: unknown = JSON.parse(withoutThinking.slice(start, end + 1));
    return parsed;
  } catch {
    return null;
  }
}

function knownUnique(ids: string[], seen: Set<string>): string[] {
  const result: string[] = [];
  for (const id of ids) {
    if (getPlace(id) && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

/**
 * Turns whatever the model returned into something safe to show: unknown places are
 * dropped, a plan stays inside one region and between two and seven days, and prose
 * loses any sentence with a price or time in it. Returns null when nothing usable is left.
 */
export function sanitizeReply(raw: unknown): AssistantReply | null {
  const parsed = rawReply.safeParse(raw);
  if (!parsed.success) return null;

  const text = stripUnverified(parsed.data.reply) || FALLBACK_TEXT;
  let placeIds = knownUnique(parsed.data.placeIds, new Set()).slice(0, MAX_CAROUSEL);

  let plan: Plan | null = null;
  const rawPlan = parsed.data.plan;
  if (rawPlan) {
    const firstId = rawPlan.days
      .flatMap((day) => [...day.morning, ...day.afternoon])
      .map((stop) => stop.placeId)
      .find((id) => getPlace(id));
    const region = firstId ? getPlace(firstId)?.region : undefined;
    if (region) {
      const seen = new Set<string>();
      const toStops = (stops: { placeId: string; note: string }[]): Stop[] =>
        stops
          .filter((stop) => getPlace(stop.placeId)?.region === region && !seen.has(stop.placeId))
          .map((stop) => {
            seen.add(stop.placeId);
            return { placeId: stop.placeId, note: cleanNote(stop.note) };
          });
      const days = rawPlan.days
        .map((day) => ({
          area: stripUnverified(day.area),
          morning: toStops(day.morning),
          afternoon: toStops(day.afternoon),
        }))
        .filter((day) => day.morning.length + day.afternoon.length > 0)
        .slice(0, MAX_DAYS);
      if (days.length >= MIN_DAYS) {
        const title = rawPlan.title.trim().replace(/^\d+\s*-?\s*day/i, `${days.length}-Day`);
        plan = {
          title: UNVERIFIED.test(title) || title.length === 0 ? `${days.length}-Day Trip` : title,
          why: stripUnverified(rawPlan.why),
          region,
          days,
        };
        if (placeIds.length === 0) {
          placeIds = placesIn(region)
            .filter((place) => !seen.has(place.id))
            .map((place) => place.id)
            .slice(0, MAX_CAROUSEL);
        }
      }
    }
  }

  return { text, placeIds, plan };
}

export function planPlaceIds(day: PlanDay): string[] {
  return [...day.morning, ...day.afternoon].map((stop) => stop.placeId);
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The weekday name of a trip day, given the departure date as YYYY-MM-DD. */
export function weekdayOfTripDay(departure: string, dayIndex: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(departure);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + dayIndex);
  return WEEKDAYS[date.getDay()] ?? null;
}

/** True when the place is closed on the weekday that trip day falls on. */
export function isClosedOnTripDay(placeId: string, departure: string, dayIndex: number): boolean {
  const weekday = weekdayOfTripDay(departure, dayIndex);
  const place = getPlace(placeId);
  return weekday !== null && place !== undefined && place.closedDays.includes(weekday);
}
