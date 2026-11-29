import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const display = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://pfag.com.gh"),
  title: { default: "PFAG | Professional Footballers' Association of Ghana", template: "%s | PFAG" },
  description:
    "The players' union for professional footballers in Ghana and Ghanaians playing abroad, current and former. Membership, contracts, welfare, resources and news.",
  icons: { icon: "/pfag-logo.png" },
  openGraph: { siteName: "PFAG", type: "website", images: ["/pfag-logo.png"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
