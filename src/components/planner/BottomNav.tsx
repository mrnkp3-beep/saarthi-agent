import { Link, useLocation } from "@tanstack/react-router";
import { LifeBuoy, NotebookText, Sparkles, Ticket } from "lucide-react";
import { tripStatus } from "@/lib/planner/bookings";
import { usePlanner } from "./PlannerProvider";

const tabs = [
  { to: "/", label: "Plan", icon: Sparkles },
  { to: "/itineraries", label: "Itineraries", icon: NotebookText },
  { to: "/my-trips", label: "My Trips", icon: Ticket },
  { to: "/companion", label: "Companion", icon: LifeBuoy },
] as const;

export function BottomNav() {
  const { pathname } = useLocation();
  const planner = usePlanner();
  // The open trip belongs to My Trips once anything in it is paid.
  const booked = tripStatus(planner.itinerary.bookings ?? []) !== "planned";
  const started = planner.chat.length > 0 || planner.itinerary.days.length > 0;
  const section = pathname.startsWith("/trip") ? (booked ? "/my-trips" : "/itineraries") : pathname;
  return (
    <nav
      aria-label="Main sections"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid h-16 max-w-2xl grid-cols-4">
        {tabs.map(({ to, label, icon: Icon }) => {
          const active = section === to;
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? "page" : undefined}
              // Plan always opens on its welcome; the conversation being left moves to recent chats.
              onClick={() => {
                if (to === "/" && started) planner.newTrip();
              }}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}
            >
              <span
                className={`inline-flex h-7 w-12 items-center justify-center rounded-full ${active ? "bg-accent" : ""}`}
              >
                <Icon className="size-5" />
              </span>
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
