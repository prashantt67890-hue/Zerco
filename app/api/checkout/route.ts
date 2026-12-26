import { isSameOriginRequest } from "@/lib/http";
import { NextResponse } from "next/server";
import { z } from "zod";
import Razorpay from "razorpay";
import { adminSupabase } from "@/lib/supabase/admin";
import { createSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";
const schema = z.object({
  customer_name: z.string().trim().min(2).max(120),
  email: z.email().max(254),
  phone: z.string().trim().min(8).max(18),
  shipping_address: z.object({
    line1: z.string().trim().min(3).max(180), line2: z.string().trim().max(180).optional().default(""),
    city: z.string().trim().min(2).max(90), state: z.string().trim().min(2).max(90),
    postal_code: z.string().regex(/^\d{6}$/), country: z.string().trim().min(2).max(56)
  }),
  payment_method: z.enum(["cod", "razorpay"]),
  items: z.array(z.object({ variant_id: z.string().uuid(), quantity: z.number().int().min(1).max(10) })).min(1).max(30)
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin checkout requests are not accepted." }, { status: 403 });
  let orderId: string | null = null;
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.STORE_LAUNCH_ENABLED !== "true" || process.env.STORE_POLICIES_APPROVED !== "true")) {
      return NextResponse.json({ error: "This is a preview storefront. Connect the database and publish verified products before accepting orders." }, { status: 503 });
    }
    const raw = await request.json();
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return NextResponse.json({ error: "Please check your contact, delivery and item details." }, { status: 400 });
    const idempotencyKey = request.headers.get("Idempotency-Key");
    if (!idempotencyKey || idempotencyKey.length > 80) return NextResponse.json({ error: "A valid checkout request key is required. Refresh and try again." }, { status: 400 });
    if (parsed.data.payment_method === "razorpay" && (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)) {
      return NextResponse.json({ error: "Online payment is not configured yet. Choose another enabled payment option or contact the store owner." }, { status: 503 });
    }
    if (parsed.data.payment_method === "cod" && process.env.STORE_COD_ENABLED !== "true") {
      return NextResponse.json({ error: "Cash on delivery is currently unavailable." }, { status: 400 });
    }
    const supabase = adminSupabase();
    const authClient = await createSupabaseServer();
    const { data: { user } } = authClient ? await authClient.auth.getUser() : { data: { user: null } };
    const { data, error } = await supabase.rpc("zerco_place_order", {
      p_idempotency_key: idempotencyKey,
      p_customer_id: user?.id ?? null,
      p_customer_name: parsed.data.customer_name,
      p_email: parsed.data.email,
      p_phone: parsed.data.phone,
      p_shipping_address: parsed.data.shipping_address,
      p_payment_method: parsed.data.payment_method,
      p_items: parsed.data.items
    });
    if (error) return NextResponse.json({ error: translateOrderError(error.message) }, { status: 400 });
    const order = data as { order_id: string; order_number: string; total_paise: number; subtotal_paise: number; shipping_paise: number; razorpay_order_id?: string; status?: string; payment_status?: string };
    orderId = order.order_id;
    if (order.payment_status === "paid") return NextResponse.json({ success: true, already_paid: true, manual_review: order.status === "cancelled", order_id: order.order_id, order_number: order.order_number });
    if (order.status === "cancelled") return NextResponse.json({ error: "This checkout was cancelled and cannot be reused. Submit again to create a fresh checkout." }, { status: 409 });
    if (parsed.data.payment_method === "cod") {
      const { error: paymentRecordError } = await supabase.from("payments").upsert({ order_id: order.order_id, provider: "cod", provider_reference: order.order_number, status: "pending", amount_paise: order.total_paise }, { onConflict: "provider,provider_reference" });
      if (paymentRecordError) throw paymentRecordError;
      return NextResponse.json({ success: true, order_id: order.order_id, order_number: order.order_number, payment_method: "cod" });
    }
    const gateway = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! });
    const paymentOrder = order.razorpay_order_id
      ? await gateway.orders.fetch(order.razorpay_order_id)
      : await gateway.orders.create({ amount: order.total_paise, currency: "INR", receipt: order.order_number, notes: { zerco_order_id: order.order_id } });
    if (!order.razorpay_order_id) {
      const { error: updateError } = await supabase.from("orders").update({ razorpay_order_id: paymentOrder.id }).eq("id", order.order_id);
      if (updateError) throw updateError;
      const { error: paymentRecordError } = await supabase.from("payments").upsert({ order_id: order.order_id, provider: "razorpay", provider_reference: paymentOrder.id, status: "created", amount_paise: order.total_paise }, { onConflict: "provider,provider_reference" });
      if (paymentRecordError) throw paymentRecordError;
    }
    return NextResponse.json({ success: true, order_id: order.order_id, order_number: order.order_number, amount: paymentOrder.amount, key_id: process.env.RAZORPAY_KEY_ID, razorpay_order_id: paymentOrder.id });
  } catch (error) {
    if (orderId) {
      try { await adminSupabase().rpc("zerco_cancel_unpaid_order", { p_order_id: orderId, p_reason: "Payment initialisation failed" }); } catch { /* keep the original error; reconciliation can inspect order logs */ }
    }
    console.error("Checkout error", error);
    return NextResponse.json({ error: "Checkout could not be completed. No payment has been confirmed; please retry or contact the store." }, { status: 500 });
  }
}

function translateOrderError(message: string) {
  if (/insufficient stock|out of stock/i.test(message)) return "One or more selected sizes are no longer available. Update your bag and try again.";
  if (/variant/i.test(message)) return "A selected product variant is no longer available. Refresh the bag and try again.";
  if (/idempotency/i.test(message)) return "This checkout request was already submitted. Check your order history before trying again.";
  return "The order could not be placed. Please review your bag and try again.";
}
