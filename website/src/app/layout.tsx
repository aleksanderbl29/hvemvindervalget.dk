import type { Metadata, Viewport } from "next";
import { Theme } from "@radix-ui/themes";
import "./globals.css";
import { Providers } from "./providers";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { UmamiAnalytics } from "@/lib/analytics";
import { currentElection } from "@/lib/config";


export const metadata: Metadata = {
  metadataBase: new URL("https://www.hvemvindervalget.dk"),
  title: {
    default: `Hvem vinder valget? | ${currentElection.name}`,
    template: `Hvem vinder valget? | ${currentElection.name}`,
  },
  description:
    `Meningsmålinger og vægtet gennemsnit for ${currentElection.name.toLowerCase()}. Følg partiernes opbakning og læs om metoden.`,
  authors: [{ name: "Aleksander Bang-Larsen" }],
  openGraph: {
    title: `Hvem vinder valget? | ${currentElection.name}`,
    description:
      `Meningsmålinger og vægtet gennemsnit for ${currentElection.name.toLowerCase()}. Følg partiernes opbakning og læs om metoden.`,
    url: "https://www.hvemvindervalget.dk",
    siteName: "Hvem vinder valget?",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Hvem vinder valget? | ${currentElection.name}`,
    description:
      `Meningsmålinger og vægtet gennemsnit for ${currentElection.name.toLowerCase()}. Følg partiernes opbakning og læs om metoden.`,
  },
};

export const viewport: Viewport = {
  themeColor: "#fafaf8",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="da">
      <body className="antialiased">
        <Providers>
          <Theme
            accentColor="teal"
            grayColor="slate"
            panelBackground="solid"
            radius="small"
          >
            <div className="flex min-h-screen flex-col">
              <SiteHeader />
              <div className="flex-1">{children}</div>
              <SiteFooter />
            </div>
          </Theme>
        </Providers>
        <UmamiAnalytics />
      </body>
    </html>
  );
}
