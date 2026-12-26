import { createSupabaseServer } from "@/lib/supabase/server";

export async function adminAccess() {
  const supabase = await createSupabaseServer();
  if (!supabase) return { ok: false as const, status: 503, message: "Store database is not configured." };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, status: 401, message: "Sign in is required." };
  const { data: profile, error } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (error || profile?.role !== "admin") return { ok: false as const, status: 403, message: "Admin access is required." };
  return { ok: true as const, user };
}
