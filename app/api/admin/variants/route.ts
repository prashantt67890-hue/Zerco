import { isSameOriginRequest } from "@/lib/http";
import { NextResponse } from "next/server";
import { z } from "zod";
import { adminAccess } from "@/lib/auth";
import { adminSupabase } from "@/lib/supabase/admin";

const createSchema = z.object({ product_id: z.string().uuid(), sku: z.string().trim().min(2).max(80), size: z.string().trim().min(1).max(30), color: z.string().trim().min(1).max(60), stock_quantity: z.number().int().min(0).max(100000), price_override_paise: z.number().int().min(0).nullable().optional() });
const updateSchema = z.object({ id: z.string().uuid(), stock_quantity: z.number().int().min(0).max(100000), is_active: z.boolean().optional() });

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
  const access = await adminAccess(); if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status });
  const parsed = createSchema.safeParse(await request.json()); if (!parsed.success) return NextResponse.json({ error: "Variant data is invalid." }, { status: 400 });
  const supabase = adminSupabase();
  const { stock_quantity, ...variantFields } = parsed.data;
  const { data, error } = await supabase.from("product_variants").insert({ ...variantFields, stock_quantity: 0, sku: variantFields.sku.trim().toUpperCase() }).select("id,sku,stock_quantity").single();
  if (error) return NextResponse.json({ error: "Variant could not be created. SKU and product/size/colour combination must be unique." }, { status: 400 });
  const { data: adjusted, error: stockError } = await supabase.rpc("zerco_adjust_inventory", { p_variant_id: data.id, p_target_quantity: stock_quantity, p_actor_id: access.user.id });
  if (stockError) {
    await supabase.from("product_variants").delete().eq("id", data.id);
    return NextResponse.json({ error: "Variant stock and audit record could not be saved. No variant was retained." }, { status: 400 });
  }
  return NextResponse.json({ success: true, variant: { ...data, stock_quantity: adjusted.stock_quantity } });
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
  const access = await adminAccess(); if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status });
  const parsed = updateSchema.safeParse(await request.json()); if (!parsed.success) return NextResponse.json({ error: "Inventory update is invalid." }, { status: 400 });
  const supabase = adminSupabase();
  const { data, error } = await supabase.rpc("zerco_adjust_inventory", { p_variant_id: parsed.data.id, p_target_quantity: parsed.data.stock_quantity, p_actor_id: access.user.id });
  if (error) return NextResponse.json({ error: "Inventory could not be adjusted. Refresh the dashboard and try again." }, { status: 400 });
  if (parsed.data.is_active !== undefined) {
    const { error: activeError } = await supabase.from("product_variants").update({ is_active: parsed.data.is_active }).eq("id", parsed.data.id);
    if (activeError) return NextResponse.json({ error: "Stock was updated, but variant publication status could not be changed." }, { status: 400 });
  }
  return NextResponse.json({ success: true, stock_quantity: data.stock_quantity });
}
