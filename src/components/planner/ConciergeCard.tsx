import { useNavigate } from "@tanstack/react-router";
import { BellRing, Square, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  conciergeCard,
  conciergeCopy,
  currentStage,
  stages,
  type Stage,
} from "@/lib/planner/concierge";
import type { Itinerary } from "@/lib/planner/itinerary";
import { bookingCopy } from "@/lib/planner/languages";
import { usePlanner } from "./PlannerProvider";

/** Shows advice for the open trip, or for `trip` when Companion is helping with one kept on the phone or in the account. */
export function ConciergeCard({
  trip,
  onAsk,
}: {
  trip?: Itinerary;
  onAsk?: (prompt: string) => void;
}) {
  const planner = usePlanner();
  const navigate = useNavigate();
  const [today, setToday] = useState("");
  const [picked, setPicked] = useState<Stage | null>(null);
  // Only speech this card started turns Listen into Stop; a reply being spoken is replaced.
  const [listening, setListening] = useState(false);
  useEffect(() => {
    const now = new Date();
    setToday(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`,
    );
  }, []);
  const itinerary = trip ?? planner.itinerary;
  const language = itinerary.language ?? planner.language;
  if (!itinerary.days.length) return null;
  const copy = conciergeCopy(language);
  const stage = picked ?? currentStage(itinerary, today);
  const card = conciergeCard(itinerary, stage, today);
  const playing = listening && planner.speaking;
  const listen = () => {
    setListening(!playing);
    if (playing) planner.stopSpeaking();
    else planner.readAloud(`${card.title}. ${card.message}`);
  };
  const ask = (prompt: string) => {
    setListening(false);
    if (onAsk) {
      onAsk(prompt);
      return;
    }
    planner.send(prompt);
    void navigate({ to: "/" });
  };
  return (
    <section
      aria-label={copy.heading}
      data-testid="concierge"
      className="rounded-2xl border border-primary/30 bg-accent p-4 shadow-soft"
    >
      <p className="flex items-center gap-2 text-xs font-semibold text-primary">
        <BellRing className="size-4 shrink-0" />
        {copy.heading} · {card.label}
      </p>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-xl leading-snug font-semibold">{card.title}</h2>
          <p className="mt-1 text-base leading-relaxed">{card.message}</p>
          {card.plan && <p className="mt-2 text-sm text-muted-foreground">{card.plan}</p>}
        </div>
        <button
          type="button"
          aria-pressed={playing}
          onClick={listen}
          className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
        >
          {playing ? <Square className="size-4" /> : <Volume2 className="size-5" />}
          {bookingCopy(language).listen}
        </button>
      </div>
      <div className="mt-4 grid gap-2">
        {card.help.map((entry) => (
          <button
            key={entry.label}
            type="button"
            disabled={planner.pending}
            onClick={() => ask(entry.prompt)}
            className="min-h-12 rounded-xl border border-primary/30 bg-card px-4 py-2 text-left text-sm font-semibold disabled:opacity-50"
          >
            {entry.label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-card p-1">
        {stages.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === stage}
            onClick={() => setPicked(value)}
            className={`min-h-10 rounded-full px-2 text-xs leading-tight font-semibold ${value === stage ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            {copy.stage[value]}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">{copy.disclaimer}</p>
    </section>
  );
}
