import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-to-img", "tesseract.js", "@tesseract.js-data/eng"],
};

export default nextConfig;
