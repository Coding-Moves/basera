"use client";

import { ApplicationError } from "@/components/application-error";
import "./globals.css";

export default function GlobalError({ error, reset }: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <html lang="en"><body className="bg-page antialiased">
    <ApplicationError error={error} reset={reset} />
  </body></html>;
}
