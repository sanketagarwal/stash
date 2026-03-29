import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { generateSummaryAndTags } from "@/lib/ai";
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

    // Fetch the page to extract title and favicon
    let title = "";
    let favicon = "";
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Stash/1.0" },
        signal: AbortSignal.timeout(10000),
      });
      const html = await res.text();

      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      title = titleMatch ? titleMatch[1].trim() : "";

      const iconMatch = html.match(
        /<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']+)["']/i
      );
      if (iconMatch) {
        favicon = iconMatch[1].startsWith("http")
          ? iconMatch[1]
          : new URL(iconMatch[1], parsed.origin).href;
      } else {
        favicon = `${parsed.origin}/favicon.ico`;
      }
    } catch {
      // Page fetch failed — continue with what we have
      favicon = `${parsed.origin}/favicon.ico`;
    }

    // Generate summary and tags via Claude
    let summary = "";
    let tags: string[] = [];
    let readingTime: number | null = null;
    try {
      const ai = await generateSummaryAndTags(url, title);
      summary = ai.summary;
      tags = ai.tags;
      readingTime = ai.readingTime;
    } catch {
      // AI call failed — save bookmark without summary/tags
    }

    const [bookmark] = await db
      .insert(bookmarks)
      .values({ url, title, summary, tags, favicon, readingTime })
      .returning();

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
