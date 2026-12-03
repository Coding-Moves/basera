"use client";

import { ArrowRight, Bath, BedDouble, Check, ChevronDown, MapPin, Search } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { FormSelect } from "@/components/form-select";

type Area = { name: string; slug: string };
type SearchValues = { area?: string; type?: string; min?: string; max?: string; beds?: string; baths?: string };

const propertyOptions = [
  { value: "", label: "Any type" },
  { value: "house", label: "House" },
  { value: "portion", label: "Portion" },
  { value: "flat", label: "Flat" },
  { value: "room", label: "Room" },
  { value: "hostel", label: "Hostel" },
];

const bedroomOptions = [
  { value: "", label: "Any beds" },
  { value: "1", label: "1+ bedroom" },
  { value: "2", label: "2+ bedrooms" },
  { value: "3", label: "3+ bedrooms" },
  { value: "4", label: "4+ bedrooms" },
];

const bathroomOptions = [
  { value: "", label: "Any baths" },
  { value: "1", label: "1+ bathroom" },
  { value: "2", label: "2+ bathrooms" },
  { value: "3", label: "3+ bathrooms" },
  { value: "4", label: "4+ bathrooms" },
];

export function HomeSearchForm({ areas, initialValues = {} }: { areas: Area[]; initialValues?: SearchValues }) {
  const [area, setArea] = useState(initialValues.area ?? "");
  const [propertyType, setPropertyType] = useState(initialValues.type ?? "");
  const [bedrooms, setBedrooms] = useState(initialValues.beds ?? "");
  const [bathrooms, setBathrooms] = useState(initialValues.baths ?? "");
  const [minRent, setMinRent] = useState(initialValues.min ?? "");
  const [maxRent, setMaxRent] = useState(initialValues.max ?? "");
  const [error, setError] = useState("");
  const errorId = "home-search-rent-error";

  function submit(event: FormEvent<HTMLFormElement>) {
    if (minRent && maxRent && Number(minRent) > Number(maxRent)) {
      event.preventDefault();
      setError("Minimum rent must be lower than maximum rent.");
    } else {
      setError("");
    }
  }

  return <form action="/search" className="rounded-2xl border border-white/80 bg-white/[0.97] p-4 text-ink shadow-[0_18px_54px_rgba(10,31,39,0.28)] backdrop-blur-xl sm:rounded-3xl sm:p-6 lg:p-7" method="get" onSubmit={submit}>
    <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Rental search</p>
        <p className="mt-1 text-sm text-muted">Choose an area, home type and budget.</p>
      </div>
      <span className="hidden shrink-0 rounded-full bg-brand-light px-3 py-1.5 text-xs font-bold text-brand-dark sm:inline-flex">Multan, Pakistan</span>
    </div>
    <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-12">
      <AreaPicker areas={areas} className="col-span-full lg:col-span-6 xl:col-span-5" onChange={setArea} value={area} />
      <FormSelect className="lg:col-span-6 xl:col-span-3" id="home-property-type" label="Property type" name="type" onChange={setPropertyType} options={propertyOptions} placeholder="Any type" value={propertyType} />
      <FormSelect className="lg:col-span-3 xl:col-span-2" icon={<BedDouble size={17} />} id="home-bedrooms" label="Bedrooms" name="beds" onChange={setBedrooms} options={bedroomOptions} placeholder="Any beds" value={bedrooms} />
      <FormSelect className="lg:col-span-3 xl:col-span-2" icon={<Bath size={17} />} id="home-bathrooms" label="Bathrooms" name="baths" onChange={setBathrooms} options={bathroomOptions} placeholder="Any baths" value={bathrooms} />
      <NumericFilter errorId={error ? errorId : undefined} id="home-rent-min" invalid={Boolean(error)} label="Min rent" name="min" onChange={(value) => { setMinRent(value); setError(""); }} placeholder="No min" value={minRent} />
      <NumericFilter errorId={error ? errorId : undefined} id="home-rent-max" invalid={Boolean(error)} label="Max rent" name="max" onChange={(value) => { setMaxRent(value); setError(""); }} placeholder="No max" value={maxRent} />
      <div className="col-span-full flex items-end lg:col-span-12 xl:col-span-4">
        <button className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:translate-y-0" type="submit">
          Search homes <ArrowRight aria-hidden="true" size={17} />
        </button>
      </div>
    </div>
    {error ? <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-danger" id={errorId} role="alert">{error}</p> : null}
  </form>;
}

function NumericFilter({ errorId, invalid, id, label, name, onChange, placeholder, value }: { errorId?: string; invalid?: boolean; id: string; label: string; name: string; onChange: (value: string) => void; placeholder: string; value: string }) {
  return <label className="block min-w-0 lg:col-span-3 xl:col-span-4" htmlFor={id}>
    <span className="block text-sm font-semibold">{label} <span className="font-normal text-muted">(Rs)</span></span>
    <span className="relative mt-2 block">
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-muted">Rs</span>
      <input aria-describedby={errorId} aria-invalid={invalid || undefined} autoComplete="off" className="form-input numeric-filter-input" id={id} inputMode="numeric" maxLength={9} name={name} onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 9))} pattern="[0-9]*" placeholder={placeholder} type="text" value={value} />
    </span>
  </label>;
}

