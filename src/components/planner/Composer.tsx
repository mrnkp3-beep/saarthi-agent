import { ArrowUp, ChevronLeft, Mic, Pause, Play, VolumeX } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { holdHints } from "@/lib/planner/languages";
import { useRotation } from "@/lib/planner/use-rotation";
import { useVoice } from "@/lib/planner/use-voice";
import { usePlanner } from "./PlannerProvider";

/** How far the finger slides left before the recording is thrown away. */
const cancelAt = 96;

/** One message bar: type and send, or hold the mic, slide left to cancel, release to send. */
export function Composer() {
  const planner = usePlanner();
  const navigate = useNavigate();
  const voice = useVoice();
  const hint = useRotation(holdHints.length, 4000);
  const [draft, setDraft] = useState("");
  const [holding, setHolding] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [slide, setSlide] = useState(0);
  const origin = useRef<number | null>(null);
  useEffect(() => {
    if (!holding) return;
    const id = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, [holding]);
  const open = () => navigate({ to: "/" }).catch(() => toast("Couldn't open the conversation."));
  const begin = () => {
    if (holding) return;
    setSeconds(0);
    setSlide(0);
    setHolding(true);
    voice.start();
  };
  const finish = (send: boolean) => {
    if (!holding) return;
    origin.current = null;
    setHolding(false);
    setSlide(0);
    if (send) {
      voice.stop();
      void open();
    } else voice.cancel();
  };
  const current = holdHints[hint.index];
  const typed = draft.trim().length > 0 && !holding;
  return (
    <div className="fixed inset-x-0 bottom-[calc(4rem_+_env(safe-area-inset-bottom))] z-30 bg-linear-to-t from-background via-background to-background/0 pt-7">
      <div className="mx-auto max-w-2xl px-4 pb-3">
        {planner.speaking && (
          <div className="mb-2 flex justify-center">
            <button
              type="button"
              onClick={planner.stopSpeaking}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold shadow-soft"
            >
              <VolumeX className="size-4 text-primary" />
              Stop voice reply
            </button>
          </div>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          {holding ? (
            <div
              role="status"
              className="grid h-14 grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-full border border-border bg-card px-5 shadow-lift"
            >
              <span
                className="size-3 animate-pulse rounded-full bg-destructive"
                aria-hidden="true"
              />
              <span className="font-mono text-base tabular-nums" data-testid="recording-time">
                {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
              </span>
              <span
                className="flex items-center justify-end gap-1 truncate text-sm text-muted-foreground"
                style={{ transform: `translateX(-${slide}px)`, opacity: 1 - slide / cancelAt }}
              >
                <ChevronLeft className="size-4 shrink-0" />
                Slide to cancel
              </span>
            </div>
          ) : (
            <form
              id="message-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (!draft.trim()) return;
                planner.send(draft);
                setDraft("");
                void open();
              }}
            >
              <input
                aria-label="Message"
                placeholder="Message Saarthi…"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                className="h-14 w-full rounded-full border border-border bg-card px-5 text-base shadow-lift outline-hidden focus-visible:border-primary"
              />
            </form>
          )}
          {typed ? (
            <button
              type="submit"
              form="message-form"
              aria-label="Send"
              className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift"
            >
              <ArrowUp className="size-6" />
            </button>
          ) : (
            <button
              type="button"
              aria-label="Hold to speak"
              aria-pressed={holding}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                origin.current = event.clientX;
                begin();
              }}
              onPointerMove={(event) => {
                if (origin.current === null) return;
                const moved = Math.max(0, origin.current - event.clientX);
                if (moved >= cancelAt) finish(false);
                else setSlide(moved);
              }}
              onPointerUp={() => finish(true)}
              onPointerCancel={() => finish(false)}
              onKeyDown={(event) => {
                if (event.key === "Escape") finish(false);
                else if ((event.key === " " || event.key === "Enter") && !event.repeat) {
                  event.preventDefault();
                  begin();
                }
              }}
              onKeyUp={(event) => {
                if (event.key === " " || event.key === "Enter") {
                  event.preventDefault();
                  finish(true);
                }
              }}
              onContextMenu={(event) => event.preventDefault()}
              className={`inline-flex size-14 shrink-0 touch-none items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift transition-transform select-none ${holding ? "scale-125" : ""}`}
            >
              {holding && voice.listening ? (
                <span className="flex h-5 items-center gap-0.5" aria-hidden="true">
                  {[0, 1, 2, 3].map((bar) => (
                    <span
                      key={bar}
                      className="voice-bar h-full w-1 rounded-full bg-primary-foreground"
                      style={{ animationDelay: `${bar * 0.12}s` }}
                    />
                  ))}
                </span>
              ) : (
                <Mic className="size-6" />
              )}
            </button>
          )}
        </div>
        <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
          <p
            key={current?.code}
            lang={current?.code.slice(0, 2)}
            data-testid="hold-hint"
            className={`truncate pl-11 text-center text-xs text-muted-foreground ${hint.playing && !holding ? "ticker-fade" : ""}`}
          >
            {holding ? "Release to send" : current?.text}
          </p>
          <button
            type="button"
            aria-label={hint.playing ? "Pause hints" : "Play hints"}
            onClick={hint.toggle}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary"
          >
            {hint.playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
