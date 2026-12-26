import { isSameOriginRequest } from "@/lib/http";
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { adminAccess } from "@/lib/auth";
import { adminSupabase } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const mimeExtensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
  const access = await adminAccess();
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status });
  const form = await request.formData(); const file = form.get("file");
  if (!(file instanceof File) || file.size < 1 || file.size > 6_000_000 || !mimeExtensions[file.type]) {
    return NextResponse.json({ error: "Upload a JPG, PNG or WebP image smaller than 6 MB." }, { status: 400 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const matchesSignature = file.type === "image/jpeg" ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : file.type === "image/png" ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : file.type === "image/webp" ? bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP"
    : false;
  if (!matchesSignature) return NextResponse.json({ error: "The file content does not match its image format." }, { status: 400 });
  const extension = mimeExtensions[file.type]; const path = `${new Date().getUTCFullYear()}/${randomUUID()}.${extension}`;
  const supabase = adminSupabase();
  const { error } = await supabase.storage.from("product-images").upload(path, bytes, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) return NextResponse.json({ error: "Image upload failed. Check that the product-images bucket exists." }, { status: 400 });
  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  return NextResponse.json({ success: true, url: data.publicUrl });
}
