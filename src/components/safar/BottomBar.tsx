import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, BedDouble, Camera, History, Keyboard, Mic, Plus } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useSafar } from "@/lib/safar-context";
import { transcribeSpeech } from "@/lib/safar.functions";

const SPEECH_FAILURE = {
  no_key:
    "I can't turn speech into text yet: no Sarvam key has been added to this app. You can still type once the key is saved.",
  provider: "Sarvam couldn't transcribe that recording just now. Please try again or type instead.",
  empty: "I didn't catch any words in that recording. Hold the button and try once more.",
};

const chip =
  "inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium shadow-soft transition-colors hover:bg-secondary";
const roundButton =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary";

function extensionFor(mimeType: string): string {
  if (mimeType.includes("mp4")) return "mp4";
  if (mimeType.includes("ogg")) return "ogg";
  return "webm";
}

export function BottomBar({ above }: { above?: ReactNode }) {
  const safar = useSafar();
  const navigate = useNavigate();
  const transcribe = useMutation({ mutationFn: useServerFn(transcribeSpeech) });
  const [recording, setRecording] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const holding = useRef(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const { keyboard } = safar;

  useEffect(() => {
    if (keyboard) input.current?.focus();
  }, [keyboard]);

  const submit = (text: string) => {
    if (!text.trim()) return;
    safar.send(text);
    safar.setDraft("");
    void navigate({ to: "/" });
  };

  const upload = (blob: Blob) => {
    const form = new FormData();
    form.append(
      "audio",
      new File([blob], `speech.${extensionFor(blob.type)}`, { type: blob.type }),
    );
    transcribe.mutate(
      { data: form },
      {
        onSuccess: (result) => {
          if (result.ok) submit(result.transcript);
          else {
            safar.notify(SPEECH_FAILURE[result.reason]);
            void navigate({ to: "/" });
          }
        },
        onError: () => toast("That recording couldn't be sent. Please try again."),
      },
    );
  };

  const startRecording = async () => {
    if (holding.current || transcribe.isPending || safar.pending) return;
    holding.current = true;
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices) {
      holding.current = false;
      toast("This browser can't record audio. Use the keyboard instead.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      holding.current = false;
      toast("Saarthi needs microphone access to hear you. Allow it in your browser and try again.");
      return;
    }
    const stopStream = () => {
      for (const track of stream.getTracks()) track.stop();
    };
    // The button was released while the browser was still asking for the microphone.
    if (!holding.current) {
      stopStream();
      return;
    }
    const chunks: Blob[] = [];
    const active = new MediaRecorder(stream);
    active.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    active.onstop = () => {
      stopStream();
      const blob = new Blob(chunks, { type: active.mimeType });
      if (blob.size < 1024) toast("That was too short to hear. Hold the button while you speak.");
      else upload(blob);
    };
    recorder.current = active;
    active.start();
    setRecording(true);
  };

  const stopRecording = () => {
    holding.current = false;
    if (recorder.current?.state === "recording") recorder.current.stop();
    recorder.current = null;
    setRecording(false);
  };

  const busy = transcribe.isPending;
  const conversations = [safar.current, ...safar.past].filter((item) => item.messages.length > 0);

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-background via-background to-background/0 pt-6">
      <div className="mx-auto max-w-2xl px-4 pb-4">
        {above}
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-3">
          <button type="button" className={chip} onClick={() => setHistoryOpen(true)}>
            <History className="size-4" /> Chat history
          </button>
          <button
            type="button"
            className={chip}
            onClick={() =>
              toast("Hotel comparison isn't available yet", {
                description: "Saarthi has no hotel records, and it won't make any up.",
              })
            }
          >
            <BedDouble className="size-4" /> Compare hotels
          </button>
          <button
            type="button"
            className={chip}
            onClick={() =>
              toast("Image recognition isn't available yet", {
                description: "Saarthi can't read photos at the moment.",
              })
            }
          >
            <Camera className="size-4" /> Recognise image
          </button>
        </div>

        <div className="flex h-16 items-center gap-1 rounded-full border border-border bg-card px-2.5 shadow-lift">
          <button
            type="button"
            aria-label={keyboard ? "Switch to voice" : "Switch to keyboard"}
            aria-pressed={keyboard}
            className={roundButton}
            onClick={() => safar.setKeyboard(!keyboard)}
          >
            {keyboard ? <Mic className="size-5" /> : <Keyboard className="size-5" />}
          </button>

          {keyboard ? (
            <form
              className="flex min-w-0 flex-1 items-center gap-1"
              onSubmit={(event) => {
                event.preventDefault();
                submit(safar.draft);
              }}
            >
              <input
                ref={input}
                value={safar.draft}
                onChange={(event) => safar.setDraft(event.target.value)}
                placeholder="Ask about a trip in India"
                aria-label="Message"
                className="h-11 min-w-0 flex-1 bg-transparent px-2 text-base outline-hidden placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                aria-label="Send"
                disabled={safar.pending || safar.draft.trim().length === 0}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
              >
                <ArrowUp className="size-5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              disabled={busy}
              aria-pressed={recording}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                void startRecording();
              }}
              onPointerUp={stopRecording}
              onPointerCancel={stopRecording}
              onKeyDown={(event) => {
                if ((event.key === " " || event.key === "Enter") && !event.repeat) {
                  event.preventDefault();
                  void startRecording();
                }
              }}
              onKeyUp={(event) => {
                if (event.key === " " || event.key === "Enter") stopRecording();
              }}
              onContextMenu={(event) => event.preventDefault()}
              className={`flex h-12 min-w-0 flex-1 touch-none items-center justify-center gap-3 rounded-full text-base font-semibold transition-all select-none ${
                recording ? "scale-[1.02] bg-primary text-primary-foreground" : "hover:bg-secondary"
              }`}
            >
              {recording ? (
                <>
                  <span aria-hidden="true" className="flex h-6 items-center gap-1">
                    {[0, 1, 2, 3, 4].map((bar) => (
                      <span
                        key={bar}
                        className="voice-bar h-full w-1 rounded-full bg-primary-foreground"
                        style={{ animationDelay: `${bar * 0.12}s` }}
                      />
                    ))}
                  </span>
                  Listening… release to send
                </>
              ) : busy ? (
                "Writing down what you said…"
              ) : (
                "Hold to speak"
              )}
            </button>
          )}

          <button
            type="button"
            aria-label="New chat"
            className={roundButton}
            onClick={() => {
              safar.newChat();
              void navigate({ to: "/" });
            }}
          >
            <Plus className="size-5" />
          </button>
        </div>
      </div>

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent side="bottom" className="mx-auto max-w-2xl rounded-t-3xl">
          <SheetHeader>
            <SheetTitle className="font-display text-2xl">Chat history</SheetTitle>
            <SheetDescription>Conversations from this visit.</SheetDescription>
          </SheetHeader>
          {conversations.length === 0 ? (
            <p className="py-6 text-muted-foreground">Nothing here yet. Ask your first question.</p>
          ) : (
            <ul className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto pb-2">
              {conversations.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="w-full rounded-2xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-secondary"
                    onClick={() => {
                      safar.openConversation(item.id);
                      setHistoryOpen(false);
                      void navigate({ to: "/" });
                    }}
                  >
                    <span className="block truncate font-medium">{item.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {item.trip ? item.trip.title : "No plan yet"}
                      {item.id === safar.current.id ? " · open now" : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
