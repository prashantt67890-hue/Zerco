import { isSameOriginRequest } from "@/lib/http";
import { NextResponse } from "next/server";
import { z } from "zod";
import { adminAccess } from "@/lib/auth";
import { adminSupabase } from "@/lib/supabase/admin";

const updateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending_confirmation", "pending_payment", "confirmed", "processing", "packed", "shipped", "delivered", "cancelled", "payment_failed"]).optional(),
  tracking_number: z.string().max(120).optional(),
  carrier: z.string().max(120).optional(),
  tracking_url: z.url().max(500).optional().or(z.literal(""))
});
export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
  const access = await adminAccess();
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status });
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Order update is invalid." }, { status: 400 });
  const { id, ...changes } = parsed.data;
  const supabase = adminSupabase();
  if (changes.status === "cancelled") {
    const { data: order, error: readError } = await supabase.from("orders").select("payment_status,payment_method,status").eq("id", id).maybeSingle();
    if (readError || !order) return NextResponse.json({ error: "Order could not be found." }, { status: 404 });
    if (order.payment_status === "paid") return NextResponse.json({ error: "A paid order cannot be cancelled here. Refunds must be reconciled through the payment provider first." }, { status: 409 });
    if (order.payment_method !== "cod" && order.payment_status !== "failed") return NextResponse.json({ error: "An online order can only be cancelled after the payment provider confirms failure. Reconcile the gateway status first." }, { status: 409 });
    if (["shipped", "delivered"].includes(order.status)) return NextResponse.json({ error: "A shipped or delivered order cannot be cancelled from this screen." }, { status: 409 });
    const { data: cancelled, error: cancelError } = await supabase.rpc("zerco_cancel_unpaid_order", { p_order_id: id, p_reason: "Cancelled by store administrator" });
    if (cancelError || cancelled !== true) return NextResponse.json({ error: "Order cancellation failed; confirm its current status before retrying." }, { status: 400 });
    delete changes.status;
  }
  const { error } = Object.keys(changes).length ? await supabase.from("orders").update({ ...changes, updated_at: new Date().toISOString() }).eq("id", id) : { error: null };
  if (error) return NextResponse.json({ error: "Order could not be updated." }, { status: 400 });
  await supabase.from("activity_logs").insert({ actor_id: access.user.id, action: "order.updated", entity_type: "order", entity_id: id, metadata: { ...changes, ...(parsed.data.status === "cancelled" ? { status: "cancelled" } : {}) } });
  return NextResponse.json({ success: true });
}
