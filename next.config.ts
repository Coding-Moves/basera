import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const supabaseStorageUrl = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : undefined;
  } catch {
    return undefined;
  }
})();

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseStorageUrl ? [{
      protocol: supabaseStorageUrl.protocol.slice(0, -1) as "http" | "https",
      hostname: supabaseStorageUrl.hostname,
      port: supabaseStorageUrl.port,
      pathname: "/storage/v1/object/public/**",
    }] : [],
  },
  serverExternalPackages: ["pdf-to-img", "tesseract.js", "@tesseract.js-data/eng"],
  outputFileTracingIncludes: {
    "/api/kyc/verify": [
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
      "./node_modules/@tesseract.js-data/eng/**/*",
      // Tesseract starts its OCR worker from a worker thread, so Next's
      // static tracer cannot follow the runtime worker path or WASM core.
      "./node_modules/tesseract.js/src/**/*",
      "./node_modules/tesseract.js/package.json",
      // Tesseract's Node worker selects a core at runtime based on CPU SIMD
      // support and currently requests the non-LSTM core filenames.
      "./node_modules/tesseract.js-core/tesseract-core.js*",
      "./node_modules/tesseract.js-core/tesseract-core.wasm*",
      "./node_modules/tesseract.js-core/tesseract-core-simd.*",
      "./node_modules/tesseract.js-core/tesseract-core-relaxedsimd.*",
      "./node_modules/wasm-feature-detect/**/*",
      "./node_modules/bmp-js/**/*",
      "./node_modules/@napi-rs/canvas/**/*",
      "./node_modules/@napi-rs/canvas-linux-x64-gnu/**/*",
      "./node_modules/pdfjs-dist/package.json",
      "./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
      "./node_modules/pdfjs-dist/cmaps/**/*",
      "./node_modules/pdfjs-dist/standard_fonts/**/*",
      "./node_modules/pdfjs-dist/wasm/**/*",
    ],
  },
  async redirects() {
    return [{ source: "/docs", destination: "/#how-it-works", permanent: true }];
  },
};

const hasSentryUploadCredentials = Boolean(
  process.env.SENTRY_AUTH_TOKEN && process.env.SENTRY_ORG && process.env.SENTRY_PROJECT,
);

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  telemetry: false,
  widenClientFileUpload: hasSentryUploadCredentials,
});
