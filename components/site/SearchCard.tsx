"use client";

import Link from "next/link";
import { ArrowRight, BedDouble, MapPin, Search } from "lucide-react";
import { useId, useState } from "react";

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
  const [budget, setBudget] = useState("");
  const id = useId();
  const selectedBudget = budgets.find((option) => option.value === budget) ?? budgets[0];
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
      <label className="hero-search-field">
        <span><MapPin aria-hidden="true" size={15} />Area</span>
        <select className="hero-search-select" defaultValue="" name="area">
          <option value="">All Multan</option>
          {areas.map((area) => <option key={area.slug} value={area.slug}>{area.name}</option>)}
        </select>
      </label>
      <label className="hero-search-field">
        <span>Budget</span>
        <select className="hero-search-select" onChange={(event) => setBudget(event.target.value)} value={budget}>
          {budgets.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <label className="hero-search-field">
        <span><BedDouble aria-hidden="true" size={15} />Beds</span>
        <select className="hero-search-select" defaultValue="" name="beds">
          <option value="">Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option>
        </select>
      </label>
      <button className="hero-search-submit" type="submit"><Search aria-hidden="true" size={17} />Search <ArrowRight aria-hidden="true" size={16} /></button>
    </form>
    <Link className="hero-more-filters" href="/search">More filters <ArrowRight aria-hidden="true" size={15} /></Link>
  </div>;
}
