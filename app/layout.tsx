import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Basera | Rental homes in Multan",
  description:
    "Basera is a rental home marketplace being built for tenants, property owners and local dealers in Multan, Pakistan.",
  applicationName: "Basera",
  appleWebApp: {
    capable: true,
    title: "Basera",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/basera-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/basera-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#f5f7f4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${plusJakartaSans.variable} antialiased`}>{children}</body>
    </html>
  );
}
