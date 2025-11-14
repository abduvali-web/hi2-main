import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ConsentProvider } from "@/contexts/ConsentContext";
import ConsentBanner from "@/components/consent/ConsentBanner";
import AnalyticsInit from "@/components/analytics/AnalyticsInit";
import { getLangFromCookies } from "@/i18n/server";
import { getDictionary } from "@/i18n/get-dictionary";
import dynamic from "next/dynamic";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { usePWA } from "@/lib/pwa-utils";
import { useWebVitals } from "@/lib/performance-vitals";

// Note: A full i18n context/provider can be added later if more pages are localized.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * Todo #6: Localized, comprehensive metadata via generateMetadata().
 * Future page-level overrides (pricing/contact/success) can plug in via route-specific metadata.
 */
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLangFromCookies();
  const dict = await getDictionary(lang);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const locale = lang === "ru" ? "ru_RU" : "uz_UZ";
  const ogImage = lang === "ru" ? "/og-ru.png" : "/og-uz.png";

  const fallbackTitle = "Z.ai";
  const fallbackDescription = "AI-powered development with modern React stack";
  const title = (dict.meta?.siteName as string) ?? fallbackTitle;
  const description = (dict.meta?.tagline as string) ?? fallbackDescription;

  return {
    title,
    description,
    metadataBase: new URL(siteUrl),
    openGraph: {
      type: "website",
      locale,
      siteName: title,
      title,
      description,
      url: "/",
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Server-side language detection and dictionary load
  const lang = await getLangFromCookies();
  const dict = await getDictionary(lang);

  return (
    <html lang={lang} suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {/* Enhanced skip navigation links for keyboard users */}
        <nav aria-label="Skip navigation" className="sr-only focus:not-sr-only">
          <a
            href="#main-content"
            className="absolute top-4 left-4 z-50 px-4 py-2 bg-primary text-primary-foreground rounded-md outline-none ring-2 ring-ring ring-offset-2 focus:not-sr-only"
          >
            Skip to main content
          </a>
          <a
            href="#navigation"
            className="absolute top-16 left-4 z-50 px-4 py-2 bg-primary text-primary-foreground rounded-md outline-none ring-2 ring-ring ring-offset-2 focus:not-sr-only"
          >
            Skip to navigation
          </a>
          <a
            href="#footer"
            className="absolute top-28 left-4 z-50 px-4 py-2 bg-primary text-primary-foreground rounded-md outline-none ring-2 ring-ring ring-offset-2 focus:not-sr-only"
          >
            Skip to footer
          </a>
        </nav>

        {/* Enhanced header with proper semantic structure */}
        <header className="w-full border-b bg-background/50 backdrop-blur" role="banner">
          <div className="mx-auto max-w-4xl flex items-center justify-between px-4 py-2">
            <div className="flex items-center gap-2">
              <h1 className="font-semibold text-lg" aria-label="Site name">{dict.meta?.siteName}</h1>
              <p className="text-sm text-muted-foreground" aria-label="Site tagline">{dict.meta?.tagline}</p>
            </div>
            <nav
              id="navigation"
              className="text-sm flex items-center gap-3"
              role="navigation"
              aria-label="Language selection"
              aria-labelledby="language-heading"
            >
              <h2 id="language-heading" className="sr-only">Language Selection</h2>
              {/* Optional lightweight language switch; middleware will set cookie and redirect */}
              <a
                href="?lang=uz"
                className="hover:underline focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded px-2 py-1 min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label="Switch to Uzbek language"
                lang="uz"
                aria-current={lang === 'uz' ? 'page' : undefined}
              >
                UZ
              </a>
              <a
                href="?lang=ru"
                className="hover:underline focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded px-2 py-1 min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label="Switch to Russian language"
                lang="ru"
                aria-current={lang === 'ru' ? 'page' : undefined}
              >
                RU
              </a>
            </nav>
          </div>
        </header>

        <ErrorBoundary>
          <ConsentProvider>
            <main id="main-content" role="main" aria-label="Main content">
              {children}
            </main>
            <AnalyticsInit />
            <ConsentBanner />
          </ConsentProvider>
        </ErrorBoundary>

        <footer id="footer" role="contentinfo" aria-label="Site footer">
          <Toaster />
        </footer>
      </body>
    </html>
  );
}
