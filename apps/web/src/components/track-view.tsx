"use client";

import { useEffect } from "react";

export function TrackView({ slug }: { slug: string }) {
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
      signal: ctrl.signal,
    }).catch(() => {});
    return () => ctrl.abort();
  }, [slug]);

  return null;
}

