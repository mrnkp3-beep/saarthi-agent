import { ArrowUp, History, BedDouble, Camera, Keyboard, Mic, Plus, VolumeX } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { languages } from "@/lib/planner/languages";
import { useVoice } from "@/lib/planner/use-voice";
import { usePlanner } from "./PlannerProvider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

export function Composer() {
  const planner = usePlanner();
  const navigate = useNavigate();
  const voice = useVoice();
  const [keyboard, setKeyboard] = useState(false);
  const [draft, setDraft] = useState("");
  const [history, setHistory] = useState(false);
  const submit = (text: string) => {
    if (!text.trim()) return;
    planner.send(text);
    setDraft("");
    navigate({ to: "/" }).catch(() => toast("Couldn't open the assistant."));
  };
  const chip =
    "inline-flex h-9 shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-medium shadow-soft hover:bg-secondary";
  return (
    <>
      <div className="fixed inset-x-0 bottom-[calc(4rem_+_env(safe-area-inset-bottom))] z-30 bg-linear-to-t from-background via-background to-background/0 pt-7">
        <div className="mx-auto max-w-2xl px-4 pb-3">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
            <select aria-label="Reply language" value={planner.language} onChange={(event) => { const found = languages.find((entry) => entry.code === event.target.value); if (found) planner.setLanguage(found.code); }} className="max-w-36 rounded-full border border-border bg-card px-3 py-2">
              {languages.map((entry) => <option key={entry.code} value={entry.code}>{entry.name}</option>)}
            </select>
            <button type="button" aria-pressed={planner.audioEnabled} onClick={() => planner.setAudioEnabled(!planner.audioEnabled)} className="rounded-full border border-border bg-card px-3 py-2">Voice replies {planner.audioEnabled ? "on" : "off"}</button>
            <span role="status" className="text-primary">{planner.speaking ? "Speaking…" : planner.pending ? "Thinking…" : ""}</span>
          </div>
          {voice.words && (
            <p
              className="mb-2 rounded-xl bg-bubble p-3 text-sm text-bubble-foreground"
              aria-live="polite"
            >
              {voice.words}
            </p>
          )}
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-3">
            <button type="button" className={chip} onClick={() => setHistory(true)}>
              <History className="size-3.5" />
              Chat history
            </button>
            <button
              type="button"
              className={chip}
              onClick={() =>
                planner.itinerary.days.length
                  ? submit(
                      "Compare areas to stay for this itinerary. Suggest accommodation search options, not bookings.",
                    )
                  : toast("Plan a trip first, then we can compare areas to stay.")
              }
            >
              <BedDouble className="size-3.5" />
              Compare hotels
            </button>
            <button
              type="button"
              className={chip}
              onClick={() =>
                toast(
                  "Photo recognition isn't supported by the voice and text assistant yet. Describe the photo instead.",
                )
              }
            >
              <Camera className="size-3.5" />
              Recognise image
            </button>
          </div>
          <div className="flex min-h-16 items-center gap-1 rounded-full border border-border bg-card px-2 shadow-lift">
            <button
              type="button"
              aria-label={keyboard ? "Switch to voice" : "Switch to keyboard"}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-secondary"
              onClick={() => setKeyboard(!keyboard)}
            >
              {keyboard ? <Mic className="size-5" /> : <Keyboard className="size-5" />}
            </button>
            {keyboard ? (
              <form
                className="flex min-w-0 flex-1 items-center gap-1"
                onSubmit={(event) => {
                  event.preventDefault();
                  submit(draft);
                }}
              >
                <input
                  aria-label="Message"
                  placeholder="Tell me about your trip…"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  className="h-12 min-w-0 flex-1 bg-transparent px-2 text-base outline-hidden"
                />
                <button
                  type="submit"
                  aria-label="Send"
                  disabled={!draft.trim()}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
                >
                  <ArrowUp className="size-5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                aria-pressed={voice.listening}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  voice.start();
                }}
                onPointerUp={voice.stop}
                onPointerCancel={voice.stop}
                onKeyDown={(event) => {
                  if ((event.key === " " || event.key === "Enter") && !event.repeat) {
                    event.preventDefault();
                    voice.start();
                  }
                }}
                onKeyUp={(event) => {
                  if (event.key === " " || event.key === "Enter") {
                    event.preventDefault();
                    voice.stop();
                  }
                }}
                onContextMenu={(event) => event.preventDefault()}
                className={`flex h-12 min-w-0 flex-1 touch-none items-center justify-center gap-2 rounded-full font-semibold select-none ${voice.listening ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}
              >
                {voice.listening ? (
                  <span className="flex h-5 items-center gap-1" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((bar) => (
                      <span
                        key={bar}
                        className="voice-bar h-full w-1 rounded-full bg-primary-foreground"
                        style={{ animationDelay: `${bar * 0.12}s` }}
                      />
                    ))}
                  </span>
                ) : (
                  <Mic className="size-5 text-primary" />
                )}
                {voice.listening ? "Listening… release to send" : "Hold to speak"}
              </button>
            )}
            <button
              type="button"
              aria-label="Stop spoken reply"
              onClick={planner.stopSpeaking}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary"
            >
              <VolumeX className="size-4" />
            </button>
            <button
              type="button"
              aria-label="New trip"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-secondary"
              onClick={() => {
                planner.newTrip();
                navigate({ to: "/" }).catch(() => toast("Couldn't open a new trip."));
              }}
            >
              <Plus className="size-5" />
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] tracking-wide text-muted-foreground">
            HOLD, SPEAK, RELEASE. WE'LL TAKE IT FROM THERE.
          </p>
        </div>
      </div>
      <Sheet open={history} onOpenChange={setHistory}>
        <SheetContent side="bottom" className="mx-auto max-w-2xl rounded-t-3xl">
          <SheetHeader>
            <SheetTitle className="font-display text-2xl">Chat history</SheetTitle>
            <SheetDescription>
              The conversation for this trip. Saved trips keep their chats.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4 max-h-[50vh] space-y-3 overflow-auto">
            {planner.chat.length ? (
              planner.chat.map((chat) => (
                <p
                  key={chat.id}
                  className={`rounded-xl p-3 text-sm ${chat.role === "user" ? "bg-bubble" : "bg-secondary"}`}
                >
                  <strong>{chat.role === "user" ? "You" : "Safar"}: </strong>
                  {chat.text}
                </p>
              ))
            ) : (
              <p className="py-6 text-muted-foreground">No conversation yet.</p>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
