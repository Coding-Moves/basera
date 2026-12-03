import Image from "next/image";
import Link from "next/link";

export function SiteFooter() {
  return <footer className="site-shell border-t border-line py-7 text-sm text-muted sm:py-8">
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <Link aria-label="Basera home" className="inline-flex" href="/">
          <Image alt="Basera" className="h-8 w-auto" height={44} src="/brand/basera-logo-horizontal.svg" width={204} />
        </Link>
        <p className="mt-2 text-sm">A place to feel at home.</p>
      </div>
      <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 font-semibold text-brand-dark">
        <Link className="transition-colors hover:text-brand" href="/docs">How Basera works</Link>
        <Link className="transition-colors hover:text-brand" href="/welcome">List a home</Link>
      </nav>
    </div>
    <div className="mt-6 flex flex-col gap-2 border-t border-line pt-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
      <p>© {new Date().getFullYear()} Basera <span aria-hidden="true">·</span> A project by <a className="font-semibold text-brand-dark hover:underline" href="https://codingmoves.com" rel="noreferrer" target="_blank">Coding Moves</a> <span aria-hidden="true">·</span> <a className="font-semibold text-brand-dark hover:underline" href="https://codingmoves.com" rel="noreferrer" target="_blank">codingmoves.com</a></p>
      <a className="w-fit hover:text-brand-dark hover:underline" href="https://www.pexels.com/photo/woman-in-pink-robe-sitting-on-couch-beside-woman-in-white-long-sleeve-shirt-9345680/" rel="noreferrer" target="_blank">Photo by Anna Pou on Pexels</a>
    </div>
  </footer>;
}
