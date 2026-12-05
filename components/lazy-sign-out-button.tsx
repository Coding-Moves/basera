"use client";

import dynamic from "next/dynamic";

export const LazySignOutButton = dynamic(
  () => import("@/components/sign-out-button").then((module) => module.SignOutButton),
  { ssr: false, loading: () => <span aria-hidden="true" className="inline-flex min-h-11 min-w-[88px]" /> },
);
