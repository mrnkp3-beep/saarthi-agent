import { z } from "zod";
import type { Language } from "./languages";
export async function synthesizeSpeech(text: string, language: Language, apiKey: string): Promise<string | null> {
  if (!text.trim()) return null;
  try {
    const response = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST", headers: { "Content-Type": "application/json", "api-subscription-key": apiKey },
      body: JSON.stringify({ text: text.slice(0, 2500), language_code: language, model: "bulbul:v3", speaker: "shubh", speech_sample_rate: 22050 }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) { console.error("Sarvam TTS status", response.status); return null; }
    const audio = z.object({ audios: z.array(z.string()) }).safeParse(await response.json());
    return audio.success ? audio.data.audios[0] ?? null : null;
  } catch { return null; }
}
