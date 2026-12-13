import { z } from "zod";
import type { Language } from "./languages";
import { turnResultSchema, type Chat, type Itinerary, type TurnResult } from "./itinerary";

export async function requestTurn(
  itinerary: Itinerary,
  text: string | Blob,
  history: Chat[],
  audioRequested: boolean,
  signal: AbortSignal,
  onReply: (text: string) => void,
  onResult: (result: TurnResult) => void,
  onAudio: (audio: string | null) => void,
  language: Language = "en-IN",
  onTranscript: (text: string) => void = () => {},
  speakOnly = false,
) {
  const payload = JSON.stringify({ itinerary, text: typeof text === "string" ? text : "", audioRequested, language, speakOnly,
    history: history.filter((chat) => chat.role !== "notice").slice(-10).map((chat) => ({ role: chat.role, content: chat.text.slice(0, 4000) })) });
  const form = new FormData();
  if (text instanceof Blob) { form.append("payload", payload); form.append("audio", text, text.type.includes("mp4") ? "voice.mp4" : "voice.webm"); }
  const response = await fetch("/api/turn", { method: "POST", ...(typeof text === "string" ? { headers: { "Content-Type": "application/json" } } : {}), body: typeof text === "string" ? payload : form, signal });
  if (!response.ok) {
    const message = z.object({ error: z.string() }).safeParse(await response.json());
    throw new Error(
      message.success ? message.data.error : "The assistant couldn't reply. Please try again.",
    );
  }
  if (!response.body) throw new Error("The reply stream couldn't be read.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    pending += decoder.decode(chunk.value, { stream: true });
    const frames = pending.split("\n\n");
    pending = frames.pop() ?? "";
    for (const frame of frames) {
      const event = /^event: (.+)$/m.exec(frame)?.[1];
      const data = /^data: (.+)$/m.exec(frame)?.[1];
      if (!data) continue;
      const value: unknown = JSON.parse(data);
      if (event === "transcript") onTranscript(z.object({ text: z.string() }).parse(value).text);
      if (event === "reply") {
        const parsed = z.object({ text: z.string() }).parse(value);
        onReply(parsed.text);
      }
      if (event === "result") onResult(turnResultSchema.parse(value));
      if (event === "audio") onAudio(z.object({ audio: z.string().nullable() }).parse(value).audio);
      if (event === "error") throw new Error(z.object({ error: z.string() }).parse(value).error);
    }
  }
}
