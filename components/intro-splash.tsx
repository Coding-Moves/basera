"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const sessionKey = "basera-intro-splash-seen";

export function IntroSplash() {
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (window.sessionStorage.getItem(sessionKey)) return;
      window.sessionStorage.setItem(sessionKey, "1");
    } catch {
      // Storage can be disabled; the splash still remains short and non-blocking.
    }

    setMounted(true);
    setVisible(true);
    const hideTimer = window.setTimeout(() => setVisible(false), 650);
    const unmountTimer = window.setTimeout(() => setMounted(false), 820);
    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(unmountTimer);
    };
  }, []);

  if (!mounted) return null;
  return <div aria-hidden="true" className={`intro-splash pointer-events-none fixed inset-0 z-[100] grid place-items-center bg-[#F6F2EA] transition-opacity duration-150 motion-reduce:hidden ${visible ? "opacity-100" : "opacity-0"}`}>
    <div className="flex flex-col items-center">
      <Image alt="" className="size-28 sm:size-32" height={100} src="/brand/basera-mark-animated.svg" width={100} />
      <p className="mt-5 text-2xl font-extrabold tracking-[-0.06em] text-[#0F1A17]">Basera</p>
      <p className="mt-1 text-sm text-[#6B756F]">A place to feel at home.</p>
    </div>
  </div>;
}
