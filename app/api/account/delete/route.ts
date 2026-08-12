import { apiError, apiOk } from "@/lib/api/responses";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function DELETE() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return apiError("UNAUTHORIZED", "请先登录", 401);
  }

  try {
    const admin = createSupabaseAdminClient();
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);

    if (deleteError) {
      return apiError("DELETE_ACCOUNT_FAILED", "账号数据删除失败，请稍后重试。", 500);
    }

    await supabase.auth.signOut();

    return apiOk({ deleted: true });
  } catch (deleteAccountError) {
    return apiError(
      "DELETE_ACCOUNT_FAILED",
      deleteAccountError instanceof Error ? deleteAccountError.message : "账号数据删除失败，请稍后重试。",
      500,
    );
  }
}
