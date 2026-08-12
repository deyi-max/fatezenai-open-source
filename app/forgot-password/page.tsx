import { PasswordAuthForm } from "@/components/auth/password-auth-form";
import { AppShell } from "@/components/app-shell";
import { AuthPageShell } from "@/components/auth/auth-page-shell";

export default function ForgotPasswordPage() {
  return (
    <AppShell>
      <AuthPageShell
        eyebrow="Account Recovery"
        title="找回你的账号密码"
        description="输入注册邮箱后，我们会发送一次性重置链接。完成后即可继续访问你的命理档案。"
      >
        <PasswordAuthForm mode="forgot" />
      </AuthPageShell>
    </AppShell>
  );
}
