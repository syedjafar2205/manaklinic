import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ManaKlinic — Hospital & Clinic Automation Platform",
  description: "Isolated hospital dashboards, Telugu/Hindi AI voice receptionist, WhatsApp automation & live zero-PII queue tracking.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
