"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

type Option = { value: string; label: string };

export function FormSelect({
  id,
  label,
  name,
  onChange,
  options,
  className = "",
  icon,
  placeholder = "Choose an option",
  required = false,
  value,
}: {
  id: string;
  label: string;
  name: string;
  onChange: (value: string) => void;
  options: Option[];
  className?: string;
  icon?: ReactNode;
  placeholder?: string;
  required?: boolean;
  value: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const [activeIndex, setActiveIndex] = useState(Math.max(selectedIndex, 0));
  const selected = options[selectedIndex];
  const labelId = `${id}-label`;
  const listboxId = `${id}-listbox`;

  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.focus();
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function showOptions(direction: "first" | "last" = "first") {
    setActiveIndex(direction === "last" ? options.length - 1 : Math.max(selectedIndex, 0));
    setOpen(true);
  }

  function moveActive(index: number) {
    setActiveIndex(Math.min(options.length - 1, Math.max(0, index)));
  }

  function onOptionKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowDown") {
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
      moveActive(options.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    } else if (event.key === "Tab") {
      window.setTimeout(() => setOpen(false), 0);
    }
  }

  return <div className={`relative min-w-0 ${className}`} ref={root}>
    <span className="flex items-center gap-2 text-sm font-semibold text-brand-dark" id={labelId}>{icon ? <span aria-hidden="true" className="text-brand">{icon}</span> : null}<span>{label}{required ? <span aria-hidden="true" className="ml-1 text-danger">*</span> : null}</span></span>
    <input name={name} type="hidden" value={value} />
    <button
      aria-controls={listboxId}
      aria-expanded={open}
      aria-haspopup="listbox"
      aria-labelledby={`${labelId} ${id}-value`}
      aria-required={required}
      className="form-input form-select-trigger mt-2 cursor-pointer gap-3 text-left"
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
    {open ? <div className="form-select-popover absolute inset-x-0 top-full z-30 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-[0_16px_48px_rgba(23,43,53,0.18)]" id={listboxId} aria-labelledby={labelId} role="listbox">
      {options.map((option, index) => {
        const isSelected = option.value === value;
        return <button
          aria-selected={isSelected}
          className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 ${isSelected ? "bg-brand-light font-bold text-brand-dark" : "text-ink hover:bg-page"}`}
          key={option.value}
          tabIndex={activeIndex === index ? 0 : -1}
          onClick={() => {
            onChange(option.value);
            setOpen(false);
            trigger.current?.focus();
          }}
          onKeyDown={(event) => onOptionKeyDown(event, index)}
          ref={(element) => { optionRefs.current[index] = element; }}
          role="option"
          type="button"
        >
          <span>{option.label}</span>
          {isSelected ? <Check aria-hidden="true" className="shrink-0 text-brand" size={17} /> : null}
        </button>;
      })}
    </div> : null}
  </div>;
}
