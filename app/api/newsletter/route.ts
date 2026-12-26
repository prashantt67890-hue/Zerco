import { isSameOriginRequest } from "@/lib/http";
import { adminSupabase } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { z } from "zod";

export async function POST(request: Request) {
  const jsonResponse = request.headers.get("content-type")?.includes("application/json") ?? false;
  const redirectTo = (state: string) => NextResponse.redirect(new URL(`/?newsletter=${state}#newsletter`, request.url), 303);
  if (!isSameOriginRequest(request)) {
    return jsonResponse
      ? NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 })
      : redirectTo("unavailable");
  }
  try {
    if (process.env.STORE_LAUNCH_ENABLED !== "true" || process.env.STORE_POLICIES_APPROVED !== "true" || process.env.NEWSLETTER_ENABLED !== "true") {
      return jsonResponse ? NextResponse.json({ error: "Newsletter sign-up is disabled until the store owner enables the verified privacy and unsubscribe workflow." }, { status: 503 }) : redirectTo("unavailable");
    }
    const raw = jsonResponse ? await request.json() : Object.fromEntries(await request.formData());
    const parsed = z.object({ email: z.email().max(254), consent: z.literal(true) }).safeParse(raw);
    if (!parsed.success) {
      return jsonResponse ? NextResponse.json({ error: "Enter a valid email address." }, { status: 400 }) : redirectTo("invalid");
    }
    const supabase = adminSupabase();
    const { error } = await supabase.from("newsletter_subscribers").upsert(
      { email: parsed.data.email.toLowerCase(), status: "subscribed" }, { onConflict: "email" }
    );
    if (error) throw error;
    return jsonResponse ? NextResponse.json({ success: true }) : redirectTo("success");
  } catch {
    return jsonResponse
      ? NextResponse.json({ error: "Newsletter sign-up is not available yet. Please try again later." }, { status: 503 })
      : redirectTo("unavailable");
  }
}
