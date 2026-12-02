import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Basera | Rental homes in Multan",
    short_name: "Basera",
    description:
      "Find a rental home in Multan with Basera, a place for tenants, property owners and local dealers.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f7f4",
    theme_color: "#f5f7f4",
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
        src: "/icons/basera-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
