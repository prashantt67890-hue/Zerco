import { isSameOriginRequest } from "@/lib/http";
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { adminSupabase } from "@/lib/supabase/admin";
import Razorpay from "razorpay";

export const runtime = "nodejs";
const bodySchema = z.object({
  order_id: z.string().uuid(), razorpay_order_id: z.string().min(4),
  razorpay_payment_id: z.string().min(4), razorpay_signature: z.string().min(20)
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
  try {
    if (!process.env.RAZORPAY_KEY_SECRET) return NextResponse.json({ error: "Payment verification is not configured." }, { status: 503 });
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Payment verification details are invalid." }, { status: 400 });
    const body = parsed.data;
    const supabase = adminSupabase();
    const { data: order, error } = await supabase.from("orders").select("id,order_number,razorpay_order_id,payment_status,status,total_paise").eq("id", body.order_id).maybeSingle();
    if (error || !order || order.razorpay_order_id !== body.razorpay_order_id) return NextResponse.json({ error: "Payment does not match this order." }, { status: 400 });
    const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`).digest("hex");
    const supplied = Buffer.from(body.razorpay_signature, "hex");
    const expectedBuffer = Buffer.from(expected, "hex");
    if (supplied.length !== expectedBuffer.length || !timingSafeEqual(supplied, expectedBuffer)) return NextResponse.json({ error: "Payment signature could not be verified." }, { status: 400 });
    const gateway = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const payment = await gateway.payments.fetch(body.razorpay_payment_id);
    if (payment.order_id !== body.razorpay_order_id || payment.amount !== order.total_paise || payment.currency !== "INR" || payment.status !== "captured") {
      return NextResponse.json({ error: "The payment is not captured for the expected order amount." }, { status: 409 });
    }
    const { data: reconciliation, error: reconciliationError } = await supabase.rpc("zerco_mark_payment_captured", {
      p_gateway_order_id: body.razorpay_order_id,
      p_payment_id: body.razorpay_payment_id,
      p_amount_paise: payment.amount
    });
    if (reconciliationError) throw reconciliationError;
    return NextResponse.json({ success: true, order_number: order.order_number, manual_review: Boolean(reconciliation?.manual_review) });
  } catch (error) {
    console.error("Payment verification error", error);
    return NextResponse.json({ error: "Payment status could not be verified. Keep the payment reference and contact the store." }, { status: 500 });
  }
}
