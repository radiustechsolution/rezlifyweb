import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { RemoveServiceWorker } from "@/components/pwa/RemoveServiceWorker";
import { PageTracker } from "@/components/analytics/PageTracker";
import { site } from "@/lib/site";
import "./globals.css";
import { AiTopUpDialog } from "@/components/AiTopUpDialog";
import { TwoStepDialog } from "@/components/auth/TwoStepDialog";

// Plus Jakarta Sans (variable, weights 200–800), kept in the project so builds never need
// to reach Google Fonts. Licence: SIL Open Font License (fonts/PlusJakartaSans-OFL.txt).
const jakarta = localFont({
  src: "./fonts/PlusJakartaSans-latin-variable.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name}: ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_NG",
    title: `${site.name}: ${site.tagline}`,
    description: site.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name}: ${site.tagline}`,
    description: site.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#fafaf7",
  // Lets full-screen pages (like an open chat on phones) sit neatly around the notch and home bar.
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
  // Stops iPhones zooming in when a text box is tapped. People can still pinch to zoom.
  maximumScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${jakarta.variable} light`} data-theme="light">
      <body className="min-h-dvh antialiased">
        {children}
        <RemoveServiceWorker />
        <PageTracker />
        <AiTopUpDialog />
        <TwoStepDialog />
      </body>
    </html>
  );
}
