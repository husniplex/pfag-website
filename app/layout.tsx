import type { Metadata } from "next";
import { Inter, Unbounded } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const unbounded = Unbounded({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-unbounded", display: "swap" });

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
    <html lang="en" className={`${inter.variable} ${unbounded.variable}`}>
      <body>{children}</body>
    </html>
  );
}
