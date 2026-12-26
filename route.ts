import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { adminSupabase } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = request.headers.get("x-razorpay-signature");
    if (!secret || !signature) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
    const raw = Buffer.from(await request.arrayBuffer());
    const expected = createHmac("sha256", secret).update(raw).digest("hex");
    const expectedBuffer = Buffer.from(expected, "hex"); const supplied = Buffer.from(signature, "hex");
    if (supplied.length !== expectedBuffer.length || !timingSafeEqual(supplied, expectedBuffer)) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
    const event = JSON.parse(raw.toString("utf8"));
    const supabase = adminSupabase();
    const payment = event.payload?.payment?.entity;
    const gatewayOrderId = payment?.order_id;
    if (gatewayOrderId && ["payment.captured", "payment.failed"].includes(event.event)) {
      const { data: order } = await supabase.from("orders").select("id,payment_status,status,total_paise").eq("razorpay_order_id", gatewayOrderId).maybeSingle();
      if (order && payment.currency === "INR" && payment.amount === order.total_paise) {
        if (event.event === "payment.captured") {
          const { error: reconciliationError } = await supabase.rpc("zerco_mark_payment_captured", {
            p_gateway_order_id: gatewayOrderId,
            p_payment_id: String(payment.id ?? ""),
            p_amount_paise: payment.amount
          });
          if (reconciliationError) throw reconciliationError;
        } else if (order.payment_status !== "paid" && order.status !== "cancelled") {
          await supabase.from("payments").update({ status: "failed", provider_payment_id: payment.id }).eq("order_id", order.id).eq("provider_reference", gatewayOrderId).neq("status", "captured");
          await supabase.from("orders").update({ payment_status: "failed", status: "payment_failed" }).eq("id", order.id).neq("payment_status", "paid").neq("status", "cancelled");
          // A failed attempt is not final while the same gateway order may still be retried.
          // A production expiry/reconciliation job must safely release abandoned reservations.
        }
      }
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook error", error);
    return NextResponse.json({ error: "Webhook could not be processed." }, { status: 500 });
  }
}
