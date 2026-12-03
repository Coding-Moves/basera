/** Static landing-page examples only. Photos are licensed stock examples, not local listings. */
export const landingAreas = [
  { name: "Bosan Road", slug: "bosan-road", photo: "/images/landing/sample-south-asian-living-room.webp", photoAlt: "Sample living room in a South Asian home", tone: "from-[#D4A256]/35 to-[#0B4D3E]/10" },
  { name: "Cantt", slug: "cantt", photo: "/images/landing/sample-home-exterior.webp", photoAlt: "Sample house exterior", tone: "from-[#0B4D3E]/20 to-[#D4A256]/25" },
  { name: "Gulgasht", slug: "gulgasht", photo: "/images/landing/sample-apartment-living-room.webp", photoAlt: "Sample apartment living room", tone: "from-[#13664F]/25 to-[#D4A256]/20" },
  { name: "DHA", slug: "dha", photo: "/images/landing/sample-apartment-balconies.webp", photoAlt: "Sample apartment building with balconies", tone: "from-[#D4A256]/25 to-[#0B4D3E]/20" },
  { name: "Model Town", slug: "model-town", photo: "/images/landing/sample-traditional-living-room.webp", photoAlt: "Sample living room with a ceiling fan", tone: "from-[#0B4D3E]/15 to-[#D4A256]/30" },
  { name: "Wapda Town", slug: "wapda-town", photo: "/images/landing/sample-bedroom.webp", photoAlt: "Sample bedroom interior", tone: "from-[#13664F]/20 to-[#D4A256]/30" },
  { name: "Near NFC IET", slug: "near-nfc-iet", photo: "/images/landing/sample-kitchen.webp", photoAlt: "Sample apartment kitchen and dining area", tone: "from-[#D4A256]/30 to-[#13664F]/15" },
  { name: "Shah Rukn-e-Alam", slug: "shah-rukn-e-alam", photo: "/images/landing/sample-modern-living-room.webp", photoAlt: "Sample contemporary living room", tone: "from-[#0B4D3E]/20 to-[#D4A256]/25" },
] as const;

export const demoHomes = [
  { id: "sample-bosan", title: "A bright two-bedroom home", area: "Bosan Road", rent: 42000, beds: 2, baths: 2, kind: "House" },
  { id: "sample-cantt", title: "A calm place near the park", area: "Cantt", rent: 55000, beds: 3, baths: 2, kind: "Portion" },
  { id: "sample-gulgasht", title: "A furnished city apartment", area: "Gulgasht", rent: 38000, beds: 2, baths: 1, kind: "Flat" },
  { id: "sample-model-town", title: "A roomy family home", area: "Model Town", rent: 64000, beds: 3, baths: 3, kind: "House" },
] as const;

export const packagePlans = [
  { name: "Starter", price: "Free", detail: "1 listing · no boosts" },
  { name: "Standard", price: "Rs 2,500", detail: "5 listings · 1 boost" },
  { name: "Pro", price: "Rs 6,000", detail: "20 listings · 5 boosts", featured: true },
  { name: "Agency", price: "Rs 15,000", detail: "Unlimited listings · 15 boosts" },
] as const;
