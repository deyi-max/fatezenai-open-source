import { PasswordAuthForm } from "@/components/auth/password-auth-form";
import { AppShell } from "@/components/app-shell";
import { AuthPageShell } from "@/components/auth/auth-page-shell";

export default function ResetPasswordPage() {
  return (
    <AppShell>
      <AuthPageShell
        eyebrow="Password Reset"
        title="重新设置你的登录密码"
        description="请输入新的账号密码。完成后会自动回到账号流程。"
      >
        <PasswordAuthForm mode="reset" />
      </AuthPageShell>
    </AppShell>
  );
}
