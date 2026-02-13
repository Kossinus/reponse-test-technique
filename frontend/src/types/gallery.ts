export interface UnsplashPhoto {
  id: string;
  urls: {
    raw?: string;
    full?: string;
    regular: string;
    small: string;
    thumb: string;
  };
  alt_description: string | null;
  user: {
    name: string;
    username: string;
    profile_image?: { small: string };
  };
  description?: string | null;
  created_at: string;
}

export interface UnsplashListResponse {
  type: "success" | "error";
  results?: UnsplashPhoto[];
  total?: number;
  errors?: string[];
}
