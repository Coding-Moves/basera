import Link from "next/link";
import { BedDouble, MapPin } from "lucide-react";

export type ListingCardData = {
  id: string;
  title: string;
  type: string;
  rent: number;
  advance: number;
  beds: number;
  baths: number;
  area: string;
  photo: string | null;
};

export function ListingCard({ listing }: { listing: ListingCardData }) {
  return <Link className="group overflow-hidden rounded-3xl border border-line bg-white shadow-[0_10px_30px_rgba(20,32,28,0.04)] transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(20,32,28,0.1)]" href={`/p/${listing.id}`}>
    <div className="aspect-[4/3] overflow-hidden bg-brand-light">
      {listing.photo ? <div aria-label="Rental home photo" className="h-full w-full bg-cover bg-center transition duration-500 group-hover:scale-[1.03]" role="img" style={{ backgroundImage: `url("${listing.photo.replaceAll('"', '')}")` }} /> : <div className="grid h-full place-items-center text-5xl text-brand/40" aria-label="No property photo">⌂</div>}
    </div>
    <div className="p-5"><p className="text-xl font-extrabold text-brand-dark">Rs {listing.rent.toLocaleString()}<span className="ml-1 text-xs font-semibold text-muted">/ month</span></p><h2 className="mt-2 line-clamp-1 text-base font-bold">{listing.title}</h2><p className="mt-2 flex items-center gap-1.5 text-sm text-muted"><MapPin aria-hidden="true" size={15} />{listing.area}, Multan</p><div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs font-semibold text-muted"><span className="capitalize">{listing.type}</span><span className="inline-flex items-center gap-1"><BedDouble aria-hidden="true" size={14} />{listing.beds} beds · {listing.baths} baths</span></div></div>
  </Link>;
}
