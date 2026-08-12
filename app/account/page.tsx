import { redirect } from "next/navigation";
import { AccountDashboard } from "@/components/account/account-dashboard";
import { AppShell } from "@/components/app-shell";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  if (process.env.E2E_AUTH_BYPASS !== "1") {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      redirect("/login");
    }
  }

  return (
    <AppShell>
      <AccountDashboard />
    </AppShell>
  );
}
