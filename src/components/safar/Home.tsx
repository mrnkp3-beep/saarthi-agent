import { Lightbulb, RefreshCw, Send } from "lucide-react";
import { useState } from "react";

import { useSafar } from "@/lib/safar-context";

const PROMPTS = [
  "A budget trip to Goa",
  "Four days in Coorg under 30k",
  "Where should I go for a quiet weekend?",
  "Chikmagalur or Coorg in December?",
  "Somewhere for New Year that isn't crowded",
  "Three days in Udaipur without rushing",
  "A slow week in Pondicherry",
  "Two days on the backwaters in Alleppey",
  "Gokarna or Goa for beaches?",
  "A long weekend in Chikmagalur",
];
const SHOWN = 5;

export function Home() {
  const { send, pending } = useSafar();
  const [offset, setOffset] = useState(0);
  const prompts = PROMPTS.slice(offset, offset + SHOWN);

  return (
    <div className="pt-6">
      <h1 className="font-display text-5xl font-bold tracking-tight">Hi there!</h1>
      <p className="mt-3 max-w-md text-base text-muted-foreground">
        Tell me where in India you'd like to go, or hold the button below and say it.
      </p>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="font-display text-2xl font-semibold">Explore more</h2>
        <button
          type="button"
          aria-label="Show other suggestions"
          onClick={() => setOffset((value) => (value + SHOWN) % PROMPTS.length)}
          className="inline-flex size-10 items-center justify-center rounded-full bg-secondary text-foreground transition-colors hover:bg-accent"
        >
          <RefreshCw className="size-4" />
        </button>
      </div>

      <ul className="mt-4 space-y-3">
        {prompts.map((prompt) => (
          <li key={prompt}>
            <button
              type="button"
              disabled={pending}
              onClick={() => send(prompt)}
              className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card px-4 py-4 text-left shadow-soft transition-shadow hover:shadow-lift disabled:opacity-60"
            >
              <Lightbulb className="size-5 shrink-0 text-primary" />
              <span className="text-[1.05rem] leading-snug">{prompt}</span>
              <Send className="size-5 shrink-0 text-foreground/70" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
