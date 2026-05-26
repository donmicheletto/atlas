import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TopBar } from "@/components/design/TopBar";
import { Sidebar, type SidebarBrand } from "@/components/design/Sidebar";
import { OnboardFlow } from "@/components/design/OnboardFlow";
import { OnboardShortcut } from "@/components/design/OnboardShortcut";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";
import { listBrands } from "@/lib/storage";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_TAGLINE,
};

export const dynamic = "force-dynamic";

async function loadSidebarBrands(): Promise<SidebarBrand[]> {
  const brands = (await listBrands()).filter((b) => !b.archived);
  return brands
    .map((b) => ({ slug: b.slug, name: b.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const brands = await loadSidebarBrands();

  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable}`}
    >
      <body>
        <div id="app">
          <TopBar />
          <div className="shell">
            <Sidebar brands={brands} />
            <main className="shell-main">{children}</main>
          </div>
        </div>
        <OnboardFlow />
        <OnboardShortcut />
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
