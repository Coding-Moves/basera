"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type WheelEvent } from "react";

type Option = { value: string; label: string };

export function FormSelect({
  id,
  label,
  name,
  onChange,
  options,
  className = "",
  triggerClassName = "",
  labelClassName = "",
  icon,
  placeholder = "Choose an option",
  required = false,
  searchable = false,
  value,
}: {
  id: string;
  label: string;
  name?: string;
  onChange: (value: string) => void;
  options: Option[];
  className?: string;
  triggerClassName?: string;
  labelClassName?: string;
  icon?: ReactNode;
  placeholder?: string;
  required?: boolean;
  searchable?: boolean;
  value: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const visibleOptions = searchable
    ? options.filter((option) => option.label.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
    : options;
  const selectedIndex = options.findIndex((option) => option.value === value);
  const [activeIndex, setActiveIndex] = useState(Math.max(selectedIndex, 0));
  const selected = options[selectedIndex];
  const labelId = `${id}-label`;
  const listboxId = `${id}-listbox`;

  useEffect(() => {
    if (open && !searchable) optionRefs.current[activeIndex]?.focus();
  }, [activeIndex, open, searchable]);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function showOptions(direction: "first" | "last" = "first") {
    const rect = trigger.current?.getBoundingClientRect();
    if (rect && window.innerHeight - rect.bottom < 280) trigger.current?.scrollIntoView({ block: "center", behavior: "auto" });
    setSearch("");
    setActiveIndex(direction === "last" ? Math.max(options.length - 1, 0) : Math.max(selectedIndex, 0));
    setOpen(true);
    if (searchable) window.requestAnimationFrame(() => searchInput.current?.focus());
  }

  function moveActive(index: number) {
    setActiveIndex(Math.min(visibleOptions.length - 1, Math.max(0, index)));
  }

  function chooseOption(index: number) {
    const option = visibleOptions[index];
    if (!option) return;
    onChange(option.value);
    setSearch("");
    setOpen(false);
    trigger.current?.focus();
  }

  function onOptionKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      chooseOption(index);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(index + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveActive(visibleOptions.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    } else if (event.key === "Tab") {
      window.setTimeout(() => setOpen(false), 0);
    }
  }

  function containWheel(event: WheelEvent<HTMLDivElement>) {
    const list = event.currentTarget;
    const atTop = list.scrollTop <= 0 && event.deltaY < 0;
    const atBottom = list.scrollTop + list.clientHeight >= list.scrollHeight - 1 && event.deltaY > 0;
    if (atTop || atBottom) event.preventDefault();
  }

  function onSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (visibleOptions.length) {
        setActiveIndex(0);
        optionRefs.current[0]?.focus();
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (visibleOptions.length) {
        const lastIndex = visibleOptions.length - 1;
        setActiveIndex(lastIndex);
        optionRefs.current[lastIndex]?.focus();
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      chooseOption(activeIndex);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setSearch("");
      setOpen(false);
      trigger.current?.focus();
    } else if (event.key === "Tab") {
      window.setTimeout(() => setOpen(false), 0);
    }
  }

  return <div className={`relative min-w-0 ${className}`} ref={root}>
    <span className={`flex items-center gap-2 text-sm font-semibold text-brand-dark ${labelClassName}`} id={labelId}>{icon ? <span aria-hidden="true" className="text-brand">{icon}</span> : null}<span>{label}{required ? <span aria-hidden="true" className="ml-1 text-danger">*</span> : null}</span></span>
    {name ? <input name={value ? name : undefined} type="hidden" value={value} /> : null}
    <button
      aria-controls={listboxId}
      aria-expanded={open}
      aria-haspopup="listbox"
      aria-labelledby={`${labelId} ${id}-value`}
      aria-required={required}
      className={`form-input form-select-trigger mt-2 cursor-pointer gap-3 text-left ${triggerClassName}`}
      id={id}
      onClick={() => open ? setOpen(false) : showOptions()}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          showOptions();
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          showOptions("last");
        }
      }}
      ref={trigger}
      role="combobox"
      type="button"
    >
      <span className={selected ? "truncate" : "truncate text-muted"} id={`${id}-value`}>{selected?.label ?? placeholder}</span>
      <ChevronDown aria-hidden="true" className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} size={18} />
    </button>
    {open ? <div aria-label={`Choose ${label}`} className="form-select-popover absolute inset-x-0 top-full z-30 mt-2 max-h-64 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-[0_16px_48px_rgba(23,43,53,0.18)]" role="group">
      {searchable ? <div className="border-b border-line p-1 pb-2">
        <input aria-label={`Search ${label}`} autoComplete="off" className="form-input !mt-0 !min-h-10 !py-2 text-sm" onChange={(event) => { setSearch(event.target.value); setActiveIndex(0); }} onKeyDown={onSearchKeyDown} placeholder={`Search ${label.toLocaleLowerCase()}`} ref={searchInput} role="searchbox" type="search" value={search} />
      </div> : null}
      <div className={`filter-option-list overflow-y-auto ${searchable ? "max-h-44" : "max-h-60"}`} id={listboxId} aria-labelledby={labelId} onWheel={containWheel} role="listbox">
      {visibleOptions.map((option, index) => {
        const isSelected = option.value === value;
        return <button
          aria-selected={isSelected}
          className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 ${isSelected ? "bg-brand-light font-bold text-brand-dark" : "text-ink hover:bg-page"}`}
          key={option.value}
          tabIndex={activeIndex === index ? 0 : -1}
          onClick={() => chooseOption(index)}
          onKeyDown={(event) => onOptionKeyDown(event, index)}
          ref={(element) => { optionRefs.current[index] = element; }}
          role="option"
          type="button"
        >
          <span>{option.label}</span>
          {isSelected ? <Check aria-hidden="true" className="shrink-0 text-brand" size={17} /> : null}
        </button>;
      })}
      </div>
      {!visibleOptions.length ? <p className="px-3 py-4 text-sm text-muted">No matching options.</p> : null}
    </div> : null}
  </div>;
}
