import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-to-img", "tesseract.js", "@tesseract.js-data/eng"],
  outputFileTracingIncludes: {
    "/api/kyc/verify": [
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
      "./node_modules/@tesseract.js-data/eng/**/*",
    ],
  },
  async redirects() {
    return [{ source: "/docs", destination: "/#how-it-works", permanent: true }];
  },
};

export default nextConfig;
