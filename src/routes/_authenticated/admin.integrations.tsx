import { createFileRoute, redirect } from "@tanstack/react-router";

// Moved under Settings. The old address keeps working for bookmarks.
export const Route = createFileRoute("/_authenticated/admin/integrations")({
  beforeLoad: () => {
    throw redirect({ to: "/settings/integrations", replace: true });
  },
});
