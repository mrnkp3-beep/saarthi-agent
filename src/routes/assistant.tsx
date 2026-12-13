import { createFileRoute, redirect } from "@tanstack/react-router";
// The conversation moved to Plan at /; old links keep working.
export const Route = createFileRoute("/assistant")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
