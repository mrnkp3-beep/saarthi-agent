import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, Map } from "lucide-react";

import { BottomBar } from "@/components/safar/BottomBar";
import { Conversation } from "@/components/safar/Conversation";
import { Header, headerButton } from "@/components/safar/Header";
import { Home } from "@/components/safar/Home";
import { useSafar } from "@/lib/safar-context";

const TITLE = "Safar — plan a trip in India by talking";
const DESCRIPTION =
  "Tell Safar where you'd like to go in India and get a day-by-day plan for Goa, Coorg, Chikmagalur, Udaipur, Pondicherry, Alleppey or Gokarna.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { current, newChat } = useSafar();
  const started = current.messages.length > 0;

  return (
    <div className="min-h-screen">
      <Header
        left={
          started ? (
            <button
              type="button"
              aria-label="Back to start"
              className={headerButton}
              onClick={newChat}
            >
              <ChevronLeft className="size-5" />
            </button>
          ) : null
        }
        right={
          current.trip ? (
            <Link to="/trip" className={headerButton}>
              <Map className="size-4" /> Trip
            </Link>
          ) : null
        }
      />
      <main className="mx-auto max-w-2xl px-5 pb-56">{started ? <Conversation /> : <Home />}</main>
      <BottomBar />
    </div>
  );
}
