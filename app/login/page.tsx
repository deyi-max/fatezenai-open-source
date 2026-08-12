import { PasswordAuthForm, type AuthDialog } from "@/components/auth/password-auth-form";
import { AppShell } from "@/components/app-shell";
import { AuthPageShell } from "@/components/auth/auth-page-shell";

type LoginPageProps = {
  searchParams: Promise<{ reset?: string | string[] }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const initialDialog: AuthDialog | null = params.reset === "success"
    ? {
        title: "密码已更新",
        body: "请使用新密码重新登录 FateZen AI。",
        kind: "message",
      }
    : null;

  return (
    <AppShell>
      <AuthPageShell
        eyebrow="账号系统"
        title="登录后进入你的专属命理档案"
        description="使用邮箱密码或 Google 登录。登录后，出生信息和每日解读都会归属到你的账号。"
      >
        <PasswordAuthForm mode="login" initialDialog={initialDialog} />
      </AuthPageShell>
    </AppShell>
  );
}
