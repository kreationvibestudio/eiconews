type StrapiFetchOptions = {
  query?: Record<string, string | number | boolean | undefined>;
  revalidateSeconds?: number;
};

function getStrapiBaseUrl() {
  // Use 127.0.0.1 on Windows so Node's fetch does not prefer ::1 when Strapi only listens on IPv4.
  return (process.env.STRAPI_URL || "http://127.0.0.1:1337").replace(/\/$/, "");
}

function buildUrl(pathname: string, query?: StrapiFetchOptions['query']) {
  const base = getStrapiBaseUrl();
  const url = new URL(`${base}${pathname.startsWith('/') ? '' : '/'}${pathname}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined) continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

export async function strapiGet<T>(pathname: string, options: StrapiFetchOptions = {}): Promise<T> {
  const url = buildUrl(pathname, options.query);
  const token = process.env.STRAPI_TOKEN;

  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    next: { revalidate: options.revalidateSeconds ?? 60 },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Strapi request failed: ${res.status} ${res.statusText} (${url})\n${text}`);
  }

  return (await res.json()) as T;
}

