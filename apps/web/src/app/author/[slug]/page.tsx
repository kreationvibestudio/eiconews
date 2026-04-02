import { strapiGet } from "@/lib/strapi";
import type { Article, StrapiListResponse } from "@/lib/strapi-types";
import { StoryCard } from "@/components/story-card";

export const dynamic = "force-dynamic";

type Params = { slug: string };

export default async function AuthorPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;

  const res = await strapiGet<StrapiListResponse<Article>>("/api/articles", {
    query: {
      "filters[status][$eq]": "published",
      "filters[author][slug][$eq]": slug,
      "sort[0]": "publishedAt:desc",
      "pagination[pageSize]": 30,
    },
    revalidateSeconds: 60,
  });

  return (
    <div className="bg-zinc-50 text-zinc-950">
      <main className="page-shell py-6 sm:py-8">
        <div className="mb-6">
          <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Author
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {slug.replace(/-/g, " ")}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            {res.data.length} stories
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white">
          <div className="divide-y divide-zinc-100 px-4 sm:px-5">
            {res.data.map((a) => (
              <StoryCard key={a.id} entry={a as any} variant="row" showImage showMeta />
            ))}
            {res.data.length === 0 ? (
              <div className="py-10 text-sm text-zinc-600">
                No stories yet.
              </div>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}

