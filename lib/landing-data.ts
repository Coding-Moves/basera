/** Static landing-page examples only. Photos are licensed stock examples, not local listings. */
export const landingAreas = [
  { name: "Bosan Road", slug: "bosan-road", photo: "/images/areas/area-bosan-road.jpg", photoAlt: "Illustrated placeholder for the Bosan Road neighborhood", tone: "from-[#D4A256]/35 to-[#0B4D3E]/10" },
  { name: "Cantt", slug: "cantt", photo: "/images/areas/area-cantt.jpg", photoAlt: "Illustrated placeholder for the Cantt neighborhood", tone: "from-[#0B4D3E]/20 to-[#D4A256]/25" },
  { name: "Gulgasht", slug: "gulgasht", photo: "/images/areas/area-gulgasht.jpg", photoAlt: "Illustrated placeholder for the Gulgasht neighborhood", tone: "from-[#13664F]/25 to-[#D4A256]/20" },
  { name: "DHA", slug: "dha", photo: "/images/areas/area-dha.jpg", photoAlt: "Illustrated placeholder for the DHA neighborhood", tone: "from-[#D4A256]/25 to-[#0B4D3E]/20" },
  { name: "Model Town", slug: "model-town", photo: "/images/areas/area-model-town.jpg", photoAlt: "Illustrated placeholder for the Model Town neighborhood", tone: "from-[#0B4D3E]/15 to-[#D4A256]/30" },
  { name: "Wapda Town", slug: "wapda-town", photo: "/images/areas/area-wapda-town.jpg", photoAlt: "Illustrated placeholder for the Wapda Town neighborhood", tone: "from-[#13664F]/20 to-[#D4A256]/30" },
  { name: "Near NFC IET", slug: "near-nfc-iet", photo: "/images/areas/area-near-nfc-iet.jpg", photoAlt: "Illustrated placeholder for the Near NFC IET neighborhood", tone: "from-[#D4A256]/30 to-[#13664F]/15" },
  { name: "Shah Rukn-e-Alam", slug: "shah-rukn-e-alam", photo: "/images/areas/area-shah-rukn-e-alam.jpg", photoAlt: "Illustrated placeholder for the Shah Rukn-e-Alam neighborhood", tone: "from-[#0B4D3E]/20 to-[#D4A256]/25" },
] as const;

export const demoHomes = [
  { id: "sample-bosan", title: "A bright two-bedroom home", area: "Bosan Road", rent: 42000, beds: 2, baths: 2, kind: "House" },
  { id: "sample-cantt", title: "A calm place near the park", area: "Cantt", rent: 55000, beds: 3, baths: 2, kind: "Portion" },
  { id: "sample-gulgasht", title: "A furnished city apartment", area: "Gulgasht", rent: 38000, beds: 2, baths: 1, kind: "Flat" },
  { id: "sample-model-town", title: "A roomy family home", area: "Model Town", rent: 64000, beds: 3, baths: 3, kind: "House" },
] as const;
