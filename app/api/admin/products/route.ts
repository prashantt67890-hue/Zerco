import { isSameOriginRequest } from "@/lib/http";
import { NextResponse } from "next/server";
import { z } from "zod";
import { adminAccess } from "@/lib/auth";
import { adminSupabase } from "@/lib/supabase/admin";

const productSchema = z.object({
  name: z.string().trim().min(2).max(150), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,160}$/),
  category_id: z.string().uuid(), description: z.string().max(5000).default(""),
  price_paise: z.number().int().positive(), compare_at_paise: z.number().int().positive().nullable().optional(),
  fit: z.string().max(120).optional(), fabric: z.string().max(200).optional(), care_instructions: z.string().max(1000).optional(),
  is_new: z.boolean().default(false), is_best_seller: z.boolean().default(false), is_featured: z.boolean().default(false),
  status: z.enum(["draft", "active", "archived"]).default("draft"),
  image_url: z.url().max(1000).refine((value) => value.startsWith("https://"), "Image URLs must use HTTPS.").optional().or(z.literal(""))
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
  const access = await adminAccess();
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status });
  const parsed = productSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Product details are incomplete or invalid." }, { status: 400 });
  const supabase = adminSupabase();
  const { image_url, ...productData } = parsed.data;
  const { data, error } = await supabase.from("products").insert({ ...productData, status: "draft" }).select("id,slug,name").single();
  if (error) return NextResponse.json({ error: "Product could not be saved. Check that the slug and category are unique and valid." }, { status: 400 });
  if (image_url) {
    const { error: imageError } = await supabase.from("product_images").insert({ product_id: data.id, url: image_url, alt_text: data.name, position: 0, is_primary: true });
    if (imageError) return NextResponse.json({ success: true, product: data, warning: "Product saved, but the image record could not be attached." });
  }
  return NextResponse.json({ success: true, product: data });
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
  const access = await adminAccess();
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status });
  const body = await request.json();
  const id = z.string().uuid().safeParse(body.id);
  const parsed = productSchema.partial().safeParse(body.product);
  if (!id.success || !parsed.success || Object.keys(parsed.data).length === 0) return NextResponse.json({ error: "Product update is invalid." }, { status: 400 });
  const { image_url, ...productData } = parsed.data;
  const supabase = adminSupabase();
  const nextStatus = productData.status;
  if (nextStatus === "active") {
    const [{ count: variantCount }, { count: imageCount }] = await Promise.all([
      supabase.from("product_variants").select("id", { count: "exact", head: true }).eq("product_id", id.data).eq("is_active", true),
      supabase.from("product_images").select("id", { count: "exact", head: true }).eq("product_id", id.data)
    ]);
    if (!variantCount || (!imageCount && !image_url)) return NextResponse.json({ error: "Add at least one active size/colour variant and one product image before publishing." }, { status: 409 });
  }
  if (image_url) {
    const { data: current } = await supabase.from("products").select("name").eq("id", id.data).maybeSingle();
    const { error: imageError } = await supabase.from("product_images").upsert({ product_id: id.data, url: image_url, alt_text: current?.name ?? "ZERCO product", position: 0, is_primary: true }, { onConflict: "product_id,url" });
    if (imageError) return NextResponse.json({ error: "Image attachment failed. Product publication was not changed." }, { status: 400 });
  }
  const { data, error } = await supabase.from("products").update({ ...productData, updated_at: new Date().toISOString() }).eq("id", id.data).select("id,slug,name").single();
  if (error) return NextResponse.json({ error: "Product could not be updated." }, { status: 400 });
  return NextResponse.json({ success: true, product: data });
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
  const access = await adminAccess();
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status });
  const body = await request.json();
  const id = z.string().uuid().safeParse(body.id);
  if (!id.success) return NextResponse.json({ error: "A valid product ID is required." }, { status: 400 });
  const { error } = await adminSupabase().from("products").update({ status: "archived", updated_at: new Date().toISOString() }).eq("id", id.data);
  if (error) return NextResponse.json({ error: "Product could not be archived." }, { status: 400 });
  return NextResponse.json({ success: true });
}