function AreaPicker({ areas, className = "", onChange, value }: { areas: Area[]; className?: string; onChange: (value: string) => void; value: string }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const items = [{ name: "All Multan", slug: "" }, ...areas];
  const filtered = items.filter((item) => item.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const selectedIndex = items.findIndex((item) => item.slug === value);
  const selected = items[selectedIndex] ?? items[0];
  const labelId = `${id}-label`;
  const listId = `${id}-list`;

  useEffect(() => {
    if (open) searchInput.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    }
    document.addEventListener("pointerdown", onOutsidePointer);
    return () => document.removeEventListener("pointerdown", onOutsidePointer);
  }, [open]);

  function close(restoreFocus = false) {
    setOpen(false);
    setSearch("");
    if (restoreFocus) trigger.current?.focus();
  }

  function select(item: Area) {
    onChange(item.slug);
    close(true);
  }

  function moveOption(event: KeyboardEvent<HTMLInputElement>, direction: 1 | -1) {
    if (filtered.length === 0) return;
    event.preventDefault();
    const next = direction === 1 ? 0 : filtered.length - 1;
    setActiveIndex(next);
    optionRefs.current[next]?.focus();
  }

  return <div className={`relative min-w-0 ${className}`} ref={root}>
    <span className="block text-sm font-semibold" id={labelId}>Neighborhood</span>
    <input name="area" type="hidden" value={value} />
    <button aria-controls={listId} aria-expanded={open} aria-haspopup="dialog" aria-labelledby={`${labelId} ${id}-value`} className="form-input form-select-trigger mt-2 cursor-pointer gap-3 text-left" id={`${id}-trigger`} onClick={() => {
      if (open) close();
      else {
        setActiveIndex(Math.max(selectedIndex, 0));
        setOpen(true);
      }
    }} ref={trigger} type="button">
      <span className="flex min-w-0 items-center gap-2">
        <MapPin aria-hidden="true" className="shrink-0 text-brand" size={17} />
        <span className="truncate" id={`${id}-value`}>{selected.name}</span>
      </span>
      <ChevronDown aria-hidden="true" className={`shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} size={18} />
    </button>
    {open ? <div aria-label="Choose a Multan neighborhood" className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-[0_18px_50px_rgba(23,43,53,0.2)]" role="dialog">
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={17} />
        <input aria-label="Search neighborhoods" autoComplete="off" className="form-input !mt-0 pl-10" onChange={(event) => { setSearch(event.target.value); setActiveIndex(0); }} onKeyDown={(event) => {
          if (event.key === "ArrowDown") moveOption(event, 1);
          if (event.key === "Escape") { event.preventDefault(); close(true); }
          if (event.key === "Enter") {
            event.preventDefault();
            const option = filtered[activeIndex] ?? filtered[0];
            if (option) select(option);
          }
        }} placeholder="Search areas in Multan" ref={searchInput} role="searchbox" type="search" value={search} />
      </div>
      <div aria-label="Neighborhoods" className="mt-2 max-h-56 overflow-y-auto" id={listId} role="listbox">
        {filtered.length ? filtered.map((item, index) => <button aria-selected={item.slug === value} className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 ${item.slug === value ? "bg-brand-light font-bold text-brand-dark" : "text-ink hover:bg-page"}`} key={item.slug || "all-multan"} onClick={() => select(item)} onKeyDown={(event) => {
          if (event.key === "ArrowDown") { event.preventDefault(); const next = Math.min(index + 1, filtered.length - 1); setActiveIndex(next); optionRefs.current[next]?.focus(); }
          if (event.key === "ArrowUp") { event.preventDefault(); if (index === 0) searchInput.current?.focus(); else { const previous = index - 1; setActiveIndex(previous); optionRefs.current[previous]?.focus(); } }
          if (event.key === "Escape") { event.preventDefault(); close(true); }
          if (event.key === "Tab") window.setTimeout(() => close(), 0);
        }} ref={(element) => { optionRefs.current[index] = element; }} role="option" tabIndex={activeIndex === index ? 0 : -1} type="button">
          <span>{item.name}</span>{item.slug === value ? <Check aria-hidden="true" className="text-brand" size={16} /> : null}
        </button>) : <p className="px-3 py-5 text-center text-sm text-muted">No neighborhoods found.</p>}
      </div>
      <p className="border-t border-line px-2 pt-2 text-xs text-muted">{filtered.length} {filtered.length === 1 ? "option" : "options"}</p>
    </div> : null}
  </div>;
}
