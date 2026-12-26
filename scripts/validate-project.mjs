import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const required = [
  "package.json", "tsconfig.json", "next.config.ts", "proxy.ts", ".env.example",
  "app/layout.tsx", "app/page.tsx", "app/shop/page.tsx", "app/product/[slug]/page.tsx",
  "app/cart/page.tsx", "app/checkout/page.tsx", "app/admin/page.tsx", "app/api/checkout/route.ts",
  "app/api/payment/verify/route.ts", "app/api/payment/webhook/route.ts",
  "app/api/admin/products/route.ts", "app/api/admin/variants/route.ts", "app/api/admin/import/route.ts",
  "supabase/migrations/001_initial_schema.sql", "public/product-import-template.csv",
  "public/zerco-wordmark-black.png", "public/zerco-wordmark-white.png",
  "public/zerco-symbol-black.png", "public/zerco-symbol-white.png",
  "docs/TECHNICAL_AUDIT_AND_STATUS.md", "docs/DEPLOYMENT_CHECKLIST.md"
];
const missing = required.filter((file) => !fs.existsSync(path.join(root, file)));
if (missing.length) {
  console.error("Missing required project files:\n" + missing.map((file) => ` - ${file}`).join("\n"));
  process.exit(1);
}

let pkg;
try { pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")); }
catch { console.error("package.json is not valid JSON."); process.exit(1); }

const env = fs.readFileSync(path.join(root, ".env.example"), "utf8");
const launchFlags = ["STORE_LAUNCH_ENABLED", "STORE_POLICIES_APPROVED", "STORE_COD_ENABLED", "NEWSLETTER_ENABLED"];
const unsafeFlags = launchFlags.filter((name) => new RegExp(`^${name}=true$`, "mi").test(env));
if (unsafeFlags.length) {
  console.error(`Launch flags must remain false in .env.example: ${unsafeFlags.join(", ")}`);
  process.exit(1);
}

const clientFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".next", ".git"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(tsx|ts|js|jsx)$/.test(entry.name)) clientFiles.push(full);
  }
}
walk(path.join(root, "app"));
walk(path.join(root, "components"));
walk(path.join(root, "lib"));
const exposedSecrets = [];
for (const file of clientFiles) {
  const source = fs.readFileSync(file, "utf8");
  if (/^\s*["']use client["']/.test(source) && /SUPABASE_SERVICE_ROLE_KEY|RAZORPAY_KEY_SECRET|RAZORPAY_WEBHOOK_SECRET/.test(source)) {
    exposedSecrets.push(path.relative(root, file));
  }
}
if (exposedSecrets.length) {
  console.error("Server-only secrets referenced in client modules:\n" + exposedSecrets.join("\n"));
  process.exit(1);
}

const sql = fs.readFileSync(path.join(root, "supabase/migrations/001_initial_schema.sql"), "utf8");
const sqlChecks = [
  "zerco_place_order", "zerco_mark_payment_captured", "zerco_cancel_unpaid_order",
  "zerco_bulk_import_products", "zerco_adjust_inventory", "enable row level security"
];
const missingSql = sqlChecks.filter((value) => !sql.toLowerCase().includes(value.toLowerCase()));
if (missingSql.length) {
  console.error("Database migration is missing required commerce primitives:\n" + missingSql.join("\n"));
  process.exit(1);
}

console.log(`Project structure validation passed. ${required.length} required paths found; ${clientFiles.length} application source files scanned; launch flags remain disabled; no server secrets found in client modules.`);
console.log("This is a structural check only. It does not replace dependency installation, TypeScript typechecking, ESLint, database migration tests, payment sandbox tests, E2E tests, or Lighthouse.");
