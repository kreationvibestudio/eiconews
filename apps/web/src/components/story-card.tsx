import Image from "next/image";
import Link from "next/link";
import { getAuthorName, getExcerpt, getMediaUrl, getPublishedAt, getSlug, getTitle } from "@/lib/strapi-helpers";

type Props = {
  entry: any;
  variant?: "hero" | "stack" | "row" | "mini";
  showImage?: boolean;
  showMeta?: boolean;
};

function formatTime(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString(undefined, { month: "short", day: "numeric" });
}

export function StoryCard({
  entry,
  variant = "row",
  showImage = true,
  showMeta = true,
}: Props) {
  const slug = getSlug(entry);
  const href = `/${slug}/`;
  const title = getTitle(entry);
  const excerpt = getExcerpt(entry);
  const author = getAuthorName(entry);
  const publishedAt = getPublishedAt(entry);
  const time = formatTime(publishedAt);

  const img = getMediaUrl(entry?.featuredImage);
  const unoptimized =
    typeof img === "string" && (img.includes("127.0.0.1") || img.includes("localhost"));

  if (variant === "mini") {
    return (
      <Link href={href} className="block rounded-lg border border-zinc-100 p-3 hover:bg-zinc-50">
        <div className="flex gap-3">
          {showImage && img ? (
            <div className="relative mt-0.5 h-12 w-16 shrink-0 overflow-hidden rounded-md border border-zinc-100 bg-zinc-100">
              <Image
                src={img}
                alt=""
                fill
                className="object-cover"
                sizes="64px"
                unoptimized={unoptimized}
              />
            </div>
          ) : null}
          <div className="min-w-0">
            <div className="line-clamp-2 text-sm font-semibold text-zinc-900">{title}</div>
            {showMeta && (author || time) ? (
              <div className="mt-2 text-xs text-zinc-500">
                {author ? <span className="font-medium text-zinc-600">{author}</span> : null}
                {author && time ? <span> · </span> : null}
                {time ? <span>{time}</span> : null}
              </div>
            ) : null}
          </div>
        </div>
      </Link>
    );
  }

  if (variant === "stack") {
    return (
      <Link href={href} className="block rounded-lg border border-zinc-100 p-4 hover:bg-zinc-50">
        <div className="text-base font-semibold leading-snug text-zinc-900">{title}</div>
        {excerpt ? <div className="mt-2 line-clamp-2 text-sm text-zinc-600">{excerpt}</div> : null}
        {showMeta && (author || time) ? (
          <div className="mt-2 text-xs text-zinc-500">
            {author ? <span className="font-medium text-zinc-600">{author}</span> : null}
            {author && time ? <span> · </span> : null}
            {time ? <span>{time}</span> : null}
          </div>
        ) : null}
      </Link>
    );
  }

  if (variant === "hero") {
    return (
      <div className="grid gap-3">
        {showImage && img ? (
          <Link href={href} className="relative block overflow-hidden rounded-xl border border-zinc-100 bg-zinc-100">
            <div className="relative aspect-[16/9]">
              <Image
                src={img}
                alt=""
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 700px"
                unoptimized={unoptimized}
              />
            </div>
          </Link>
        ) : null}
        <Link href={href} className="text-2xl font-semibold leading-tight tracking-tight hover:underline">
          {title}
        </Link>
        {excerpt ? <p className="line-clamp-3 text-sm text-zinc-600">{excerpt}</p> : null}
        {showMeta && (author || time) ? (
          <div className="text-xs text-zinc-500">
            {author ? <span className="font-medium text-zinc-600">{author}</span> : null}
            {author && time ? <span> · </span> : null}
            {time ? <span>{time}</span> : null}
          </div>
        ) : null}
      </div>
    );
  }

  // row
  return (
    <Link href={href} className="block py-4 hover:bg-zinc-50">
      <div className="flex gap-4">
        {showImage && img ? (
          <div className="relative hidden h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-zinc-100 bg-zinc-100 sm:block">
            <Image
              src={img}
              alt=""
              fill
              className="object-cover"
              sizes="112px"
              unoptimized={unoptimized}
            />
          </div>
        ) : null}
        <div className="min-w-0">
          <div className="text-base font-semibold leading-snug text-zinc-900">{title}</div>
          {excerpt ? <div className="mt-1 line-clamp-2 text-sm text-zinc-600">{excerpt}</div> : null}
          {showMeta && (author || time) ? (
            <div className="mt-2 text-xs text-zinc-500">
              {author ? <span className="font-medium text-zinc-600">{author}</span> : null}
              {author && time ? <span> · </span> : null}
              {time ? <span>{time}</span> : null}
            </div>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

