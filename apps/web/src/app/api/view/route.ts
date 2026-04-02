import { NextResponse } from "next/server";
import { strapiGet } from "@/lib/strapi";

export const runtime = "nodejs";

async function strapiWrite(method: "POST" | "PUT", path: string, body: any) {
  const base = (process.env.STRAPI_URL || "http://127.0.0.1:1337").replace(/\/$/, "");
  const token = process.env.STRAPI_TOKEN;
  if (!token) {
    return { ok: false, error: "Missing STRAPI_TOKEN (server-side) to write view events." };
  }

  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  if (!res.ok) return { ok: false, status: res.status, error: text };
  return { ok: true, json: text ? JSON.parse(text) : null };
}

export async function POST(req: Request) {
  try {
    const { slug } = (await req.json().catch(() => ({}))) as { slug?: string };
    if (!slug) return NextResponse.json({ ok: false, error: "Missing slug" }, { status: 400 });

    // Find article by slug to get its documentId.
    const found = await strapiGet<any>("/api/articles", {
      query: {
        "filters[slug][$eq]": slug,
        "pagination[pageSize]": 1,
      },
      revalidateSeconds: 0,
    });

    const article = found?.data?.[0];
    const articleDocumentId = article?.documentId;
    if (!articleDocumentId) return NextResponse.json({ ok: false, error: "Article not found" }, { status: 404 });

    const day = new Date();
    day.setUTCHours(0, 0, 0, 0);
    const dayIso = day.toISOString().slice(0, 10);

    // Upsert view record for (article, dayIso)
    // 1) Find existing view row
    const existing = await strapiGet<any>("/api/article-views", {
      query: {
        "filters[day][$eq]": dayIso,
        "filters[article][documentId][$eq]": articleDocumentId,
        "pagination[pageSize]": 1,
      },
      revalidateSeconds: 0,
    });

    const viewRow = existing?.data?.[0];
    if (viewRow?.documentId) {
      const current = Number(viewRow.count ?? viewRow.attributes?.count ?? 0) || 0;
      await strapiWrite("PUT", `/api/article-views/${viewRow.documentId}`, {
        data: { count: current + 1 },
      });
    } else {
      await strapiWrite("POST", "/api/article-views", {
        data: { day: dayIso, count: 1, article: articleDocumentId },
      });
    }

    // Also increment lifetime viewCount (best-effort)
    const lifetime = Number(article.viewCount ?? article.attributes?.viewCount ?? 0) || 0;
    await strapiWrite("PUT", `/api/articles/${articleDocumentId}`, {
      data: { viewCount: lifetime + 1 },
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

