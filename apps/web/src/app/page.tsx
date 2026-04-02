import { strapiGet } from "@/lib/strapi";
import type { Article, StrapiListResponse } from "@/lib/strapi-types";
import { StoryCard } from "@/components/story-card";
import { getSlug, getTitle } from "@/lib/strapi-helpers";

export const dynamic = "force-dynamic";

function strapiBaseHint() {
  return process.env.STRAPI_URL || "http://127.0.0.1:1337";
}

export default async function Home() {
  let breaking: StrapiListResponse<Article> | null = null;
  let featured: StrapiListResponse<Article> | null = null;
  let news: StrapiListResponse<Article> | null = null;
  let politics: StrapiListResponse<Article> | null = null;
  let business: StrapiListResponse<Article> | null = null;
  let world: StrapiListResponse<Article> | null = null;
  let tech: StrapiListResponse<Article> | null = null;
  let latest: StrapiListResponse<Article> | null = null;
  let trending: Array<{ article: any; count: number }> = [];
  let strapiError: string | null = null;

  try {
    const common = {
      "filters[status][$eq]": "published",
      "populate[author]": "true",
      "populate[featuredImage]": "true",
      "populate[categories]": "true",
    } as const;

    const [
      breakingRes,
      featuredRes,
      newsRes,
      politicsRes,
      businessRes,
      worldRes,
      techRes,
      latestRes,
      viewsRes,
    ] = await Promise.all([
      strapiGet<StrapiListResponse<Article>>("/api/articles", {
        query: {
          ...common,
          "filters[isBreaking][$eq]": "true",
          "sort[0]": "publishedAt:desc",
          "pagination[pageSize]": 8,
        },
        revalidateSeconds: 15,
      }),
      strapiGet<StrapiListResponse<Article>>("/api/articles", {
        query: {
          ...common,
          "filters[isFeatured][$eq]": "true",
          "sort[0]": "featuredRank:asc",
          "sort[1]": "publishedAt:desc",
          "pagination[pageSize]": 7,
        },
        revalidateSeconds: 30,
      }),
      strapiGet<StrapiListResponse<Article>>("/api/articles", {
        query: {
          ...common,
          "filters[categories][slug][$eq]": "news",
          "sort[0]": "publishedAt:desc",
          "pagination[pageSize]": 9,
        },
        revalidateSeconds: 30,
      }),
      strapiGet<StrapiListResponse<Article>>("/api/articles", {
        query: {
          ...common,
          "filters[categories][slug][$eq]": "politics",
          "sort[0]": "publishedAt:desc",
          "pagination[pageSize]": 6,
        },
        revalidateSeconds: 60,
      }),
      strapiGet<StrapiListResponse<Article>>("/api/articles", {
        query: {
          ...common,
          "filters[categories][slug][$eq]": "business",
          "sort[0]": "publishedAt:desc",
          "pagination[pageSize]": 6,
        },
        revalidateSeconds: 60,
      }),
      strapiGet<StrapiListResponse<Article>>("/api/articles", {
        query: {
          ...common,
          "filters[categories][slug][$eq]": "world",
          "sort[0]": "publishedAt:desc",
          "pagination[pageSize]": 6,
        },
        revalidateSeconds: 60,
      }),
      strapiGet<StrapiListResponse<Article>>("/api/articles", {
        query: {
          ...common,
          "filters[categories][slug][$eq]": "tech",
          "sort[0]": "publishedAt:desc",
          "pagination[pageSize]": 6,
        },
        revalidateSeconds: 60,
      }),
      strapiGet<StrapiListResponse<Article>>("/api/articles", {
        query: {
          ...common,
          "sort[0]": "publishedAt:desc",
          "pagination[pageSize]": 24,
        },
        revalidateSeconds: 30,
      }),
      (() => {
        const start = new Date();
        start.setUTCDate(start.getUTCDate() - 6);
        start.setUTCHours(0, 0, 0, 0);
        const startIso = start.toISOString().slice(0, 10);
        return strapiGet<any>("/api/article-views", {
          query: {
            "filters[day][$gte]": startIso,
            "pagination[pageSize]": 2000,
            "populate[article][populate][author]": "true",
            "populate[article][populate][featuredImage]": "true",
          },
          revalidateSeconds: 30,
        });
      })(),
    ]);

    breaking = breakingRes;
    featured = featuredRes;
    news = newsRes;
    politics = politicsRes;
    business = businessRes;
    world = worldRes;
    tech = techRes;
    latest = latestRes;

    const buckets: any[] = viewsRes?.data ?? [];
    const agg = new Map<string, { article: any; count: number }>();
    for (const b of buckets) {
      const article = b?.article ?? b?.attributes?.article;
      const docId = article?.documentId ?? article?.data?.documentId;
      const count = Number(b?.count ?? b?.attributes?.count ?? 0) || 0;
      if (!docId || !article) continue;
      const prev = agg.get(docId);
      if (prev) prev.count += count;
      else agg.set(docId, { article, count });
    }
    trending = Array.from(agg.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    strapiError = msg;
  }

  const latestItems = latest?.data ?? [];
  const featuredItems = featured?.data ?? [];
  const breakingItems = breaking?.data ?? [];
  const trendingItems = trending;
  const newsItems = news?.data ?? [];
  const politicsItems = politics?.data ?? [];
  const businessItems = business?.data ?? [];
  const worldItems = world?.data ?? [];
  const techItems = tech?.data ?? [];

  return (
    <div className="bg-zinc-50 text-zinc-950">
      <main className="page-shell py-6 sm:py-8">
        {strapiError ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950">
            <p className="font-medium">Cannot reach Strapi CMS</p>
            <p className="mt-2 text-sm opacity-90">
              The site tried to load articles from{" "}
              <code className="rounded bg-black/10 px-1 py-0.5">
                {strapiBaseHint()}
              </code>{" "}
              and failed. Start the CMS in another terminal from the repo root:
            </p>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-black/5 p-3 text-sm">
              npm run dev:cms
            </pre>
          </div>
        ) : (
          <div className="space-y-6">
            {breakingItems.length ? (
              <section className="rounded-xl border border-zinc-200 bg-white">
                <div className="flex items-center gap-3 border-b border-zinc-100 px-4 py-3">
                  <span className="rounded bg-red-700 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
                    Breaking
                  </span>
                  <div className="min-w-0 text-sm text-zinc-700">
                    {breakingItems.slice(0, 1).map((a) => (
                      <a
                        key={a.id}
                        href={`/${getSlug(a as any)}/`}
                        className="line-clamp-1 hover:text-zinc-950"
                      >
                        {getTitle(a as any)}
                      </a>
                    ))}
                  </div>
                  <div className="ml-auto hidden text-xs text-zinc-500 sm:block">
                    Live updates
                  </div>
                </div>
                <div className="grid gap-2 px-4 py-3 sm:grid-cols-2 lg:grid-cols-4">
                  {breakingItems.slice(1, 9).map((a) => (
                    <StoryCard key={a.id} entry={a as any} variant="mini" showImage showMeta />
                  ))}
                </div>
              </section>
            ) : null}

            <section className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-900">
                          News
                        </h2>
                        <a className="text-xs font-medium text-red-700 hover:underline" href="/category/news/">
                          More
                        </a>
                      </div>
                      {newsItems.slice(0, 1).map((a) => (
                        <StoryCard key={a.id} entry={a as any} variant="hero" showImage />
                      ))}
                    </div>
                    {newsItems.slice(1, 5).map((a) => (
                      <StoryCard key={a.id} entry={a as any} variant="stack" showImage showMeta />
                    ))}
                    <div className="sm:col-span-2 grid gap-3 sm:grid-cols-2">
                      {featuredItems.slice(0, 4).map((a) => (
                        <StoryCard key={a.id} entry={a as any} variant="stack" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <aside className="lg:col-span-4">
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-900">
                      Trending
                    </h2>
                    <span className="text-xs text-zinc-500">Most read</span>
                  </div>
                  <ol className="mt-4 space-y-3">
                    {trendingItems.slice(0, 10).map((t, idx) => (
                      <li key={t.article?.documentId ?? idx} className="flex gap-3">
                        <div className="mt-0.5 w-6 shrink-0 text-right text-sm font-semibold text-zinc-400">
                          {idx + 1}
                        </div>
                        <div className="min-w-0">
                          <StoryCard entry={t.article} variant="mini" showImage showMeta />
                          <div className="-mt-2 text-xs text-zinc-500">
                            {t.count.toLocaleString()} views · last 7 days
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-900">
                    Politics
                  </h2>
                  <div className="mt-4 space-y-3">
                    {politicsItems.slice(0, 4).map((a) => (
                      <StoryCard key={a.id} entry={a as any} variant="mini" showImage showMeta />
                    ))}
                  </div>
                </div>
              </aside>
            </section>

            <section className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-900">
                      Latest
                    </h2>
                    <span className="text-xs text-zinc-500">
                      Updated continuously
                    </span>
                  </div>
                  <div className="mt-4 divide-y divide-zinc-100">
                    {latestItems.map((a) => (
                      <StoryCard key={a.id} entry={a as any} variant="row" />
                    ))}
                  </div>
                </div>
              </div>

              <aside className="lg:col-span-4">
                <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-900">
                    Today’s picks
                  </h2>
                  <div className="mt-4 space-y-3">
                    {featuredItems.slice(0, 4).map((a) => (
                      <StoryCard key={a.id} entry={a as any} variant="mini" showImage showMeta />
                    ))}
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-900">
                    Business
                  </h2>
                  <div className="mt-4 space-y-3">
                    {businessItems.slice(0, 4).map((a) => (
                      <StoryCard key={a.id} entry={a as any} variant="mini" showImage showMeta />
                    ))}
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-900">
                    World
                  </h2>
                  <div className="mt-4 space-y-3">
                    {worldItems.slice(0, 4).map((a) => (
                      <StoryCard key={a.id} entry={a as any} variant="mini" showImage showMeta />
                    ))}
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-900">
                    Tech
                  </h2>
                  <div className="mt-4 space-y-3">
                    {techItems.slice(0, 4).map((a) => (
                      <StoryCard key={a.id} entry={a as any} variant="mini" showImage showMeta />
                    ))}
                  </div>
                </div>
              </aside>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
