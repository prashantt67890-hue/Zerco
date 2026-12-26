import { isSameOriginRequest } from "@/lib/http";
import { NextResponse } from "next/server";
import Papa from "papaparse";
import { z } from "zod";
import { adminAccess } from "@/lib/auth";
import { adminSupabase } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const rowSchema = z.object({
  name: z.string().trim().min(2).max(150), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,160}$/),
  category_slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,100}$/), price_paise: z.coerce.number().int().positive(),
  compare_at_paise: z.preprocess((v) => v === "" || v == null ? null : Number(v), z.number().int().positive().nullable()),
  description: z.string().max(5000).default(""), fit: z.string().max(120).default(""), fabric: z.string().max(200).default(""),
  care_instructions: z.string().max(1000).default(""), is_new: z.preprocess((v) => v === true || v === "true", z.boolean()).default(false),
  is_best_seller: z.preprocess((v) => v === true || v === "true", z.boolean()).default(false),
  is_featured: z.preprocess((v) => v === true || v === "true", z.boolean()).default(false),
  image_url: z.union([z.url().refine((v) => v.startsWith("https://")), z.literal("")]).default(""), image_alt: z.string().max(250).default(""),
  sku: z.string().trim().min(2).max(100), size: z.string().trim().min(1).max(32), color: z.string().trim().min(1).max(80),
  stock_quantity: z.coerce.number().int().min(0).max(100000), price_override_paise: z.preprocess((v) => v === "" || v == null ? null : Number(v), z.number().int().positive().nullable())
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
  const access = await adminAccess();
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status });
  const form = await request.formData(); const file = form.get("file");
  if (!(file instanceof File) || file.size > 5_000_000) return NextResponse.json({ error: "Upload a CSV file smaller than 5 MB." }, { status: 400 });
  const parsed = Papa.parse<Record<string, string>>(await file.text(), { header: true, skipEmptyLines: true, transformHeader: (header) => header.trim() });
  if (parsed.errors.length) return NextResponse.json({ error: "The CSV could not be parsed. Check its headers, quotes and delimiters." }, { status: 400 });
  const required = ["name", "slug", "category_slug", "price_paise", "sku", "size", "color", "stock_quantity"];
  const headers = parsed.meta.fields ?? [];
  if (required.some((field) => !headers.includes(field))) return NextResponse.json({ error: `CSV must include: ${required.join(", ")}. Download the supplied template.` }, { status: 400 });
  if (parsed.data.length < 1 || parsed.data.length > 5000) return NextResponse.json({ error: "CSV must contain between 1 and 5,000 variant rows." }, { status: 400 });
  const validRows: z.infer<typeof rowSchema>[] = []; const errors: { row: number; reason: string }[] = [];
  parsed.data.forEach((row, index) => { const result = rowSchema.safeParse(row); if (!result.success) errors.push({ row: index + 2, reason: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ") }); else validRows.push(result.data); });
  const duplicateSku = new Set<string>();
  validRows.forEach((row, index) => { if (duplicateSku.has(row.sku)) errors.push({ row: index + 2, reason: `Duplicate SKU: ${row.sku}` }); duplicateSku.add(row.sku); });
  if (errors.length) return NextResponse.json({ error: "CSV validation failed. Correct the listed rows and import again.", validated: false, total_rows: parsed.data.length, valid_rows: validRows.length, errors: errors.slice(0, 100) }, { status: 400 });
  const grouped = new Map<string, any>();
  for (const row of validRows) {
    const productData = { name: row.name, slug: row.slug, category_slug: row.category_slug, price_paise: row.price_paise, compare_at_paise: row.compare_at_paise,
      description: row.description, fit: row.fit, fabric: row.fabric, care_instructions: row.care_instructions, is_new: row.is_new,
      is_best_seller: row.is_best_seller, is_featured: row.is_featured };
    const existing = grouped.get(row.slug);
    if (existing) {
      const prior = { ...existing }; delete prior.variants; delete prior.images;
      if (JSON.stringify(prior) !== JSON.stringify(productData)) return NextResponse.json({ error: `Product fields differ between rows for slug ${row.slug}. Keep product-level details identical across its variants.` }, { status: 400 });
    } else grouped.set(row.slug, { ...productData, variants: [], images: [] });
    const target = grouped.get(row.slug);
    if (target.variants.some((variant: any) => variant.sku === row.sku || (variant.size === row.size && variant.color === row.color))) return NextResponse.json({ error: `Duplicate SKU or size/colour combination in ${row.slug}.` }, { status: 400 });
    target.variants.push({ sku: row.sku, size: row.size, color: row.color, stock_quantity: row.stock_quantity, price_override_paise: row.price_override_paise });
    if (row.image_url && !target.images.some((image: any) => image.url === row.image_url)) target.images.push({ url: row.image_url, alt_text: row.image_alt || row.name, position: target.images.length });
  }
  if (grouped.size > 500) return NextResponse.json({ error: "A maximum of 500 distinct products can be imported at once." }, { status: 400 });
  const { data, error } = await adminSupabase().rpc("zerco_bulk_import_products", { p_products: [...grouped.values()] });
  if (error) { console.error("Bulk product import error", error); return NextResponse.json({ error: "Import was rolled back. Check category slugs and SKU uniqueness, then retry." }, { status: 400 }); }
  await adminSupabase().from("activity_logs").insert({ actor_id: access.user.id, action: "catalogue.csv_imported", entity_type: "product_batch", metadata: data });
  return NextResponse.json({ success: true, result: data, message: "Products imported as drafts. Add/verify all images, variants and stock, then publish them." });
}
