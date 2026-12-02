import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { IntroSplash } from "@/components/intro-splash";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Basera | Find your home",
    template: "%s · Basera",
  },
  description:
    "Basera is building a better way to find rental homes in Multan, Pakistan.",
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
  themeColor: "#0B4D3E",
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
      <body className={`${plusJakartaSans.variable} antialiased`}>
        <IntroSplash />
        {children}
      </body>
    </html>
  );
}
