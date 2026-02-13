"use client";

import { useCallback, useEffect, useState } from "react";
import { getLikes, toggleLike as dbToggleLike } from "@/lib/likes-db";

export function useLikes(userId: string | null) {
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!userId) {
      setLikedIds(new Set());
      return;
    }
    let cancelled = false;
    getLikes(userId).then((list) => {
      if (!cancelled) setLikedIds(new Set(list));
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const toggleLike = useCallback(
    async (photoId: string) => {
      if (!userId) return;
      await dbToggleLike(userId, photoId);
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (next.has(photoId)) next.delete(photoId);
        else next.add(photoId);
        return next;
      });
    },
    [userId]
  );

  const isLiked = useCallback(
    (photoId: string) => likedIds.has(photoId),
    [likedIds]
  );

  return { likedIds, toggleLike, isLiked };
}
