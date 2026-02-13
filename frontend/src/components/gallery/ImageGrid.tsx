"use client";

import { useRef, useEffect } from "react";
import { ImageCard } from "./ImageCard";
import type { UnsplashPhoto } from "@/types/gallery";

interface ImageGridProps {
  photos: UnsplashPhoto[];
  likedIds: Set<string>;
  onToggleLike: (photoId: string) => void;
  loadingMore?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
}

export function ImageGrid({
  photos,
  likedIds,
  onToggleLike,
  loadingMore,
  hasMore,
  onLoadMore,
}: ImageGridProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!onLoadMore || !hasMore || loadingMore) return;
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onLoadMore();
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onLoadMore, hasMore, loadingMore]);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
        {photos.map((photo) => (
          <ImageCard
            key={photo.id}
            photo={photo}
            isLiked={likedIds.has(photo.id)}
            onToggleLike={() => onToggleLike(photo.id)}
          />
        ))}
      </div>
      <div ref={sentinelRef} className="h-8 flex items-center justify-center py-8">
        {loadingMore && (
          <div className="text-slate-500 dark:text-slate-400 text-sm">
            Chargement...
          </div>
        )}
      </div>
    </>
  );
}
