import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/safar/Header";
import { MyTrips } from "@/components/planner/MyTrips";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "My Trips — Safar" },
      {
        name: "description",
        content:
          "Your saved journeys and next adventure. Plan a trip anywhere in India by speaking with Safar.",
      },
      { property: "og:title", content: "My Trips — Safar" },
      { property: "og:description", content: "A travel journal for all the places you're going." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MyTripsPage,
});
function MyTripsPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-2xl px-5 pb-12">
        <MyTrips />
      </main>
    </div>
  );
}
