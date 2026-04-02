import Link from "next/link";

const SECTIONS: Array<{ label: string; href: string }> = [
  { label: "Latest", href: "/" },
  { label: "News", href: "/category/news/" },
  { label: "Politics", href: "/category/news/politics/" },
  { label: "Business", href: "/category/news/business/" },
  { label: "World", href: "/category/news/world/" },
  { label: "Tech", href: "/category/tech/" },
  { label: "Lifestyle", href: "/category/lifestyle/" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="page-shell">
        <div className="flex h-14 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-baseline gap-2">
              <span className="text-lg font-semibold tracking-tight">Eico</span>
              <span className="text-lg font-semibold tracking-tight text-red-700">
                News
              </span>
            </Link>
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <Link
              href="/"
              className="rounded-full bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800"
            >
              Breaking
            </Link>
            <Link
              href="/"
              className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
            >
              Trending
            </Link>
          </div>
        </div>
      </div>

      <nav className="border-t border-zinc-100">
        <div className="page-shell">
          <div className="flex h-11 items-center gap-5 overflow-x-auto text-sm">
            {SECTIONS.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="whitespace-nowrap text-zinc-700 hover:text-zinc-950"
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>
    </header>
  );
}

