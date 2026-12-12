import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/turn")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleTurn } = await import("@/lib/planner/turn.server");
        return handleTurn(request);
      },
    },
  },
});
