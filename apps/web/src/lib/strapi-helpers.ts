export type StrapiEntry = Record<string, any>;

export function getAttr<T = unknown>(entry: StrapiEntry, key: string): T | undefined {
  if (!entry) return undefined;
  if (entry[key] !== undefined) return entry[key] as T;
  if (entry.attributes && entry.attributes[key] !== undefined) return entry.attributes[key] as T;
  return undefined;
}

export function getSlug(entry: StrapiEntry): string {
  return getAttr<string>(entry, "slug") || "";
}

export function getTitle(entry: StrapiEntry): string {
  return getAttr<string>(entry, "title") || "";
}

export function getExcerpt(entry: StrapiEntry): string {
  return (getAttr<string>(entry, "excerpt") || "").trim();
}

export function getPublishedAt(entry: StrapiEntry): string | undefined {
  return getAttr<string>(entry, "publishedAt");
}

export function getAuthorName(entry: StrapiEntry): string | undefined {
  const author = getAttr<any>(entry, "author");
  if (!author) return undefined;
  // v4 style: author.data.attributes.name
  if (author?.data?.attributes?.name) return author.data.attributes.name;
  // v5-ish: author.name or author.attributes.name
  return author?.name || author?.attributes?.name;
}

export function getStrapiBaseUrl(): string {
  return (process.env.STRAPI_URL || "http://127.0.0.1:1337").replace(/\/$/, "");
}

export function getMediaUrl(media: any): string | null {
  if (!media) return null;
  const base = getStrapiBaseUrl();
  const url =
    media?.url ||
    media?.attributes?.url ||
    media?.data?.attributes?.url ||
    media?.data?.url;
  if (!url) return null;
  if (typeof url !== "string") return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

