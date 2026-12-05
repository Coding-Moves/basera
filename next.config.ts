import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-to-img", "tesseract.js", "@tesseract.js-data/eng"],
  async redirects() {
    return [{ source: "/docs", destination: "/#how-it-works", permanent: true }];
  },
};

export default nextConfig;
