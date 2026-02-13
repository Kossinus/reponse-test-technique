import type { UnsplashPhoto } from "@/types/gallery";

const UNSPLASH_API = "https://api.unsplash.com";

export interface FetchPhotosOptions {
  page?: number;
  perPage?: number;
}

export interface FetchPhotosResult {
  success: boolean;
  photos?: UnsplashPhoto[];
  error?: string;
}

/**
 * Récupère les photos depuis l'API Unsplash.
 * Appelé côté serveur (Route Handler) pour ne pas exposer la clé.
 */
export async function fetchUnsplashPhotos(
  accessKey: string,
  options: FetchPhotosOptions = {}
): Promise<FetchPhotosResult> {
  const { page = 1, perPage = 20 } = options;
  const url = `${UNSPLASH_API}/photos?page=${page}&per_page=${perPage}&order_by=latest`;

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Client-ID ${accessKey}`,
        "Accept-Version": "v1",
      },
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      const err = await res.text();
      return {
        success: false,
        error: err || `Unsplash API error: ${res.status}`,
      };
    }

    const data = (await res.json()) as UnsplashPhoto[];
    return { success: true, photos: data };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur réseau";
    return { success: false, error: message };
  }
}
