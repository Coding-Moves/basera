"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Images } from "lucide-react";
import { useState } from "react";

export function ListingPhotoGallery({ photos, title }: { photos: string[]; title: string }) {
  const [selected, setSelected] = useState(0);
  if (!photos.length) return <div aria-label="No home photos yet" className="grid aspect-[4/3] place-items-center rounded-3xl bg-brand-light text-brand/50"><div className="text-center"><Images aria-hidden="true" className="mx-auto" size={42} /><p className="mt-2 text-sm font-semibold">Photos coming soon</p></div></div>;

  const move = (direction: -1 | 1) => setSelected((current) => (current + direction + photos.length) % photos.length);
  const currentUrl = photos[selected];
  return <section aria-label={`${title} photos`} className="min-w-0">
    <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-brand-light sm:aspect-[16/8]">
      <span className="absolute left-3 top-3 z-10 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-dark shadow-sm">Live</span>
      <Image alt={`${title}, photo ${selected + 1} of ${photos.length}`} className="object-cover" fill fetchPriority={selected === 0 ? "high" : "auto"} priority={selected === 0} quality={75} sizes="(min-width: 1024px) 1200px, 100vw" src={currentUrl} />
      {photos.length > 1 ? <>
        <button aria-label="Previous photo" className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/60 bg-white/90 text-brand-dark shadow-md transition hover:bg-white" onClick={() => move(-1)} type="button"><ChevronLeft aria-hidden="true" size={22} /></button>
        <button aria-label="Next photo" className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/60 bg-white/90 text-brand-dark shadow-md transition hover:bg-white" onClick={() => move(1)} type="button"><ChevronRight aria-hidden="true" size={22} /></button>
      </> : null}
      <span aria-live="polite" className="absolute bottom-3 right-3 rounded-full bg-ink/80 px-3 py-1.5 text-xs font-bold text-white">{selected + 1} / {photos.length}</span>
    </div>
    {photos.length > 1 ? <div aria-label="Choose a photo" className="mt-3 flex gap-2 overflow-x-auto pb-1">
      {photos.map((url, index) => <button aria-current={selected === index ? "true" : undefined} aria-label={`Show photo ${index + 1}`} className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 sm:h-20 sm:w-28 ${selected === index ? "border-brand" : "border-transparent opacity-75 hover:opacity-100"}`} key={url} onClick={() => setSelected(index)} type="button"><Image alt="" aria-hidden="true" className="object-cover" fill loading="lazy" sizes="112px" src={url} /></button>)}
    </div> : null}
  </section>;
}
