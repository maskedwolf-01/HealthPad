import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/context/LanguageContext";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
});

const OG_IMAGE = {
  url: "/images/logo-blue.png", // Or swap to a 1200x630 banner in public/images/og-cover.png
  width: 1200,
  height: 630,
  alt: "HealthPad — Unified patient records and clinic workspace",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://healthpad-omega.vercel.app"),
  title: {
    default: "HealthPad — Unified Patient Records & Clinic Workspace",
    template: "%s | HealthPad",
  },
  description:
    "Unified digital patient records for Nigerian PHCCs with lifelong HP-XXXX-NG IDs, QR cards, offline sync, human-verified AI digitization, and DHIS2-ready reporting.",
  openGraph: {
    title: "HealthPad — Unified Patient Records & Clinic Workspace",
    description:
      "Eliminate duplicate folders and manual tally bottlenecks with QR health cards, offline sync, and NDPA-aligned access controls.",
    url: "https://healthpad-omega.vercel.app",
    siteName: "HealthPad",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "HealthPad — Unified Patient Records & Clinic Workspace",
    description:
      "Digital patient records, offline clinic sync, and automated monthly reporting for Nigeria.",
    images: [OG_IMAGE.url],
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
