import { CalendarDays, Wallet } from "lucide-react";
import { useState } from "react";
import { usePlanner } from "./PlannerProvider";
import type { IntakeStep } from "@/lib/planner/intake";
import { isChipStep } from "@/lib/planner/intake-chips";
import { IntakeChips } from "./IntakeChips";

export function IntakeReply({ step }: { step: IntakeStep }) {
  if (isChipStep(step)) return <IntakeChips step={step} />;
  return <DetailReply step={step} />;
}

function DetailReply({ step }: { step: IntakeStep }) {
  const planner = usePlanner();
  const [budget, setBudget] = useState("");
  return (
    <div className="rounded-2xl border border-primary/20 bg-card p-5 shadow-soft">
      <p className="mb-3 flex items-center gap-2 text-sm font-medium text-primary">
        {step === "dates" ? <CalendarDays className="size-4" /> : <Wallet className="size-4" />}
        {step === "dates" ? "Your travel timing" : "Your trip budget"}
      </p>
      {step === "dates" ? (
        <div>
          <label htmlFor="intake-date" className="text-sm">
            Choose your departure date
          </label>
          <input
            id="intake-date"
            type="date"
            disabled={planner.pending}
            onChange={(event) => {
              if (event.target.value) planner.send(`I'd like to travel on ${event.target.value}.`);
            }}
            className="mt-2 block w-full rounded-xl border border-border bg-background px-4 py-3 text-sm"
          />
          <button
            type="button"
            disabled={planner.pending}
            onClick={() => planner.send("My dates are flexible.")}
            className="mt-3 rounded-full border border-border px-4 py-2 text-sm hover:bg-accent disabled:opacity-50"
          >
            My dates are flexible
          </button>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (budget.trim()) planner.send(`My total trip budget is INR ${budget}.`);
          }}
        >
          <label htmlFor="intake-budget" className="text-sm">
            Total trip budget in rupees
          </label>
          <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <input
              id="intake-budget"
              type="number"
              min="1"
              required
              placeholder="e.g. 30000"
              value={budget}
              onChange={(event) => setBudget(event.target.value)}
              className="min-w-0 rounded-xl border border-border bg-background px-4 py-3 text-sm"
            />
            <button
              type="submit"
              disabled={planner.pending}
              className="rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              Continue
            </button>
          </div>
          <button
            type="button"
            disabled={planner.pending}
            onClick={() => planner.send("My budget is flexible.")}
            className="mt-3 rounded-full border border-border px-4 py-2 text-sm hover:bg-accent disabled:opacity-50"
          >
            My budget is flexible
          </button>
        </form>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Or tell me in the conversation. I'll ask one thing at a time.
      </p>
    </div>
  );
}
