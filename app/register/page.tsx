import { PasswordAuthForm } from "@/components/auth/password-auth-form";
import { AppShell } from "@/components/app-shell";
import { AuthPageShell } from "@/components/auth/auth-page-shell";

export default function RegisterPage() {
  return (
    <AppShell>
      <AuthPageShell
        eyebrow="Step 1 · Create Account"
        title="先创建账号，再建立你的命理档案"
        description="账号用于保存出生信息、基础命盘和 Today 记录。第一版使用邮箱作为登录身份，昵称仅用于展示。"
      >
        <PasswordAuthForm mode="register" />
      </AuthPageShell>
    </AppShell>
  );
}
