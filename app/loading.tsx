export default function Loading() {
  return <main aria-busy="true" aria-label="Loading Basera page" className="min-h-screen bg-page px-4 py-6 text-ink sm:px-8">
    <p className="sr-only" role="status">Loading page…</p>
    <div aria-hidden="true" className="mx-auto max-w-7xl animate-pulse">
      <div className="flex h-14 items-center justify-between rounded-2xl bg-white/80 px-5">
        <div className="h-8 w-36 rounded-lg bg-brand/10" />
        <div className="hidden gap-4 sm:flex"><div className="h-4 w-20 rounded bg-brand/10" /><div className="h-4 w-24 rounded bg-brand/10" /><div className="h-4 w-16 rounded bg-brand/10" /></div>
      </div>
      <div className="mt-8 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="min-h-72 rounded-3xl bg-white/80 p-6 sm:min-h-96 sm:p-10">
          <div className="h-4 w-32 rounded bg-brand/10" />
          <div className="mt-5 h-10 max-w-lg rounded-xl bg-brand/10" />
          <div className="mt-3 h-5 max-w-md rounded-lg bg-brand/10" />
          <div className="mt-8 h-12 max-w-sm rounded-xl bg-brand/10" />
        </div>
        <div className="min-h-72 rounded-3xl bg-white/80 sm:min-h-96" />
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => <div className="h-48 rounded-2xl bg-white/80" key={index} />)}
      </div>
    </div>
  </main>;
}
