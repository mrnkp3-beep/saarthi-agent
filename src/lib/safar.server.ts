import { PLACES, REGIONS } from "@/data/places";
import { extractJson, sanitizeReply, type AssistantReply } from "@/lib/plan";

const SARVAM_BASE_URL = "https://api.sarvam.ai";
const CHAT_MODEL = "sarvam-105b";
const SPEECH_MODEL = "saaras:v4";

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type FailureReason = "no_key" | "provider" | "unreadable";
export type AskResult = { ok: true; reply: AssistantReply } | { ok: false; reason: FailureReason };
export type TranscribeResult =
  { ok: true; transcript: string } | { ok: false; reason: "no_key" | "provider" | "empty" };

function catalogue(): string {
  return PLACES.map((place) => {
    const closed = place.closedDays.length > 0 ? ` | closed ${place.closedDays.join(", ")}` : "";
    const cost = place.entryPrice === 0 ? "free" : "paid";
    return `${place.id} | ${place.name} | ${place.town} | ${REGIONS[place.region].name} | ${place.category} | ${cost}${closed}`;
  }).join("\n");
}

function systemPrompt(): string {
  return `You are Saarthi, a warm, well-travelled guide who plans trips within India, from two days to a week.

You know ONLY the places in the CATALOGUE below. Never name any other sight, beach, hotel, restaurant or town. Never state a price, cost, budget figure, fee, opening time, clock time, distance or travel duration: the app prints prices and opening hours itself from its own records. If someone asks about a destination outside the catalogue, say kindly that for now you only know Coorg, Chikmagalur, Goa, Udaipur, Pondicherry, Alleppey and Gokarna.

Answer with ONE JSON object and nothing else:
{
  "reply": "two or three sentences of plain, warm prose",
  "placeIds": ["three to six catalogue ids worth showing as cards"],
  "plan": null
}

When the traveller has named or settled on one region and wants a trip there, also fill in "plan":
{
  "title": "3-Day Budget Goa Escape",
  "why": "two or three sentences on why this route works",
  "days": [
    {
      "area": "North Goa: Forts & Classic Beaches",
      "morning": [{ "placeId": "catalogue id", "note": "one short line, no numbers" }],
      "afternoon": [{ "placeId": "catalogue id", "note": "one short line, no numbers" }]
    }
  ]
}

Plan rules: between 2 and 7 days, 3 if the traveller gives no length; every place from the same region; each place used once; keep nearby towns on the same day; every day needs at least one stop, so use fewer stops per day on longer trips; avoid a place on a day it is closed if the traveller gave dates. When the traveller is undecided or comparing regions, keep "plan" null and help them choose. When asked to change the number of days, return a full new plan.

CATALOGUE (id | name | town | region | category | entry | closed days)
${catalogue()}`;
}

function readContent(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("choices" in body)) return null;
  const choices = body.choices;
  if (!Array.isArray(choices)) return null;
  const first: unknown = choices[0];
  if (typeof first !== "object" || first === null || !("message" in first)) return null;
  const message = first.message;
  if (typeof message !== "object" || message === null || !("content" in message)) return null;
  return typeof message.content === "string" ? message.content : null;
}

export async function askSarvam(turns: ChatTurn[], apiKey: string | undefined): Promise<AskResult> {
  if (!apiKey) return { ok: false, reason: "no_key" };

  let response: Response;
  try {
    response = await fetch(`${SARVAM_BASE_URL}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model: CHAT_MODEL,
        messages: [{ role: "system", content: systemPrompt() }, ...turns],
        temperature: 0.5,
        reasoning_effort: "low",
        max_tokens: 6000,
      }),
    });
  } catch (error) {
    console.error("Sarvam chat request failed", error);
    return { ok: false, reason: "provider" };
  }

  if (!response.ok) {
    console.error("Sarvam chat returned", response.status, await response.text());
    return { ok: false, reason: "provider" };
  }

  const body: unknown = await response.json();
  const content = readContent(body);
  const reply = content ? sanitizeReply(extractJson(content)) : null;
  if (!reply) {
    console.error("Sarvam chat reply could not be read", content?.slice(0, 500));
    return { ok: false, reason: "unreadable" };
  }
  return { ok: true, reply };
}

export async function transcribeWithSarvam(
  audio: File,
  apiKey: string | undefined,
): Promise<TranscribeResult> {
  if (!apiKey) return { ok: false, reason: "no_key" };

  const form = new FormData();
  // Browsers label recordings "audio/webm;codecs=opus"; Sarvam accepts only the bare type.
  const type = audio.type.split(";")[0]?.trim() || "application/octet-stream";
  form.append("file", new File([audio], audio.name, { type }));
  form.append("model", SPEECH_MODEL);
  form.append("mode", "transcribe");
  form.append("language_code", "unknown");

  let response: Response;
  try {
    response = await fetch(`${SARVAM_BASE_URL}/speech-to-text`, {
      method: "POST",
      headers: { "api-subscription-key": apiKey },
      body: form,
    });
  } catch (error) {
    console.error("Sarvam speech request failed", error);
    return { ok: false, reason: "provider" };
  }

  if (!response.ok) {
    console.error("Sarvam speech returned", response.status, await response.text());
    return { ok: false, reason: "provider" };
  }

  const body: unknown = await response.json();
  const transcript =
    typeof body === "object" && body !== null && "transcript" in body ? body.transcript : null;
  if (typeof transcript !== "string" || transcript.trim().length === 0) {
    return { ok: false, reason: "empty" };
  }
  return { ok: true, transcript: transcript.trim() };
}
