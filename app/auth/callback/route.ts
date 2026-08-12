import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/account/profile";

function getSafeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/account/continue";
  }

  return value;
}

function buildClientCallbackUrl({
  origin,
  next,
  type,
  authError,
}: {
  origin: string;
  next: string;
  type: EmailOtpType | null;
  authError?: string | null;
}) {
  const clientCallbackUrl = new URL("/auth/client-callback", origin);
  clientCallbackUrl.searchParams.set("next", next);
  if (authError) clientCallbackUrl.searchParams.set("auth_error", authError);
  if (type) clientCallbackUrl.searchParams.set("type", type);
  return clientCallbackUrl;
}

async function ensureCallbackProfile(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw error ?? new Error("Auth callback did not return a user.");
  }

  await ensureProfile(supabase, user);
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type") as EmailOtpType | null;
  const next = getSafeNextPath(requestUrl.searchParams.get("next"));
  const upstreamError = requestUrl.searchParams.get("error") ?? requestUrl.searchParams.get("error_code");

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      try {
        await ensureCallbackProfile(supabase);
      } catch {
        return NextResponse.redirect(
          buildClientCallbackUrl({
            origin: requestUrl.origin,
            next,
            type,
            authError: "profile_setup_failed",
          }),
        );
      }
      return NextResponse.redirect(new URL(next, requestUrl.origin));
    }
  }

  if (tokenHash && type) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error) {
      try {
        await ensureCallbackProfile(supabase);
      } catch {
        return NextResponse.redirect(
          buildClientCallbackUrl({
            origin: requestUrl.origin,
            next,
            type,
            authError: "profile_setup_failed",
          }),
        );
      }
      return NextResponse.redirect(new URL(next, requestUrl.origin));
    }
  }

  return NextResponse.redirect(
    buildClientCallbackUrl({
      origin: requestUrl.origin,
      next,
      type,
      authError: code || tokenHash || upstreamError ? upstreamError ?? "invalid_link" : null,
    }),
  );
}
