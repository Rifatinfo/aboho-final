import type { Metadata } from "next";
import { AuthProvider } from "@/components/providers/auth-provider";
import { SiteDataProvider } from "@/components/providers/site-data";
import { getSite } from "@/lib/cms";
import { loadSiteData } from "@/lib/site-data";
import { THEME_INIT_SCRIPT } from "@/lib/theme-script";
import "./globals.css";

import { SiteFooter } from "@/components/footer/SiteFooter";
import { SiteHeader } from "@/components/layout/header/siteHeader";

// Share previews need absolute image URLs. Set NEXT_PUBLIC_SITE_URL to the live domain (e.g. https://abahu.net).
const metadataBase = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");

/** Site-wide title template, description and share image come from CMS › SEO › Site defaults. */
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const seo = site.ok ? site.data.settings.seo : null;
  const name = site.ok ? site.data.settings.site.name : "আবহ";
  return {
    metadataBase,
    openGraph: { type: "website", locale: "bn_BD", siteName: name, ...(seo?.ogImage && { images: [{ url: seo.ogImage.url }] }) },
    twitter: { card: "summary_large_image", ...(seo?.twitterHandle && { site: seo.twitterHandle }) },
    title: { default: seo?.defaultTitle || "আবহ — বহুমাত্রিক দৃষ্টিকোণ", template: seo?.titleTemplate || "%s · আবহ" },
    description: seo?.defaultDescription ?? "",
    ...(seo?.keywords.length && { keywords: seo.keywords }),
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const siteData = await loadSiteData();
  return (
    // suppressHydrationWarning: the theme script sets class/style on <html> before React hydrates.
    <html lang="bn" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Applies the saved (or device) theme before the first paint: no white flash in dark mode. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      {/* Grammarly can inject attributes on body before React hydrates. */}
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        <SiteDataProvider value={siteData}>
          <AuthProvider>
            <SiteHeader />
            {/* Full-width: each section sets its own background and inner max-width. flex-1 keeps the footer at the bottom on short pages. */}
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </AuthProvider>
        </SiteDataProvider>
      </body>
    </html>
  );
}
