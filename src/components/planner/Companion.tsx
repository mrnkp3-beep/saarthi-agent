import { Link, useNavigate } from "@tanstack/react-router";
import { MessageCircleQuestion, Mic, Phone } from "lucide-react";
import { helpline, starterQuestions } from "@/lib/planner/support";
import { ConciergeCard } from "./ConciergeCard";
import { usePlanner } from "./PlannerProvider";

/** Works with or without a trip: the helpline and Safar are always first. */
export function Companion() {
  const planner = usePlanner();
  const navigate = useNavigate();
  const hasTrip = planner.itinerary.days.length > 0;
  return (
    <div className="pt-6">
      <h1 className="font-display text-4xl font-semibold">Companion</h1>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">
        {hasTrip
          ? `Help for ${planner.itinerary.title}, before, during and after the journey.`
          : "Ask anything, even before you book. A person or Safar can help you decide."}
      </p>
      <div className="mt-5 grid gap-3">
        <a
          href={helpline.href}
          className="grid min-h-16 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl bg-primary px-5 py-3 text-primary-foreground shadow-lift"
        >
          <Phone className="size-6 shrink-0" />
          <span className="min-w-0">
            <span className="block text-base font-semibold">Call the helpline</span>
            <span className="block text-sm opacity-90">
              {helpline.label}
            </span>
          </span>
        </a>
        <Link
          to="/"
          className="grid min-h-16 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border border-primary/30 bg-card px-5 py-3 shadow-soft"
        >
          <Mic className="size-6 shrink-0 text-primary" />
          <span className="min-w-0">
            <span className="block text-base font-semibold">Talk to Safar</span>
            <span className="block text-sm text-muted-foreground">
              Speak or type in your language
            </span>
          </span>
        </Link>
      </div>
      <div className="mt-6">
        {hasTrip ? (
          <ConciergeCard />
        ) : (
          <section aria-label="Common questions">
            <h2 className="mb-3 font-display text-2xl font-semibold">Common questions</h2>
            <div className="grid gap-2">
              {starterQuestions(planner.language).map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={planner.pending}
                  onClick={() => {
                    planner.send(question);
                    void navigate({ to: "/" });
                  }}
                  className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left text-base shadow-soft disabled:opacity-50"
                >
                  <MessageCircleQuestion className="size-5 shrink-0 text-primary" />
                  {question}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
