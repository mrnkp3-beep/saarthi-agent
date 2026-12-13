import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/safar/Header";
import { TripLibrary } from "@/components/planner/TripLibrary";
export const Route = createFileRoute("/my-trips")({
  head: () => ({
    meta: [
      { title: "My Trips — Saarthi" },
      { name: "description", content: "Trips you have booked, fully or partly, with their passes and anything left to book." },
      { property: "og:title", content: "My Trips — Saarthi" },
      { property: "og:description", content: "Trips you have booked, fully or partly, with their passes and anything left to book." },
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
        <h1 className="pt-6 font-display text-4xl font-semibold">My Trips</h1>
        <p className="mt-2 mb-5 text-base text-muted-foreground">Trips you have paid for, fully or partly, with their passes.</p>
        <TripLibrary booked />
      </main>
    </div>
  );
}
