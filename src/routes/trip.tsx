import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, Plus } from "lucide-react";
import { z } from "zod";

import { BottomBar } from "@/components/safar/BottomBar";
import { Header, headerButton } from "@/components/safar/Header";
import { TripScreen, type TripTab } from "@/components/safar/TripScreen";

const TITLE = "Your trip — Safar";
const DESCRIPTION = "Your day-by-day itinerary, saved ideas and notes for the trip Safar planned.";

const searchSchema = z.object({
  tab: z.string().optional(),
  day: z.number().optional(),
});

export const Route = createFileRoute("/trip")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TripPage,
});

function toTab(value: string | undefined): TripTab {
  return value === "ideas" || value === "bookings" ? value : "itinerary";
}

function TripPage() {
  const { tab, day } = Route.useSearch();

  return (
    <div className="min-h-screen">
      <Header
        left={
          <Link to="/" aria-label="Back to the conversation" className={headerButton}>
            <ChevronLeft className="size-5" />
          </Link>
        }
      />
      <main className="mx-auto max-w-2xl px-5 pb-72">
        <TripScreen tab={toTab(tab)} day={day ?? null} />
      </main>
      <BottomBar
        above={
          <div className="mb-3 flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex h-14 flex-1 items-center justify-center rounded-full border border-primary/30 bg-card text-base font-semibold text-primary shadow-lift transition-colors hover:bg-accent"
            >
              Continue asking AI
            </Link>
            <Link
              to="/trip"
              search={{ tab: "ideas" }}
              aria-label="Add ideas to the trip"
              className="inline-flex size-14 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-lift transition-colors hover:bg-secondary"
            >
              <Plus className="size-6" />
            </Link>
          </div>
        }
      />
    </div>
  );
}
