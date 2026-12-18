import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import { Theme } from "@radix-ui/themes";
import "./globals.css";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { UmamiAnalytics } from "@/lib/analytics";
import { currentElection } from "@/lib/config";

const montserrat = Montserrat({
  subsets: ["latin"],
});

const SITE_NAME = "Hvem vinder valget?";
const SITE_URL = "https://www.hvemvindervalget.dk";
const TITLE = `${SITE_NAME} | ${currentElection.name}`;
const DESCRIPTION = `Valgprognoser for ${currentElection.name.toLowerCase()}. Kombinerer meningsmålinger, sociodemografi og historiske valg.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s | ${SITE_NAME}` },
  description: DESCRIPTION,
  authors: [{ name: "Aleksander Bang-Larsen" }],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#06162b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="da" className={montserrat.className}>
      <body className="antialiased bg-slate-50 text-slate-900">
        <Theme accentColor="iris" grayColor="slate" panelBackground="solid" radius="large">
          <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </div>
        </Theme>
        <UmamiAnalytics />
      </body>
    </html>
  );
}
