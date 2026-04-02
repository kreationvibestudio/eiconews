#!/usr/bin/env node
/**
 * WordPress REST → Strapi import (posts, categories, tags, authors).
 *
 * Prerequisites:
 * - Strapi running with PostgreSQL
 * - API token: Strapi Admin → Settings → API Tokens → create (Full access for import)
 *
 * Usage:
 *   node scripts/wp-import/index.mjs
 *   node scripts/wp-import/index.mjs --limit=20 --skip-media
 *   node scripts/wp-import/index.mjs --dry-run
 *
 * Env (or use apps/cms/.env loaded automatically):
 *   WORDPRESS_URL=https://eiconews.com
 *   STRAPI_URL=http://127.0.0.1:1337
 *   STRAPI_API_TOKEN=your_token
 */

import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  const text = readFileSync(filePath, "utf8");
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvFile(resolve(__dirname, "../../apps/cms/.env"));
loadEnvFile(resolve(__dirname, "../../apps/web/.env.local"));

const WP_BASE = (process.env.WORDPRESS_URL || "https://eiconews.com").replace(/\/$/, "");
const STRAPI = (process.env.STRAPI_URL || "http://127.0.0.1:1337").replace(/\/$/, "");
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN || process.env.STRAPI_TOKEN;

function parseArgs() {
  const out = { limit: 0, skipMedia: false, dryRun: false };
  for (const a of process.argv.slice(2)) {
    if (a === "--skip-media") out.skipMedia = true;
    else if (a === "--dry-run") out.dryRun = true;
    else if (a.startsWith("--limit=")) out.limit = Number(a.split("=")[1]) || 0;
  }
  return out;
}

const args = parseArgs();

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function stripTags(html) {
  if (!html) return "";
  return String(html).replace(/<[^>]*>/g, "").trim();
}

function decodeBasicEntities(s) {
  if (!s) return "";
  return String(s)
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function safeDecodeURIComponent(input) {
  if (!input) return "";
  try {
    return decodeURIComponent(String(input));
  } catch {
    return String(input);
  }
}

/**
 * Strapi UID regex: /^[A-Za-z0-9-_.~]*$/
 * We normalize and keep only allowed characters (replace others with '-').
 */
function toStrapiUidSlug(input, { fallback = "item" } = {}) {
  const decoded = safeDecodeURIComponent(decodeBasicEntities(String(input ?? ""))).trim();
  const normalized = decoded.normalize("NFKD");
  const lowered = normalized.toLowerCase();
  const replaced = lowered
    .replace(/[\u0300-\u036f]/g, "") // remove diacritics
    .replace(/[^a-z0-9\-_.~]+/g, "-") // replace disallowed with hyphen
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return replaced || fallback;
}

function mapPostStatus(wpStatus) {
  switch (wpStatus) {
    case "publish":
      return { status: "published", published: true };
    case "pending":
      return { status: "in_review", published: false };
    case "draft":
    case "auto-draft":
    case "future":
    case "private":
    default:
      return { status: "draft", published: false };
  }
}

function wpDateGmtToIsoUtc(dateGmt) {
  // WP returns e.g. "2025-10-21T12:25:17" (no Z). Treat as UTC and append Z.
  if (!dateGmt) return null;
  const s = String(dateGmt).trim();
  if (!s) return null;
  if (s.endsWith("Z")) return s;
  return `${s}Z`;
}

async function wpGetAll(resource, extra = {}) {
  const items = [];
  let page = 1;
  const perPage = 100;
  for (;;) {
    const url = new URL(`${WP_BASE}/wp-json/wp/v2/${resource}`);
    url.searchParams.set("per_page", String(perPage));
    url.searchParams.set("page", String(page));
    Object.entries(extra).forEach(([k, v]) => url.searchParams.set(k, String(v)));
    const res = await fetch(url);
    if (res.status === 400 && page > 1) break;
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`WordPress GET ${resource} page ${page}: ${res.status} ${t.slice(0, 200)}`);
    }
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    items.push(...batch);
    const totalPages = Number(res.headers.get("X-WP-TotalPages") || "1");
    if (page >= totalPages) break;
    page += 1;
    await sleep(150);
  }
  return items;
}

