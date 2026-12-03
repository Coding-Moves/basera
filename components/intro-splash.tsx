"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export function IntroSplash() {
  const [isVisible, setIsVisible] = useState(true);
  const [isMounted, setIsMounted] = useState(true);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hideTimer = window.setTimeout(() => setIsVisible(false), reducedMotion ? 150 : 1100);
    const unmountTimer = window.setTimeout(
      () => setIsMounted(false),
      reducedMotion ? 250 : 1350,
    );

    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(unmountTimer);
    };
  }, []);

  if (!isMounted) return null;

  return (
    <div
      aria-label="Basera is opening"
      className={`intro-splash fixed inset-0 z-[100] grid place-items-center bg-[#F6F2EA] transition-opacity duration-300 ${
        isVisible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      role="status"
    >
      <div className="flex flex-col items-center">
        <Image
          alt=""
          className="size-28 sm:size-32"
          height={100}
          priority
          src="/brand/basera-mark-animated.svg"
          width={100}
        />
        <p className="mt-5 text-2xl font-extrabold tracking-[-0.06em] text-[#0F1A17]">
          Basera
        </p>
        <p className="mt-1 text-sm text-[#6B756F]">A place to feel at home.</p>
      </div>
    </div>
  );
}
