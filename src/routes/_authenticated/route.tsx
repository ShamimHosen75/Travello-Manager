import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { membershipQuery } from "@/lib/org";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context, location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });

    // A signed-in user without an active workspace membership can only reach
    // onboarding. Previously only the dashboard checked this, so deep links to
    // any other page rendered an empty shell with failing queries.
    if (location.pathname !== "/onboarding") {
      const membership = await context.queryClient.ensureQueryData(membershipQuery);
      if (!membership) throw redirect({ to: "/onboarding" });
    }

    return { user: data.user };
  },
  component: () => <Outlet />,
});