async function strapiFetch(method, path, body) {
  const url = `${STRAPI}${path.startsWith("/") ? path : `/${path}`}`;
  const opts = {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${STRAPI_TOKEN}`,
    },
  };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`Strapi ${method} ${path} → ${res.status}: ${text.slice(0, 800)}`);
  }
  return json;
}

async function findByWpId(plural, wpId) {
  const q = new URLSearchParams();
  q.set("filters[wpId][$eq]", String(wpId));
  q.set("pagination[pageSize]", "1");
  const data = await strapiFetch("GET", `/api/${plural}?${q.toString()}`);
  const row = data?.data?.[0];
  if (!row) return null;
  return { documentId: row.documentId, id: row.id };
}

async function strapiCreate(plural, data) {
  return strapiFetch("POST", `/api/${plural}`, { data });
}

async function strapiUpdate(plural, documentId, data) {
  return strapiFetch("PUT", `/api/${plural}/${documentId}`, { data });
}

/** @returns {string|null} documentId */
function pickDocumentId(res) {
  return res?.data?.documentId ?? null;
}

async function uploadMediaFromUrl(sourceUrl, filename) {
  const imgRes = await fetch(sourceUrl);
  if (!imgRes.ok) throw new Error(`Download failed ${imgRes.status} ${sourceUrl}`);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  const form = new FormData();
  const blob = new Blob([buf]);
  form.append("files", blob, filename || "image.jpg");
  const res = await fetch(`${STRAPI}/api/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${STRAPI_TOKEN}` },
    body: form,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Upload failed ${res.status}: ${text.slice(0, 400)}`);
  const arr = JSON.parse(text);
  const file = Array.isArray(arr) ? arr[0] : arr;
  return file?.id ?? file?.documentId ?? null;
}

