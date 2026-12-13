import { Home, LocateFixed } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { nearestCity } from "@/lib/planner/cities";
import { intakeChips, locateLabel, type ChipStep } from "@/lib/planner/intake-chips";
import { useHomeCity } from "@/lib/planner/preference";
import { usePlanner } from "./PlannerProvider";

const chip =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-sm font-medium hover:bg-accent disabled:opacity-50";

/** Tap answers under one of Saarthi's questions; typing or speaking works just as well. */
export function IntakeChips({ step }: { step: ChipStep }) {
  const planner = usePlanner();
  const [locating, setLocating] = useState(false);
  const saved = useHomeCity();
  // The home city chosen in You leads the starting-city answers.
  const home = step === "origin" ? saved : "";
  const locate = () => {
    if (!("geolocation" in navigator)) {
      toast("This phone can't share its location. Please pick or type your city.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        planner.send(nearestCity(position.coords.latitude, position.coords.longitude));
      },
      () => {
        setLocating(false);
        toast("I couldn't read your location. Please pick or type your city.");
      },
      { timeout: 10000, maximumAge: 600000 },
    );
  };
  return (
    <div className="flex flex-wrap gap-2" data-testid={`chips-${step}`}>
      {step === "origin" && (
        <button
          type="button"
          disabled={planner.pending || locating}
          onClick={locate}
          className={`${chip} border-primary/40 text-primary`}
        >
          <LocateFixed className="size-4" />
          {locateLabel(planner.language)}
        </button>
      )}
      {home && (
        <button
          type="button"
          data-testid="home-chip"
          disabled={planner.pending}
          onClick={() => planner.send(home)}
          className={`${chip} border-primary/40 text-primary`}
        >
          <Home className="size-4" />
          {home}
        </button>
      )}
      {intakeChips(step, planner.language)
        .filter((entry) => entry.label !== home)
        .map((entry) => (
        <button
          key={entry.label}
          type="button"
          disabled={planner.pending}
          onClick={() => planner.send(entry.label)}
          className={chip}
        >
          {entry.icon && <span aria-hidden="true">{entry.icon}</span>}
          {entry.label}
        </button>
        ))}
    </div>
  );
}
