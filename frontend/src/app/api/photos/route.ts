import { NextRequest, NextResponse } from "next/server";
import { fetchUnsplashPhotos } from "@/lib/unsplash";

export async function GET(request: NextRequest) {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) {
    return NextResponse.json(
      { error: "UNSPLASH_ACCESS_KEY non configurée" },
      { status: 500 }
    );
  }

  const searchParams = request.nextUrl.searchParams;
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const perPage = Math.min(30, Math.max(1, Number(searchParams.get("per_page")) || 20));

  const result = await fetchUnsplashPhotos(accessKey, { page, perPage });

  if (!result.success) {
    return NextResponse.json(
      { error: result.error ?? "Erreur Unsplash" },
      { status: 502 }
    );
  }

  return NextResponse.json({ photos: result.photos });
}
