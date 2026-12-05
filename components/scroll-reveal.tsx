"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type RevealDirection = "left" | "right" | "up";

export function ScrollReveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: RevealDirection;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      element.dataset.revealState = "visible";
      return;
    }

    element.dataset.revealState = "pending";
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      element.dataset.revealState = "visible";
      observer.unobserve(element);
    }, { threshold: 0.2 });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div
    className={className}
    data-reveal-direction={direction}
    data-reveal-state="ready"
    data-scroll-reveal
    ref={ref}
    style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
  >{children}</div>;
}
