import { apiError } from "@/lib/api/responses";

export async function POST() {
  return apiError(
    "ANONYMOUS_SYNC_DISABLED",
    "匿名资料同步已下线。请登录后直接建立账户命理档案。",
    410,
  );
}
