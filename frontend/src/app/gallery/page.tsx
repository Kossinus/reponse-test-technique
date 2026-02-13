"use client";

import { useAuth } from "@/hooks/useAuth";
import { useLikes } from "@/hooks/useLikes";
import { useUnsplashPhotos } from "@/hooks/useUnsplashPhotos";
import { ImageGrid } from "@/components/gallery/ImageGrid";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function GalleryPage() {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const { likedIds, toggleLike } = useLikes(user?.username ?? null);
  const {
    photos,
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    retry,
  } = useUnsplashPhotos();

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace("/login");
      return;
    }
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
            Galerie
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {user.username}
            </span>
            <button
              type="button"
              onClick={logout}
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 md:py-8">
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4 flex items-center justify-between gap-4">
            <p className="text-red-700 dark:text-red-300 text-sm">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="flex-shrink-0 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700"
            >
              Réessayer
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-700 animate-pulse aspect-[4/3]"
              />
            ))}
          </div>
        ) : (
          <ImageGrid
            photos={photos}
            likedIds={likedIds}
            onToggleLike={toggleLike}
            loadingMore={loadingMore}
            hasMore={hasMore}
            onLoadMore={loadMore}
          />
        )}
      </main>
    </div>
  );
}
