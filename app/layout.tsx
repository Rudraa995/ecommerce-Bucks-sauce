import type { Metadata, Viewport } from "next";
import { Anton, Bebas_Neue, DM_Sans, Inter, Inter_Tight, Open_Sans, Oswald } from "next/font/google";
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import { SiteChrome } from "@/components/site-chrome";
import "@flaticon/flaticon-uicons/css/regular/rounded.css";
import "./globals.css";

config.autoAddCss = false;

const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-inter-tight",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-inter",
  display: "swap",
});

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

const oswald = Oswald({
  weight: "700",
  subsets: ["latin"],
  variable: "--font-oswald",
  display: "swap",
});

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-open-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bucks Sauce — Small-Batch Hot Sauce",
  description: "Small-batch BBQ and hot sauces that make other sauces insecure.",
};

export const viewport: Viewport = {
  themeColor: "#100B06",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bebasNeue.variable} ${dmSans.variable} ${interTight.variable} ${inter.variable} ${anton.variable} ${oswald.variable} ${openSans.variable}`}>
      <body className="font-body antialiased">
        <noscript>
          <style>{`
            .intro-overlay { display: none !important; }
            .site-header { opacity: 1 !important; pointer-events: auto !important; }
            .site-header .header-logo-slot { opacity: 1 !important; }
            .marquee-track { animation: none !important; transform: none !important; }
          `}</style>
        </noscript>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
