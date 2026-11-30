import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import Header from "@/components/ui/Header";
import SiteFooter from "@/components/ui/SiteFooter";
import { getHeaderContact } from "@/data/cms-header";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TETRAEDAR",
  metadataBase: new URL("https://tetraedar.pages.dev"),
  openGraph: {
    title: "TETRAEDAR",
    type: "website",
    images: [{ url: "/branding/share-preview-calendar-v1.png", width: 1200, height: 630, alt: "TETRAEDAR" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "TETRAEDAR",
    images: ["/branding/share-preview-calendar-v1.png"],
  },
  icons: {
  icon: [{ url: "/favicon.png?v=3", type: "image/png" }],
  shortcut: "/favicon.png?v=3",
  apple: [{ url: "/favicon.png?v=3", type: "image/png" }],
  },
  description:
    "Сейфове, трезорни решения и системи за сигурност.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bg"
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        inter.variable,
        "font-sans"
      )}
    >
      <body className="min-h-full bg-white text-black">
        <Header contact={getHeaderContact()} />

        {children}
        <SiteFooter />
      </body>
    </html>
  );
}