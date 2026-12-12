import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Compass, ArrowUpRight, Plus, Sparkles, Mail, Check, LogOut } from "lucide-react";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { listTrips } from "@/lib/planner/trips.functions";
import { usePlanner } from "./PlannerProvider";
import { MultilingualWelcome } from "./MultilingualWelcome";

export function EmailSignIn() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
          const { error } = await supabase.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: window.location.origin },
          });
          if (error) toast(error.message);
          else setSent(true);
        } catch {
          toast("The sign-in email couldn't be sent. Try again.");
        } finally {
          setBusy(false);
        }
      }}
      className="rounded-2xl border border-border bg-card p-5 shadow-soft"
    >
      <h3 className="flex items-center gap-2 font-display text-xl">
        <Mail className="size-4 text-primary" />A home for your trips
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Sign in with an email link to save your plans. No password, no fuss.
      </p>
      {sent ? (
        <p role="status" className="mt-4 flex items-center gap-2 text-sm text-primary">
          <Check className="size-4" />
          Check your inbox for your sign-in link.
        </p>
      ) : (
        <div className="mt-4 flex gap-2">
          <input
            aria-label="Email address"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-3 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send link"}
          </button>
        </div>
      )}
    </form>
  );
}
export function MyTrips() {
  const planner = usePlanner();
  const navigate = useNavigate();
  const newTrip = () => {
    planner.newTrip();
    navigate({ to: "/assistant" }).catch(() => toast("Couldn't start a new trip."));
  };
  return (
    <div className="pt-8">
      <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
        Journeys, not just destinations
      </p>
      <div className="mt-3 flex items-center justify-between">
        <h1 className="font-display text-4xl font-semibold">My Trips</h1>
        <button
          type="button"
          onClick={newTrip}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="size-4" />
          New Trip
        </button>
      </div>
      <p className="mt-3 text-base text-muted-foreground">
        A place for all the places you're going.
      </p>
      <MultilingualWelcome />
      <button
        type="button"
        onClick={() =>
          navigate({ to: "/assistant" }).catch(() => toast("Couldn't open the assistant."))
        }
        className="mt-7 grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border border-primary/20 bg-accent p-5 text-left"
      >
        <span className="inline-flex size-11 items-center justify-center rounded-full bg-card text-primary">
          <Sparkles className="size-5" />
        </span>
        <span>
          <span className="block font-display text-xl font-semibold">Where to next?</span>
          <span className="mt-1 block text-sm text-muted-foreground">
            Talk it through with Safar.
          </span>
        </span>
        <ArrowUpRight className="size-5 text-primary" />
      </button>
      {planner.itinerary.days.length > 0 && (
        <div className="mt-7 rounded-2xl border border-border bg-card p-5 shadow-soft">
          <p className="text-xs tracking-wider text-primary uppercase">Your open trip</p>
          <h2 className="mt-2 font-display text-2xl">{planner.itinerary.title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {planner.itinerary.days.length} days · {planner.itinerary.travellers} travellers
            {planner.saved ? " · Saved" : " · Not saved yet"}
          </p>
          <Link
            to="/trip"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"
          >
            View itinerary
            <ArrowUpRight className="size-4" />
          </Link>
          {planner.user && !planner.saved && (
            <button
              type="button"
              onClick={planner.save}
              className="ml-5 text-sm font-semibold text-primary"
            >
              Save trip
            </button>
          )}
        </div>
      )}
      {planner.user ? (
        <div className="mt-8">
          <Suspense
            fallback={
              <p role="status" className="text-sm text-muted-foreground">
                Opening your travel journal…
              </p>
            }
          >
            <SavedTrips />
          </Suspense>
          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
            }}
            className="mt-8 inline-flex items-center gap-2 text-xs text-muted-foreground"
          >
            <LogOut className="size-3.5" />
            Sign out
          </button>
        </div>
      ) : (
        <>
          <div className="my-10 text-center">
            <Compass className="mx-auto size-12 text-primary/50" />
            <h2 className="mt-4 font-display text-2xl">The world is waiting.</h2>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Start with a place, a feeling, or just a free weekend. We'll help with the rest.
            </p>
          </div>
          <EmailSignIn />
        </>
      )}
    </div>
  );
}
function SavedTrips() {
  const planner = usePlanner();
  const navigate = useNavigate();
  const list = useServerFn(listTrips);
  const { data } = useSuspenseQuery({
    queryKey: ["trips", planner.user?.id],
    queryFn: () => list(),
  });
  return (
    <>
      <h2 className="mb-4 font-display text-2xl font-semibold">Your travel journal</h2>
      {!data.length && (
        <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
          No saved trips yet. Your plans will appear here.
        </p>
      )}
      <div className="space-y-3">
        {data.map((trip) => (
          <button
            type="button"
            key={trip.id}
            onClick={() => {
              planner.openTrip(trip);
              navigate({ to: "/trip" }).catch(() => toast("Couldn't open that trip."));
            }}
            className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-5 text-left shadow-soft hover:shadow-lift"
          >
            <span>
              <span className="block font-display text-xl font-semibold">
                {trip.itinerary.title}
              </span>
              <span className="mt-2 block text-xs text-muted-foreground">
                {trip.itinerary.days.length} days · {trip.itinerary.travellers} travellers
                {trip.itinerary.startDate ? ` · ${trip.itinerary.startDate}` : ""}
              </span>
            </span>
            <ArrowUpRight className="size-5 text-primary" />
          </button>
        ))}
      </div>
    </>
  );
}
