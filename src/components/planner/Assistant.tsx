import { Link } from "@tanstack/react-router";
import { Lightbulb, RefreshCw, Send, Sparkles } from "lucide-react";
import { useState } from "react";
import { usePlanner } from "./PlannerProvider";
import { MultilingualWelcome } from "./MultilingualWelcome";
import { IntakeReply } from "./IntakeReply";
import { questionStep } from "@/lib/planner/intake";
const prompts = [
  "A budget trip to Goa",
  "30 हज़ार में कूर्ग की चार दिन की यात्रा",
  "શાંત વીકએન્ડ માટે ક્યાં જવું જોઈએ?",
  "Chikmagalur or Coorg in December?",
  "Somewhere for New Year that isn't crowded",
  "Three days in Udaipur without rushing",
  "A slow week in Pondicherry",
  "Two days on the backwaters in Alleppey",
  "Gokarna or Goa for beaches?",
  "A long weekend in Chikmagalur",
];
export function Assistant() {
  const planner = usePlanner();
  const [offset, setOffset] = useState(0);
  const started = planner.chat.length > 0;
  const lastMessage = planner.chat.at(-1);
  const question = lastMessage?.role === "assistant" ? lastMessage.text : "";
  const intake = questionStep(question);
  return (
    <>
      {!started ? (
        <div className="pt-8">
          <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-primary uppercase">
            A little wanderlust. A lot of possibility.
          </p>
          <h1 className="font-display text-5xl font-semibold tracking-tight">Hi there!</h1>
          <MultilingualWelcome />
          <div className="mt-10 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">Explore more</h2>
            <button
              type="button"
              aria-label="Show other suggestions"
              onClick={() => setOffset((value) => (value + 5) % prompts.length)}
              className="inline-flex size-9 items-center justify-center rounded-full bg-secondary hover:bg-accent"
            >
              <RefreshCw className="size-4" />
            </button>
          </div>
          <ul className="mt-4 space-y-3">
            {prompts.slice(offset, offset + 5).map((prompt) => (
              <li key={prompt}>
                <button
                  type="button"
                  onClick={() => planner.send(prompt)}
                  className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card px-4 py-4 text-left shadow-soft hover:shadow-lift"
                >
                  <Lightbulb className="size-5 text-primary" />
                  <span className="text-base">{prompt}</span>
                  <Send className="size-4 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex items-start gap-3 text-xs leading-relaxed text-muted-foreground">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
            <p>
              Start with a destination. I'll ask about your dates and budget, one question at a
              time, before shaping your itinerary.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-5 pt-5">
          <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
            Your conversation
          </p>
          {planner.chat.map((chat) => (
            <div key={chat.id} className={chat.role === "user" ? "flex justify-end" : ""}>
              <p
                className={
                  chat.role === "user"
                    ? "max-w-[85%] rounded-2xl rounded-br-md bg-bubble px-4 py-3 text-bubble-foreground"
                    : chat.role === "notice"
                      ? "rounded-2xl border border-border bg-secondary p-4 text-sm text-muted-foreground"
                      : "whitespace-pre-line text-base leading-relaxed"
                }
              >
                {chat.text}
                {chat.role === "assistant" && (
                  <button
                    type="button"
                    aria-label="Read reply aloud"
                    className="ml-2 text-xs font-semibold text-primary"
                    onClick={() => planner.readAloud(chat.text)}
                  >
                    Listen
                  </button>
                )}
              </p>
            </div>
          ))}
          {intake && !planner.pending && !planner.itinerary.days.length && (
            <IntakeReply key={intake} step={intake} />
          )}
          {planner.pending && (
            <div role="status" className="rounded-2xl bg-secondary/60 px-4 py-3">
              <p className="mb-1 flex items-center gap-2 text-xs text-primary">
                <Sparkles className="size-3.5 animate-pulse" />
                {planner.streaming ? "Safar is replying…" : "Thinking through your trip…"}
              </p>
              {planner.streaming && (
                <p className="text-base leading-relaxed">{planner.streaming}</p>
              )}
            </div>
          )}
          {planner.itinerary.days.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <p className="text-xs font-semibold tracking-[0.15em] text-primary uppercase">
                Your trip plan is ready
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold">
                {planner.itinerary.title}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {planner.itinerary.days.length} days · {planner.itinerary.travellers} travellers
                {planner.itinerary.startDate ? ` · ${planner.itinerary.startDate}` : ""}
              </p>
              <Link
                to="/trip"
                className="mt-4 flex min-h-12 items-center justify-center rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
              >
                View itinerary
              </Link>
              <p className="mt-3 text-xs text-muted-foreground">
                Keep chatting to change your plan. Explore details and booking options in your
                itinerary.
              </p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
