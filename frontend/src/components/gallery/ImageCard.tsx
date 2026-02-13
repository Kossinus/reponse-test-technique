"use client";

import Image from "next/image";
import type { UnsplashPhoto } from "@/types/gallery";

interface ImageCardProps {
  photo: UnsplashPhoto;
  isLiked: boolean;
  onToggleLike: () => void;
}

export function ImageCard({ photo, isLiked, onToggleLike }: ImageCardProps) {
  const imageUrl = photo.urls?.regular ?? photo.urls?.small ?? photo.urls?.thumb;
  const alt = photo.alt_description ?? photo.description ?? `Photo par ${photo.user.name}`;

  return (
    <article className="group rounded-xl overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-smooth">
      <div className="relative aspect-[4/3] bg-slate-200 dark:bg-slate-700">
        <Image
          src={imageUrl}
          alt={alt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
          unoptimized={false}
        />
      </div>
      <div className="p-3 flex items-center justify-between gap-2">
        <span className="text-sm text-slate-600 dark:text-slate-400 truncate">
          {photo.user.name}
        </span>
        <button
          type="button"
          onClick={onToggleLike}
          aria-label={isLiked ? "Retirer le like" : "Liker cette image"}
          className="flex-shrink-0 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-smooth focus:ring-2 focus:ring-blue-500 outline-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill={isLiked ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2"
            className={`w-6 h-6 ${isLiked ? "text-red-500" : "text-slate-400 hover:text-red-400"}`}
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </button>
      </div>
    </article>
  );
}
