import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Basera | Find your home",
    short_name: "Basera",
    description: "A rental home marketplace for Multan, Pakistan.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F6F2EA",
    theme_color: "#0B4D3E",
    orientation: "portrait-primary",
    categories: ["housing", "lifestyle"],
    icons: [
      {
        src: "/icons/basera-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/basera-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/basera-192-maskable.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/basera-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
