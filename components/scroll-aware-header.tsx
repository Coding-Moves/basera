"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function ScrollAwareHeader({ children, overlayOnTop = false, keepVisible = false }: { children: ReactNode; overlayOnTop?: boolean; keepVisible?: boolean }) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(!overlayOnTop);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let previousY = window.scrollY;
    let frame = 0;

    function onScroll() {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        const delta = currentY - previousY;
        const menuOpen = headerRef.current?.querySelector("details[open], [data-menu-open='true']");
        const hasFocus = headerRef.current?.contains(document.activeElement);

        setScrolled(!overlayOnTop || currentY > 24);
        if (keepVisible || currentY < 96 || menuOpen || hasFocus) setHidden(false);
        else if (delta > 8) setHidden(true);
        else if (delta < -8) setHidden(false);

        previousY = currentY;
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [keepVisible, overlayOnTop]);

  return <>
    <div aria-hidden="true" className={overlayOnTop ? "h-0" : "h-16"} />
    <header
      aria-hidden={hidden}
      className={`fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl transition-[transform,background-color,border-color] duration-200 ease-out motion-reduce:transition-none ${scrolled ? "border-line/75 bg-page/85 text-ink shadow-[0_5px_24px_rgba(23,43,53,0.05)]" : "border-transparent bg-transparent text-[#F6F2EA] shadow-none"} ${hidden ? "pointer-events-none -translate-y-full" : "translate-y-0"}`}
      data-scrolled={scrolled}
      inert={hidden}
      ref={headerRef}
    >
      <div className={`site-shell navbar-inner flex items-center justify-between gap-3 transition-[min-height] duration-200 ${scrolled ? "min-h-16" : "min-h-[72px]"}`}>{children}</div>
    </header>
  </>;
}
