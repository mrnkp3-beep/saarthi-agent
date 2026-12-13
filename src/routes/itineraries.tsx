import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/safar/Header";
import { TripLibrary } from "@/components/planner/TripLibrary";
export const Route = createFileRoute("/itineraries")({
  head: () => ({
    meta: [
      { title: "Itineraries — Saarthi" },
      { name: "description", content: "Your saved trip plans in India: open one to see its days, transport and stays, and book any part of it." },
      { property: "og:title", content: "Itineraries — Saarthi" },
      { property: "og:description", content: "Your saved trip plans in India: open one to see its days, transport and stays, and book any part of it." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-2xl px-5 pb-28">
        <h1 className="pt-6 font-display text-4xl font-semibold">Itineraries</h1>
        <p className="mt-2 mb-5 text-base text-muted-foreground">Plans you can still change. Pay for one part or the whole trip.</p>
        <TripLibrary booked={false} />
      </main>
    </div>
  );
}
