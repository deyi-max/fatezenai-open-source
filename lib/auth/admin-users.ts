import type { User } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const maxUserPagesToScan = 20;
const usersPerPage = 1000;

export function isEmailConfirmed(user: User) {
  const authUser = user as User & { email_confirmed_at?: string | null; confirmed_at?: string | null };
  return Boolean(authUser.email_confirmed_at ?? authUser.confirmed_at);
}

export function getUserProviders(user: User) {
  const providers = user.app_metadata?.providers;
  if (Array.isArray(providers)) return providers.filter((provider): provider is string => typeof provider === "string");
  const provider = user.app_metadata?.provider;
  return typeof provider === "string" ? [provider] : [];
}

export async function findAuthUserByEmail(email: string) {
  const supabase = createSupabaseAdminClient();
  const normalizedEmail = email.toLowerCase();

  for (let page = 1; page <= maxUserPagesToScan; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: usersPerPage });

    if (error) throw error;

    const user = data.users.find((item) => item.email?.toLowerCase() === normalizedEmail) ?? null;
    if (user) return user;

    if (!data.nextPage) break;
  }

  return null;
}
