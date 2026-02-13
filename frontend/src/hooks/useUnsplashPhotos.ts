"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { UnsplashPhoto } from "@/types/gallery";

export function useUnsplashPhotos() {
  const [photos, setPhotos] = useState<UnsplashPhoto[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const loadingMoreRef = useRef(false);

  const loadPage = useCallback(async (pageNum: number, append: boolean) => {
    if (pageNum === 1) setLoading(true);
    else setLoadingMore(true);
    setError(null);
    try {
      const res = await fetch(`/api/photos?page=${pageNum}&per_page=20`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erreur chargement photos");
      }
      const list = (data.photos ?? []) as UnsplashPhoto[];
      setPhotos((prev) => (append ? [...prev, ...list] : list));
      setHasMore(list.length >= 20);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    loadPage(1, false);
  }, []);

  const loadMore = useCallback(() => {
    if (loadingMoreRef.current || loadingMore || !hasMore) return;
    loadingMoreRef.current = true;
    const next = page + 1;
    setPage(next);
    loadPage(next, true).finally(() => {
      loadingMoreRef.current = false;
    });
  }, [page, loadPage, loadingMore, hasMore]);

  const retry = useCallback(() => {
    setPage(1);
    loadPage(1, false);
  }, [loadPage]);

  return {
    photos,
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    retry,
  };
}
