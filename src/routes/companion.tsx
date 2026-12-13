import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/safar/Header";
import { Companion } from "@/components/planner/Companion";
export const Route = createFileRoute("/companion")({
  head: () => ({
    meta: [
      { title: "Companion — Saarthi" },
      { name: "description", content: "Advice for your journey and a helpline you can call, before, during and after a trip." },
      { property: "og:title", content: "Companion — Saarthi" },
      { property: "og:description", content: "Advice for your journey and a helpline you can call, before, during and after a trip." },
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
        <Companion />
      </main>
    </div>
  );
}
