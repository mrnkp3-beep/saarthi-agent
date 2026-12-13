import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, MessageCircle } from "lucide-react";
import { Suspense } from "react";
import { recentThreads, threadTitle, type Thread } from "@/lib/planner/threads";
import { listTrips } from "@/lib/planner/trips.functions";
import { usePlanner } from "./PlannerProvider";

/** Earlier conversations on the Plan landing; opening one brings back its own chat and plan. */
export function RecentChats() {
  const planner = usePlanner();
  const session = recentThreads(planner.threads, planner.guestTrips, planner.tripId);
  return (
    <section aria-label="Recent chats" className="mt-8">
      <h2 className="font-display text-2xl font-semibold">Recent chats</h2>
      {planner.user ? (
        <Suspense fallback={<ChatList threads={session} />}>
          <SavedChats />
        </Suspense>
      ) : (
        <ChatList threads={session} />
      )}
    </section>
  );
}

function SavedChats() {
  const planner = usePlanner();
  const list = useServerFn(listTrips);
  const { data } = useSuspenseQuery({
    queryKey: ["trips", planner.user?.id],
    queryFn: () => list(),
  });
  return <ChatList threads={recentThreads(planner.threads, data, planner.tripId)} />;
}

function ChatList({ threads }: { threads: Thread[] }) {
  const planner = usePlanner();
  if (!threads.length)
    return (
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Your chats will appear here.
      </p>
    );
  return (
    <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      {threads.slice(0, 8).map((thread) => {
        const messages = thread.chat.filter((entry) => entry.role !== "notice");
        const days = thread.itinerary.days.length;
        return (
          <li key={thread.id}>
            <button
              type="button"
              onClick={() => planner.openTrip(thread)}
              className="grid min-h-16 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left hover:bg-secondary"
            >
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                <MessageCircle className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-base font-semibold">
                  {threadTitle(thread)}
                </span>
                <span className="block truncate text-sm text-muted-foreground">
                  {days ? `${days} days · ` : ""}
                  {messages.length} {messages.length === 1 ? "message" : "messages"}
                  {messages.at(-1) ? ` · ${messages.at(-1)?.text ?? ""}` : ""}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