async function main() {
  console.log(`WordPress: ${WP_BASE}`);
  console.log(`Strapi:    ${STRAPI}`);
  if (args.dryRun) {
    console.log("[dry-run] fetching WordPress counts only…");
    const cats = await wpGetAll("categories");
    const tags = await wpGetAll("tags");
    const posts = await wpGetAll("posts", { _embed: "1" });
    console.log(`  categories: ${cats.length}, tags: ${tags.length}, posts: ${posts.length}`);
    return;
  }

  if (!STRAPI_TOKEN) {
    console.error(
      "Missing STRAPI_API_TOKEN (or STRAPI_TOKEN). Create one in Strapi Admin → Settings → API Tokens (Full access).",
    );
    process.exit(1);
  }

  console.log("Fetching WordPress categories…");
  const wpCategories = await wpGetAll("categories");
  const strapiCategoryByWpId = new Map();

  /** Parents before children */
  function sortCategoriesDepOrder(cats) {
    const byId = new Map(cats.map((c) => [c.id, c]));
    const done = new Set();
    const out = [];
    function visit(c) {
      if (done.has(c.id)) return;
      if (c.parent && c.parent !== 0) {
        const p = byId.get(c.parent);
        if (p) visit(p);
      }
      done.add(c.id);
      out.push(c);
    }
    for (const c of cats) visit(c);
    return out;
  }

  const orderedCats = sortCategoriesDepOrder(wpCategories);

  console.log(`Importing ${orderedCats.length} categories…`);
  for (const c of orderedCats) {
    const parentWp = c.parent && c.parent !== 0 ? c.parent : null;
    const parentDoc = parentWp ? strapiCategoryByWpId.get(parentWp) : null;

    const existing = await findByWpId("categories", c.id);
    const payload = {
      name: decodeBasicEntities(stripTags(c.name)),
      slug: toStrapiUidSlug(c.slug, { fallback: `category-${c.id}` }),
      description: c.description ? stripTags(c.description) : undefined,
      wpId: c.id,
      ...(parentDoc ? { parent: parentDoc.documentId } : {}),
    };

    let docId;
    if (existing) {
      await strapiUpdate("categories", existing.documentId, payload);
      docId = existing.documentId;
    } else {
      const res = await strapiCreate("categories", payload);
      docId = pickDocumentId(res);
    }
    strapiCategoryByWpId.set(c.id, { documentId: docId });
    await sleep(50);
  }

  console.log("Fetching WordPress tags…");
  const wpTags = await wpGetAll("tags");
  const strapiTagByWpId = new Map();
  for (const t of wpTags) {
    const existing = await findByWpId("tags", t.id);
    const payload = {
      name: decodeBasicEntities(stripTags(t.name)),
      slug: toStrapiUidSlug(t.slug, { fallback: `tag-${t.id}` }),
      wpId: t.id,
    };
    let docId;
    if (existing) {
      await strapiUpdate("tags", existing.documentId, payload);
      docId = existing.documentId;
    } else {
      const res = await strapiCreate("tags", payload);
      docId = pickDocumentId(res);
    }
    strapiTagByWpId.set(t.id, { documentId: docId });
    await sleep(50);
  }

  const authorCache = new Map();

  async function ensureAuthorFromPost(post) {
    const wpAuthorId = post.author;
    if (authorCache.has(wpAuthorId)) return authorCache.get(wpAuthorId);

    let name = `Author ${wpAuthorId}`;
    let slug = `author-${wpAuthorId}`;
    const emb = post._embedded?.author?.[0];
    if (emb) {
      name = decodeBasicEntities(stripTags(emb.name || emb.slug || name));
      slug = emb.slug || slug;
    }

    const existing = await findByWpId("authors", wpAuthorId);
    const payload = { name, slug: toStrapiUidSlug(slug, { fallback: `author-${wpAuthorId}` }), wpId: wpAuthorId };
    let docId;
    if (existing) {
      await strapiUpdate("authors", existing.documentId, payload);
      docId = existing.documentId;
    } else {
      const res = await strapiCreate("authors", payload);
      docId = pickDocumentId(res);
    }
    authorCache.set(wpAuthorId, { documentId: docId });
    return authorCache.get(wpAuthorId);
  }

  console.log("Fetching WordPress posts (this may take a while)…");
  // Public WP REST API only returns published posts unless authenticated.
  let posts = await wpGetAll("posts", { _embed: "1" });
  if (args.limit > 0) posts = posts.slice(0, args.limit);

  let n = 0;
  for (const post of posts) {
    n += 1;
    const title = decodeBasicEntities(stripTags(post.title?.rendered || ""));
    const slug = toStrapiUidSlug(post.slug, { fallback: `post-${post.id}` });
    const excerpt = stripTags(post.excerpt?.rendered || "");
    const contentHtml = post.content?.rendered || "";
    const { status, published } = mapPostStatus(post.status);
    const publishedAt = wpDateGmtToIsoUtc(post.date_gmt);

    const author = await ensureAuthorFromPost(post);

    const categoryDocIds = (post.categories || [])
      .map((id) => strapiCategoryByWpId.get(id)?.documentId)
      .filter(Boolean);
    const tagDocIds = (post.tags || [])
      .map((id) => strapiTagByWpId.get(id)?.documentId)
      .filter(Boolean);

    let featuredImageId = null;
    if (!args.skipMedia && post.featured_media) {
      try {
        const mediaUrl = new URL(`${WP_BASE}/wp-json/wp/v2/media/${post.featured_media}`);
        const mres = await fetch(mediaUrl);
        if (mres.ok) {
          const media = await mres.json();
          const src = media?.source_url;
          const fn = media?.slug ? `${media.slug}.jpg` : `wp-${post.featured_media}.jpg`;
          if (src) {
            featuredImageId = await uploadMediaFromUrl(src, fn);
          }
        }
      } catch (e) {
        console.warn(`  [media] post ${post.id}: ${e.message}`);
      }
    }

    const payload = {
      title,
      slug,
      excerpt: excerpt || undefined,
      contentHtml,
      status,
      // Keep Strapi dates aligned with WordPress date_gmt (UTC).
      publishedAt: published ? publishedAt : null,
      wpId: post.id,
      author: author.documentId,
      categories: categoryDocIds.length ? { set: categoryDocIds } : undefined,
      tags: tagDocIds.length ? { set: tagDocIds } : undefined,
      ...(featuredImageId ? { featuredImage: featuredImageId } : {}),
    };

    const existing = await findByWpId("articles", post.id);
    if (existing) {
      await strapiUpdate("articles", existing.documentId, payload);
      console.log(`  [${n}/${posts.length}] updated article: ${slug}`);
    } else {
      await strapiCreate("articles", payload);
      console.log(`  [${n}/${posts.length}] created article: ${slug}`);
    }
    await sleep(100);
  }

  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
