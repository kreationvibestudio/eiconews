import Link from "next/link";
import { notFound } from "next/navigation";
import { strapiGet } from "@/lib/strapi";
import type { Article, StrapiListResponse } from "@/lib/strapi-types";
import { TrackView } from "@/components/track-view";
import Image from "next/image";
import { getAttr, getAuthorName, getMediaUrl, getPublishedAt, getSlug } from "@/lib/strapi-helpers";

export const dynamic = "force-dynamic";

type Params = { slug: string };

function pickArticle(entry: StrapiListResponse<Article>["data"][number]) {
  const e = entry as Record<string, unknown>;
  const attrs = (e.attributes as Record<string, unknown> | undefined) ?? {};
  return {
    title: (e.title ?? attrs.title) as string,
    contentHtml: (e.contentHtml ?? attrs.contentHtml) as string | undefined,
    excerpt: (e.excerpt ?? attrs.excerpt) as string | undefined,
    publishedAt: (e.publishedAt ?? attrs.publishedAt) as string | undefined,
    author: (e.author ?? attrs.author) as any,
  };
}

export default async function ArticlePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;

  const res = await strapiGet<StrapiListResponse<Article>>("/api/articles", {
    query: {
      "filters[slug][$eq]": slug,
      "filters[status][$eq]": "published",
      "populate[author]": "true",
      "populate[featuredImage]": "true",
      "pagination[pageSize]": 1,
    },
    revalidateSeconds: 30,
  });

  const raw = res.data?.[0];
  if (!raw) notFound();

  const { title, contentHtml, excerpt } = pickArticle(raw);
  const publishedAt = getPublishedAt(raw as any);
  const author = getAuthorName(raw as any);
  const canonicalSlug = getSlug(raw as any) || slug;
  const heroImg = getMediaUrl((raw as any)?.featuredImage);
  const unoptimized =
    typeof heroImg === "string" && (heroImg.includes("127.0.0.1") || heroImg.includes("localhost"));
  const readingMinutes = Math.max(
    1,
    Math.round(((getAttr<string>(raw as any, "contentHtml") || "").replace(/<[^>]+>/g, "").length / 5) / 250),
  );

  return (
    <div className="bg-zinc-50 text-zinc-950">
      <main className="page-shell max-w-[900px] py-8 sm:py-10">
        <TrackView slug={canonicalSlug} />
        <p className="mb-6">
          <Link href="/" className="text-sm text-zinc-600 underline hover:text-zinc-900 dark:text-zinc-400">
            ← Home
          </Link>
        </p>
        <article>
          {heroImg ? (
            <div className="mb-6 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
              <div className="relative aspect-[16/9]">
                <Image
                  src={heroImg}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 900px"
                  priority
                  unoptimized={unoptimized}
                />
              </div>
            </div>
          ) : null}
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-500">
            {author ? <span className="font-medium text-zinc-700">By {author}</span> : null}
            {author && publishedAt ? <span>·</span> : null}
            {publishedAt ? <span>{new Date(publishedAt).toLocaleString()}</span> : null}
            <span>·</span>
            <span>{readingMinutes} min read</span>
          </div>
          {excerpt ? (
            <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">{excerpt}</p>
          ) : null}
          {contentHtml ? (
            <div
              className="article-body mt-8 max-w-none space-y-4 text-base leading-relaxed [&_a]:text-blue-600 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_img]:h-auto [&_img]:max-w-full [&_p]:leading-relaxed"
              dangerouslySetInnerHTML={{ __html: contentHtml }}
            />
          ) : null}
        </article>
      </main>
    </div>
  );
}
