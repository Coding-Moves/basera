export function RetryNotice({ message, href }: { message: string; href: string }) {
  return <div aria-live="assertive" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900" role="alert">
    <p>{message}</p>
    <a className="min-h-10 shrink-0 rounded-lg border border-red-300 bg-white px-3 py-1.5 font-bold text-red-900 underline underline-offset-2 hover:bg-red-100" href={href}>Try again</a>
  </div>;
}
