import { Link } from "@tanstack/react-router";
import {
  BedDouble,
  Lightbulb,
  MapPin,
  Plus,
  RefreshCw,
  Send,
  ThumbsDown,
  ThumbsUp,
  TrainFront,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PLACES } from "@/data/places";
import type { TurnResult } from "@/lib/planner/itinerary";
import { usePlanner } from "./PlannerProvider";
import { ItineraryView } from "./ItineraryView";
import { MultilingualWelcome } from "./MultilingualWelcome";
import { BookingPanel } from "./BookingPanel";
import { IntakeReply } from "./IntakeReply";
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
  const [other, setOther] = useState(false);
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const started = planner.chat.length > 0;
  const lastMessage = planner.chat.at(-1);
  const question = lastMessage?.role === "assistant" ? lastMessage.text : "";
  const intake = /When would you like to travel|कब यात्रा|ક્યારે મુસાફરી/.test(question)
    ? "dates"
    : /budget for this trip|यात्रा का बजट|મુસાફરીનું બજેટ/.test(question) ? "budget" : null;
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
              Start with a destination. I'll ask about your dates and budget, one question at a time, before shaping your itinerary.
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
                {chat.role === "assistant" && <button type="button" aria-label="Read reply aloud" className="ml-2 text-xs font-semibold text-primary" onClick={() => planner.readAloud(chat.text)}>Listen</button>}
              </p>
            </div>
          ))}
          {intake && !planner.pending && !planner.itinerary.days.length && <IntakeReply key={intake} step={intake} />}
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
          {planner.suggestions && <Suggestions result={planner.suggestions} />}
          {planner.itinerary.days.length > 0 && <BookingPanel />}
          {planner.itinerary.days.length > 0 && (
            <>
              <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                <p className="text-xs tracking-[0.15em] text-primary uppercase">
                  Ready for a little adventure
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold">
                  {planner.itinerary.title}
                </h2>
                <div className="mt-4 flex items-center gap-2">
                  <Link
                    to="/trip"
                    className="flex-1 rounded-full bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground"
                  >
                    View itinerary
                  </Link>
                  <button
                    type="button"
                    aria-label="Helpful plan"
                    aria-pressed={vote === "up"}
                    onClick={() => setVote(vote === "up" ? null : "up")}
                    className={`inline-flex size-10 items-center justify-center rounded-full ${vote === "up" ? "bg-accent text-primary" : "hover:bg-secondary"}`}
                  >
                    <ThumbsUp className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Unhelpful plan"
                    aria-pressed={vote === "down"}
                    onClick={() => {
                      setVote(vote === "down" ? null : "down");
                      toast("Tell me what you'd change, and I'll adjust this plan.");
                    }}
                    className={`inline-flex size-10 items-center justify-center rounded-full ${vote === "down" ? "bg-accent text-primary" : "hover:bg-secondary"}`}
                  >
                    <ThumbsDown className="size-4" />
                  </button>
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  Planned with AI · check details before travelling
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium">
                  Would you like me to adjust the number of days?
                </h3>
                <div className="mt-3 flex gap-2">
                  {[2, 4, 5].map((days) => (
                    <button
                      type="button"
                      key={days}
                      onClick={() =>
                        planner.send(
                          `Adjust this trip to ${days} days. Patch the existing itinerary.`,
                        )
                      }
                      className="rounded-full border border-border bg-card px-4 py-2 text-sm hover:bg-accent"
                    >
                      {days}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setOther(!other)}
                    className="rounded-full border border-border bg-card px-4 py-2 text-sm hover:bg-accent"
                  >
                    Other
                  </button>
                </div>
                {other && (
                  <input
                    type="number"
                    min="2"
                    max="7"
                    aria-label="Number of days"
                    placeholder="2 to 7 days; press Enter"
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && event.currentTarget.value) {
                        planner.send(`Adjust this trip to ${event.currentTarget.value} days.`);
                        setOther(false);
                      }
                    }}
                    className="mt-3 rounded-xl border border-border bg-card p-3 text-sm"
                  />
                )}
              </div>
              <div>
                <label htmlFor="departure-question" className="text-sm font-medium">
                  When do you plan to leave?
                </label>
                <input
                  id="departure-question"
                  type="date"
                  value={planner.itinerary.startDate}
                  onChange={(event) =>
                    planner.change(
                      [{ op: "set_details", changes: { startDate: event.target.value } }],
                      "Departure date set. Trip dates updated.",
                    )
                  }
                  className="mt-3 block rounded-xl border border-border bg-card px-4 py-3 text-sm"
                />
              </div>
              <div className="border-t border-border pt-7">
                <ItineraryView compact />
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
function Suggestions({ result }: { result: TurnResult }) {
  const planner = usePlanner();
  const card = "rounded-2xl border border-border bg-card p-4 shadow-soft";
  return (
    <>
      {result.highlights.length > 0 && (
        <div>
          <h2 className="mb-3 font-display text-2xl font-semibold">Local highlights</h2>
          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
            {result.highlights.map((spot) => {
              const photo = PLACES.find(
                (place) =>
                  place.name.toLowerCase().includes(spot.title.toLowerCase()) ||
                  spot.title.toLowerCase().includes(place.name.toLowerCase()),
              )?.image;
              const isSaved = planner.itinerary.toBePlanned.some(
                (item) => item.title === spot.title,
              );
              return (
                <article
                  key={spot.title}
                  className={`relative w-[80%] shrink-0 snap-start overflow-hidden rounded-2xl ${photo ? "aspect-[4/3] bg-scrim text-on-image" : "border border-border bg-card p-5"}`}
                >
                  {photo && (
                    <>
                      <img
                        src={photo}
                        alt={spot.title}
                        width={800}
                        height={600}
                        loading="lazy"
                        className="absolute inset-0 size-full object-cover"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-scrim via-scrim/20 to-transparent" />
                    </>
                  )}
                  <div className={photo ? "absolute inset-x-0 bottom-0 p-5" : ""}>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                      <div>
                        <h3 className="font-display text-2xl font-semibold">{spot.title}</h3>
                        <p className="mt-1 flex items-center gap-1 text-xs opacity-80">
                          <MapPin className="size-3.5" />
                          {spot.place}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Save ${spot.title}`}
                        disabled={isSaved}
                        onClick={() =>
                          planner.change(
                            [
                              {
                                op: "move_to_planned",
                                item: {
                                  id: crypto.randomUUID(),
                                  title: spot.title,
                                  place: spot.place,
                                  note: spot.note,
                                  time: "",
                                  durationMin: 0,
                                  status: "idea",
                                },
                              },
                            ],
                            `${spot.title} saved to To be planned.`,
                          )
                        }
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-foreground disabled:opacity-50"
                      >
                        <Plus className="size-5" />
                      </button>
                    </div>
                    {!photo && <p className="mt-3 text-sm text-muted-foreground">{spot.note}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
      {!!result.transport.length && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-semibold">
            <TrainFront className="size-5 text-primary" />
            Transport Suggestions
          </h2>
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            <div className="hidden grid-cols-3 gap-4 border-b border-border bg-secondary px-4 py-3 text-xs font-semibold sm:grid">
              <span>Route</span>
              <span>City transfers</span>
              <span>Recommendation</span>
            </div>
            {result.transport.map((row) => (
              <div
                key={row.route}
                className="grid gap-3 border-b border-border p-4 text-sm last:border-0 sm:grid-cols-3"
              >
                <p className="font-semibold">{row.route}</p>
                <p className="text-muted-foreground">
                  <span className="mb-1 block text-[10px] font-semibold tracking-wider uppercase sm:hidden">
                    City transfers
                  </span>
                  {row.transfers}
                </p>
                <p className="text-muted-foreground">
                  <span className="mb-1 block text-[10px] font-semibold tracking-wider uppercase sm:hidden">
                    Recommendation
                  </span>
                  {row.recommendation}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
      {!!result.stays.length && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-semibold">
            <BedDouble className="size-5 text-primary" />
            Stay Suggestions
          </h2>
          <div className={card}>
            {result.stays.map((stay) => (
              <div key={stay.area} className="border-b border-border py-3 first:pt-0 last:border-0">
                <p className="text-sm font-semibold">{stay.area}</p>
                <p className="mt-1 text-sm text-muted-foreground">{stay.reason}</p>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                planner.send(
                  "Find accommodation area options for the entire itinerary. Give search suggestions only, no bookings or invented availability.",
                )
              }
              className="mt-3 w-full rounded-full border border-primary/30 px-4 py-3 text-sm font-semibold text-primary hover:bg-accent"
            >
              Find accommodation for the entire itinerary
            </button>
          </div>
        </section>
      )}
      {!!result.tips.length && (
        <section>
          <h2 className="mb-3 font-display text-2xl font-semibold">Travel Tips</h2>
          <ul className={`${card} space-y-3`}>
            {result.tips.map((tip) => (
              <li key={tip} className="flex items-start gap-2 text-sm text-muted-foreground">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
                {tip}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-[11px] text-muted-foreground">
        {result.searchStatus === "verified"
          ? "Grounded in current search results. Still confirm details before travelling."
          : "Live search isn't connected. Suggestions and times are unverified estimates."}
        {result.sources.map((source) => (
          <a
            key={source.url}
            href={source.url}
            target="_blank"
            rel="noreferrer"
            className="ml-2 underline"
          >
            {source.title}
          </a>
        ))}
      </p>
    </>
  );
}
