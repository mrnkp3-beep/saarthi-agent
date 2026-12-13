import { Check, LogOut, Mail, Phone, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cityNames } from "@/lib/planner/cities";
import { languages } from "@/lib/planner/languages";
import { saveHomeCity, useHomeCity } from "@/lib/planner/preference";
import { helpline } from "@/lib/planner/support";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { usePlanner } from "./PlannerProvider";

/** The one sign-in form: an email link, no password. `path` is where the link lands; `onSkip` adds a way to carry on as a guest. */
export function EmailSignIn({
  title = "A home for your trips",
  text = "Sign in with an email link to save your plans. No password, no fuss.",
  path = "",
  onSkip,
}: {
  title?: string;
  text?: string;
  path?: string;
  onSkip?: () => void;
}) {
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
            options: { emailRedirectTo: `${window.location.origin}${path}` },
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
        <Mail className="size-4 shrink-0 text-primary" />
        {title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {text}
      </p>
      {sent ? (
        <p role="status" className="mt-4 flex items-center gap-2 text-sm text-primary">
          <Check className="size-4" />
          Check your inbox for your sign-in link. Open it on this phone.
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
      {onSkip && !sent && (
        <button
          type="button"
          onClick={onSkip}
          className="mt-2 min-h-11 w-full rounded-full text-sm font-semibold text-muted-foreground"
        >
          Continue as guest
        </button>
      )}
    </form>
  );
}

export function YouSheet() {
  const planner = usePlanner();
  const [open, setOpen] = useState(false);
  const home = useHomeCity();
  const row = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3";
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-semibold"
      >
        <UserRound className="size-4 text-primary" />
        You
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[85vh] max-w-2xl overflow-auto rounded-t-3xl"
        >
          <SheetHeader>
            <SheetTitle className="font-display text-2xl">You</SheetTitle>
            <SheetDescription>
              {planner.user
                ? `Signed in as ${planner.user.email ?? "your account"}. Your trips are saved.`
                : "You are browsing as a guest. You can plan freely without signing in."}
            </SheetDescription>
          </SheetHeader>
          <div className="mt-2 divide-y divide-border px-4 pb-6">
            <label className={row}>
              <span className="text-sm font-semibold">Language</span>
              <select
                value={planner.language}
                onChange={(event) => {
                  const found = languages.find((entry) => entry.code === event.target.value);
                  if (found) planner.setLanguage(found.code);
                }}
                className="min-h-11 rounded-xl border border-border bg-card px-3 text-sm"
              >
                {languages.map((entry) => (
                  <option key={entry.code} value={entry.code}>
                    {entry.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={row}>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">Home city</span>
                <span className="block text-xs text-muted-foreground">
                  Offered first when Saarthi asks where you start from
                </span>
              </span>
              <select
                aria-label="Home city"
                value={home}
                onChange={(event) => saveHomeCity(event.target.value)}
                className="min-h-11 max-w-40 rounded-xl border border-border bg-card px-3 text-sm"
              >
                <option value="">Not set</option>
                {cityNames.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>
            <div className={row}>
              <span className="text-sm font-semibold">Spoken replies</span>
              <button
                type="button"
                aria-pressed={planner.audioEnabled}
                onClick={() => planner.setAudioEnabled(!planner.audioEnabled)}
                className={`min-h-11 rounded-full px-5 text-sm font-semibold ${planner.audioEnabled ? "bg-primary text-primary-foreground" : "border border-border bg-card"}`}
              >
                {planner.audioEnabled ? "On" : "Off"}
              </button>
            </div>
            <div className={row}>
              <span className="text-sm font-semibold">Helpline</span>
              <a
                href={helpline.href}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/30 px-4 text-sm font-semibold text-primary"
              >
                <Phone className="size-4" />
                {helpline.label}
              </a>
            </div>
            <div className="pt-4">
              {planner.user ? (
                <button
                  type="button"
                  onClick={() => {
                    supabase.auth.signOut().catch(() => toast("Couldn't sign out. Try again."));
                  }}
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground"
                >
                  <LogOut className="size-4" />
                  Sign out
                </button>
              ) : (
                <EmailSignIn />
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
