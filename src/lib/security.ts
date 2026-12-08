import { supabase } from "@/integrations/supabase/client";
import { sampleSignIns } from "@/lib/mock/settings.mock";

export const MIN_PASSWORD_LENGTH = 12;

export function passwordProblem(next: string, repeat: string): string | null {
  if (next.length < MIN_PASSWORD_LENGTH)
    return `Use at least ${MIN_PASSWORD_LENGTH} characters. A short sentence works well.`;
  if (next !== repeat) return "The two new passwords are not the same.";
  return null;
}

/** Checks the current password by signing in with it, then sets the new one. */
export async function changePassword(currentPassword: string, newPassword: string) {
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email;
  if (!email) throw new Error("You are not signed in.");
  const check = await supabase.auth.signInWithPassword({ email, password: currentPassword });
  if (check.error) throw new Error("Your current password is not right.");
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function signOutDevices(scope: "others" | "global") {
  const { error } = await supabase.auth.signOut({ scope });
  if (error) throw error;
}

export type SignInEvent = {
  id: string;
  at: string;
  user: string;
  event: string;
  place: string;
  browser: string;
};

export function signInHistoryQuery(email: string | undefined) {
  return {
    queryKey: ["sign-in-history", email] as const,
    enabled: !!email,
    queryFn: async () => sampleSignIns(email!),
  };
}

export function currentUserQuery() {
  return {
    queryKey: ["current-user"] as const,
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
  };
}
