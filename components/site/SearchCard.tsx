"use client";

import Link from "next/link";
import { ArrowRight, BedDouble, MapPin, Search } from "lucide-react";
import { useId, useState } from "react";
import { FormSelect } from "@/components/form-select";

const categories = [
  { id: "homes", label: "Homes" },
  { id: "rooms", label: "Rooms" },
  { id: "hostels", label: "Hostels" },
] as const;

const budgets = [
  { value: "", label: "Any budget", min: "", max: "" },
  { value: "under-20", label: "Under Rs 20k", min: "", max: "20000" },
  { value: "20-50", label: "Rs 20k–50k", min: "20000", max: "50000" },
  { value: "50-100", label: "Rs 50k–100k", min: "50000", max: "100000" },
  { value: "over-100", label: "Rs 100k+", min: "100000", max: "" },
];

export function SearchCard({ areas }: { areas: { name: string; slug: string }[] }) {
  const [category, setCategory] = useState<(typeof categories)[number]["id"]>("homes");
  const [area, setArea] = useState("");
  const [budget, setBudget] = useState("");
  const [beds, setBeds] = useState("");
  const id = useId();
  const selectedBudget = budgets.find((option) => option.value === budget) ?? budgets[0];
  const areaOptions = [{ value: "", label: "All Multan" }, ...areas.map((item) => ({ value: item.slug, label: item.name }))];
  const budgetOptions = budgets.map(({ value, label }) => ({ value, label }));
  const bedOptions = [{ value: "", label: "Any" }, ...[1, 2, 3, 4].map((value) => ({ value: String(value), label: `${value}+` }))];
  return <div className="landing-search-card mx-auto w-full max-w-[1050px]" id="rental-search">
    <div aria-label="Home category" className="hero-search-tabs" role="tablist">
      {categories.map((item, index) => <button aria-controls={`${id}-panel`} aria-selected={category === item.id} className="hero-search-tab" id={`${id}-${item.id}`} key={item.id} onClick={() => setCategory(item.id)} onKeyDown={(event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
        event.preventDefault();
        const buttons = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role='tab']") ?? []);
        const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
        buttons[nextIndex]?.focus();
        buttons[nextIndex]?.click();
      }} role="tab" tabIndex={category === item.id ? 0 : -1} type="button">{item.label}</button>)}
    </div>
    <form action="/search" aria-labelledby={`${id}-${category}`} className="hero-search-form" id={`${id}-panel`} method="get" role="tabpanel" tabIndex={0}>
      <input name="category" type="hidden" value={category} />
      <input name="min" type="hidden" value={selectedBudget.min} />
      <input name="max" type="hidden" value={selectedBudget.max} />
      <FormSelect className="hero-search-field" icon={<MapPin aria-hidden="true" size={15} />} id={`${id}-area`} label="Area" name="area" onChange={setArea} options={areaOptions} searchable triggerClassName="hero-search-select !mt-0" value={area} />
      <FormSelect className="hero-search-field" id={`${id}-budget`} label="Budget" onChange={setBudget} options={budgetOptions} triggerClassName="hero-search-select !mt-0" value={budget} />
      <FormSelect className="hero-search-field" icon={<BedDouble aria-hidden="true" size={15} />} id={`${id}-beds`} label="Beds" name="beds" onChange={setBeds} options={bedOptions} triggerClassName="hero-search-select !mt-0" value={beds} />
      <button className="hero-search-submit" type="submit"><Search aria-hidden="true" size={17} />Search <ArrowRight aria-hidden="true" size={16} /></button>
    </form>
    <Link className="hero-more-filters" href="/search">More filters <ArrowRight aria-hidden="true" size={15} /></Link>
  </div>;
}
