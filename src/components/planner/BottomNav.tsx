import { Link, useLocation } from "@tanstack/react-router";
import { LifeBuoy, NotebookText, Sparkles, Ticket } from "lucide-react";

const tabs = [
  { to: "/", label: "Plan", icon: Sparkles, also: "" },
  { to: "/itineraries", label: "Itineraries", icon: NotebookText, also: "/trip" },
  { to: "/my-trips", label: "My Trips", icon: Ticket, also: "" },
  { to: "/companion", label: "Companion", icon: LifeBuoy, also: "" },
] as const;

export function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Main sections"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid h-16 max-w-2xl grid-cols-4">
        {tabs.map(({ to, label, icon: Icon, also }) => {
          const active = pathname === to || (also !== "" && pathname.startsWith(also));
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? "page" : undefined}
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
