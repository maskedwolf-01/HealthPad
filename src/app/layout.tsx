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
  title: "HealthPad — Your Health. Unified.",
  description:
    "A unified digital health passport for Africa. Keep your medical history secure and instantly verifiable via QR scan.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={manrope.variable}>
      <body className="font-sans antialiased bg-white text-[#101010]">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
