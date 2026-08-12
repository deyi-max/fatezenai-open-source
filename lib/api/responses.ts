import { NextResponse } from "next/server";

export function apiError(code: string, message: string, status: number, diagnostic?: unknown) {
  return NextResponse.json({ ok: false, error: { code, message, ...(diagnostic ? { diagnostic } : {}) } }, { status });
}

export function apiOk<T>(data: T) {
  return NextResponse.json({ ok: true, data });
}
