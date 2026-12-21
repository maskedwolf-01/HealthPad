import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/context/LanguageContext";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://healthpad-omega.vercel.app"),
  title: {
    default: "HealthPad — Unified Records. DHIS2 Ready.",
    template: "%s | HealthPad",
  },
  description:
    "Unified digital patient records and automated DHIS2-ready reporting for Nigerian PHCCs, with lifelong HP-XXXX-NG IDs, QR cards, and human-verified AI digitization.",
  openGraph: {
    title: "HealthPad — Unified Records. DHIS2 Ready.",
    description:
      "Eliminate duplicate folders and manual tally bottlenecks with human-in-the-loop AI digitization, offline sync, and NDPA-aligned access controls.",
    url: "https://healthpad-omega.vercel.app",
    siteName: "HealthPad",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HealthPad — Unified Records. DHIS2 Ready.",
    description:
      "Digital patient records and automated monthly PHCC reporting for Nigeria.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={manrope.variable}>
      <body className="font-sans antialiased bg-white text-[#0A1628]">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
