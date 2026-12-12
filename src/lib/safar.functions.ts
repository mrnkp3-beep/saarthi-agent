import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { askSarvam, transcribeWithSarvam } from "./safar.server";

const askInput = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(12000) }))
    .min(1)
    .max(40),
});

const MAX_AUDIO_BYTES = 8 * 1024 * 1024;
const speechInput = z.object({
  audio: z.instanceof(File).refine((file) => file.size > 0 && file.size <= MAX_AUDIO_BYTES),
});

export const askSafar = createServerFn({ method: "POST" })
  .inputValidator((data) => askInput.parse(data))
  .handler(async ({ data }) => askSarvam(data.messages, process.env["SARVAM_API_KEY"]));

export const transcribeSpeech = createServerFn({ method: "POST" })
  .inputValidator((data) => {
    if (!(data instanceof FormData)) throw new Error("Expected a recording");
    return speechInput.parse({ audio: data.get("audio") });
  })
  .handler(async ({ data }) => transcribeWithSarvam(data.audio, process.env["SARVAM_API_KEY"]));
