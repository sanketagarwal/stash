import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { fetchAndSaveBookmark } from "@/lib/bookmark-utils";
import { validateUrl, successResponse, errorResponse } from "@/lib/utils";
import { desc, ilike, or, sql } from "drizzle-orm";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const urlResult = validateUrl(body.url);

    if (!urlResult.valid) {
      return errorResponse(urlResult.error, 400);
    }

    const { parsed } = urlResult;
    const url = parsed.href;

    const bookmark = await fetchAndSaveBookmark(url, parsed);

    if (!bookmark) {
      return errorResponse("Bookmark already exists", 409);
    }

    return successResponse(bookmark, 201);
  } catch (error) {
    console.error("POST /api/bookmarks error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q");

    if (q) {
      const pattern = `%${q}%`;
      const results = await db
        .select()
        .from(bookmarks)
        .where(
          or(
            ilike(bookmarks.title, pattern),
            ilike(bookmarks.summary, pattern),
            sql`EXISTS (SELECT 1 FROM unnest(${bookmarks.tags}) AS tag WHERE tag ILIKE ${pattern})`
          )
        )
        .orderBy(desc(bookmarks.createdAt));

      return successResponse(results);
    }

    const results = await db
      .select()
      .from(bookmarks)
      .orderBy(desc(bookmarks.createdAt));

    return successResponse(results);
  } catch (error) {
    console.error("GET /api/bookmarks error:", error);
    return errorResponse("Internal server error", 500);
  }
}
