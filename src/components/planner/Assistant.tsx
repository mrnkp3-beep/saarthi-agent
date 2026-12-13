import { Link } from "@tanstack/react-router";
import { Pause, Play, Plus, Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";
import { usePlanner } from "./PlannerProvider";
import { RecentChats } from "./RecentChats";
import { IntakeReply } from "./IntakeReply";
import { intakeQuestion, questionStep } from "@/lib/planner/intake";
import { IntakeChips } from "./IntakeChips";
import { EmailSignIn } from "./YouSheet";
import { pitches } from "@/lib/planner/languages";
import { useRotation } from "@/lib/planner/use-rotation";

/** Saarthi's one introduction, shown in one language at a time. */
function Pitch() {
  const { index, playing, toggle } = useRotation(pitches.length, 4000);
  const pitch = pitches[index];
  return (
    <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <p
        key={pitch?.code}
        lang={pitch?.code === "od-IN" ? "or" : pitch?.code.slice(0, 2)}
        data-testid="pitch"
        className={`min-h-28 text-lg leading-relaxed text-muted-foreground ${playing ? "ticker-fade" : ""}`}
      >
        {pitch?.text}
      </p>
      <button
        type="button"
        aria-label={playing ? "Pause languages" : "Play languages"}
        onClick={toggle}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary"
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
      </button>
    </div>
  );
}
/** Saarthi speaks first: the destination question with tap answers, before anything is typed. */
function Opening() {
  const planner = usePlanner();
  return (
    <section
      aria-label="Saarthi asks"
      className="mt-5 rounded-2xl border border-primary/20 bg-card p-5 shadow-soft"
    >
      <p className="font-display text-2xl leading-snug font-semibold" data-testid="opening">
        {intakeQuestion("destination", "", planner.language)}
      </p>
      {!planner.preferred && (
        <p lang="hi" className="mt-1 text-lg text-muted-foreground">
          {intakeQuestion("destination", "", "hi-IN")}
        </p>
      )}
      <div className="mt-4">
        <IntakeChips step="destination" />
      </div>
    </section>
  );
}
export function Assistant() {
  const planner = usePlanner();
  const started = planner.chat.length > 0 || planner.itinerary.days.length > 0;
  const lastMessage = planner.chat.at(-1);
  const question = lastMessage?.role === "assistant" ? lastMessage.text : "";
  const intake = questionStep(question);
  const end = useRef<HTMLDivElement>(null);
  const count = planner.chat.length;
  // Each new message brings the latest question and its tap answers into view above the message bar.
  useEffect(() => {
    if (count) end.current?.scrollIntoView({ block: "end" });
  }, [count, planner.pending]);
  useEffect(() => {
    if (!started) window.scrollTo(0, 0);
  }, [started]);
  const spoke = planner.chat.some((entry) => entry.role === "user");
  const meta = planner.user?.user_metadata;
  const saved: unknown = meta?.["full_name"] ?? meta?.["name"];
  const name = typeof saved === "string" ? (saved.trim().split(/\s+/)[0] ?? "") : "";
  return (
    <>
      {!started ? (
        <div className="pt-8">
          <h1 className="font-display text-5xl font-semibold tracking-tight">
            Hi {name || "there"},
          </h1>
          <Pitch />
          <Opening />
          <RecentChats />
        </div>
      ) : (
        <div className="space-y-5 pt-5">
          <p className="truncate text-xs font-semibold tracking-[0.16em] text-primary uppercase">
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
                {planner.streaming
                  ? "Saarthi is replying…"
                  : lastMessage?.role === "user"
                    ? "Thinking through your trip…"
                    : "Listening to your voice note…"}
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
          {planner.itinerary.days.length > 0 && planner.ready && !planner.user && planner.nudge && (
            <EmailSignIn
              title={`Save your ${planner.itinerary.title} plan?`}
              text="Sign in with an email link to open it anytime, on any device. Until then it is kept on this phone."
              onSkip={planner.dismissNudge}
            />
          )}
          {(spoke || planner.itinerary.days.length > 0) && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={planner.newTrip}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-primary/30 bg-card px-5 text-sm font-semibold text-primary"
              >
                <Plus className="size-4" />
                New trip
              </button>
            </div>
          )}
          <div ref={end} className="scroll-mb-56" />
        </div>
      )}
    </>
  );
}
