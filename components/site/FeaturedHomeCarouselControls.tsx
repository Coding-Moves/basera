"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";

function moveRail(direction: -1 | 1) {
  const element = document.getElementById("featured-home-rail");
  if (!element) return;
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
  element.scrollBy({ left: direction * Math.min(element.clientWidth * 0.82, 640), behavior });
}

export function FeaturedHomeCarouselControls() {
  return <>
    <button aria-label="Scroll to previous sample home" className="carousel-arrow" onClick={() => moveRail(-1)} type="button"><ArrowLeft aria-hidden="true" size={18} /></button>
    <button aria-label="Scroll to next sample home" className="carousel-arrow" onClick={() => moveRail(1)} type="button"><ArrowRight aria-hidden="true" size={18} /></button>
  </>;
}
