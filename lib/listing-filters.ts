export const furnishingOptions = [
  { value: "", label: "Any furnishing" },
  { value: "unfurnished", label: "Unfurnished" },
  { value: "semi", label: "Semi-furnished" },
  { value: "furnished", label: "Furnished" },
] as const;

export const amenityOptions = [
  { value: "parking", label: "Parking" },
  { value: "backup_power", label: "Backup power" },
  { value: "security", label: "Security" },
  { value: "lift", label: "Lift" },
  { value: "water_supply", label: "Reliable water" },
  { value: "internet", label: "Internet" },
] as const;

export type FurnishingFilter = Exclude<typeof furnishingOptions[number]["value"], "">;
export type AmenityFilter = typeof amenityOptions[number]["value"];

export const furnishingFilters = new Set<FurnishingFilter>(
  furnishingOptions.map((option) => option.value).filter((value): value is FurnishingFilter => value !== ""),
);
export const amenityFilters = new Set<AmenityFilter>(amenityOptions.map((option) => option.value));
