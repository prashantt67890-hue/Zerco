import type { Metadata, Viewport } from "next";
import { StoreProvider } from "@/components/store-context";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CartDrawer } from "@/components/cart-drawer";
import { isLaunchEnabled } from "@/lib/products";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://zerco.example";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "ZERCO — Wear Your Identity", template: "%s | ZERCO" },
  description: "Contemporary streetwear and considered everyday clothing. ZERCO — Wear Your Identity. Est. 2025.",
  applicationName: "ZERCO",
  keywords: ["ZERCO", "contemporary menswear", "streetwear", "everyday clothing"],
  openGraph: { type: "website", siteName: "ZERCO", title: "ZERCO — Wear Your Identity", description: "Contemporary streetwear and considered everyday clothing." },
  twitter: { card: "summary_large_image", title: "ZERCO — Wear Your Identity", description: "Contemporary streetwear and considered everyday clothing." },
  robots: isLaunchEnabled() ? { index: true, follow: true } : { index: false, follow: false }
};
export const viewport: Viewport = { themeColor: "#f4f3ef", colorScheme: "light", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-IN"><body><a className="skip-link" href="#main-content">Skip to content</a><StoreProvider><SiteHeader /><main id="main-content">{children}</main><SiteFooter /><CartDrawer /></StoreProvider></body></html>;
}
