import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-figtree",
});

export const metadata: Metadata = {
  title: "ManaKlinic — Clinic phone and queue automation",
  description:
    "Patients call in Telugu or Hindi, receive a shift token on WhatsApp, track their live queue, and get reports after the visit.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={figtree.variable}>
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
