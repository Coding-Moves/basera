import Link from "next/link";

export function SiteFooter() {
  return <footer className="site-shell flex flex-col gap-4 border-t border-line py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
    <div>
      <p>Basera · A place to call your own</p>
      <p className="mt-1 text-[11px] text-muted">A project by <a className="font-semibold text-brand-dark hover:underline" href="https://codingmoves.com" rel="noreferrer" target="_blank">Coding Moves</a> · <a className="font-semibold text-brand-dark hover:underline" href="https://codingmoves.com" rel="noreferrer" target="_blank">codingmoves.com</a></p>
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      <Link className="font-semibold text-brand-dark hover:underline" href="/docs">Project docs</Link>
      <Link className="font-semibold text-brand-dark hover:underline" href="/welcome">List a home</Link>
      <a className="font-semibold text-brand-dark hover:underline" href="https://www.pexels.com/photo/woman-in-pink-robe-sitting-on-couch-beside-woman-in-white-long-sleeve-shirt-9345680/" rel="noreferrer" target="_blank">Photo: Anna Pou / Pexels</a>
    </div>
  </footer>;
}
