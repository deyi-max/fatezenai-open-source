import { AppShell } from "@/components/app-shell";
import { AuthPageShell } from "@/components/auth/auth-page-shell";
import { RecoverAccountForm } from "@/components/auth/recover-account-form";

export default function RecoverAccountPage() {
  return (
    <AppShell>
      <AuthPageShell
        eyebrow="Account Recovery"
        title="找回你的 FateZen AI 账号"
        description="如果你不确定用哪个邮箱注册，可以在这里尝试账号恢复。系统不会显示某个邮箱是否已经注册。"
      >
        <RecoverAccountForm />
      </AuthPageShell>
    </AppShell>
  );
}
