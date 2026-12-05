import type { CSSProperties, ReactNode } from "react";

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
  return <div
    className={className}
    data-reveal-direction={direction}
    data-reveal-state="visible"
    data-scroll-reveal
    style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
  >{children}</div>;
}
