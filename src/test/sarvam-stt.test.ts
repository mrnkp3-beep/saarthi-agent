import { afterEach, describe, expect, it, vi } from "vitest";
import { transcribeWithSarvam } from "@/lib/safar.server";
import { requestTurn } from "@/lib/planner/turn";
import { emptyItinerary } from "@/lib/planner/itinerary";

afterEach(() => vi.unstubAllGlobals());

describe("Sarvam voice transcription", () => {
  it("auto-detects Hindi and preserves the Hindi transcript", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ transcript: "हमें गोवा जाना है" }));
    vi.stubGlobal("fetch", fetcher);
    const audio = new File(["audio"], "speech.webm", { type: "audio/webm" });
    const result = await transcribeWithSarvam(audio, "test-key");
    expect(result).toEqual({ ok: true, transcript: "हमें गोवा जाना है" });
    const options = fetcher.mock.calls[0]?.[1];
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://api.sarvam.ai/speech-to-text");
    expect(options.body.get("model")).toBe("saaras:v4");
    expect(options.body.get("mode")).toBe("transcribe");
    expect(options.body.get("language_code")).toBe("unknown");
  });

  it("uploads audio to the turn endpoint and delivers the Hindi transcript event", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response('event: transcript\ndata: {"text":"हम चार लोग हैं"}\n\n'));
    vi.stubGlobal("fetch", fetcher);
    const transcript = vi.fn();
    await requestTurn(
      emptyItinerary(),
      "",
      [],
      true,
      new AbortController().signal,
      vi.fn(),
      vi.fn(),
      vi.fn(),
      new Blob(["audio"], { type: "audio/mp4" }),
      transcript,
    );
    expect(transcript).toHaveBeenCalledWith("हम चार लोग हैं");
    const options = fetcher.mock.calls[0]?.[1];
    expect(fetcher.mock.calls[0]?.[0]).toBe("/api/turn");
    expect(options.body.get("audio").name).toBe("speech.mp4");
    expect(JSON.parse(options.body.get("payload"))).toMatchObject({
      text: "",
      audioRequested: true,
    });
    expect(options.headers).toBeUndefined();
  });

  it("does not turn an empty transcript into a trip request", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ transcript: "  " })));
    const result = await transcribeWithSarvam(new File(["audio"], "speech.webm"), "test-key");
    expect(result).toEqual({ ok: false, reason: "empty" });
  });
});
