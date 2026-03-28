import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { generateSummaryAndTags } from "@/lib/ai";
import { desc, ilike, or, sql } from "drizzle-orm";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return Response.json({ error: "url is required" }, { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return Response.json({ error: "Invalid URL" }, { status: 400 });
    }

    // Fetch the page to extract title and favicon
    let title = "";
    let favicon = "";
    try {
      const res = await fetch(parsed.href, {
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
    try {
      const ai = await generateSummaryAndTags(url, title);
      summary = ai.summary;
      tags = ai.tags;
    } catch {
      // AI call failed — save bookmark without summary/tags
    }

    const [bookmark] = await db
      .insert(bookmarks)
      .values({ url, title, summary, tags, favicon })
      .returning();

    return Response.json(bookmark, { status: 201 });
  } catch (error) {
    console.error("POST /api/bookmarks error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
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

      return Response.json(results);
    }

    const results = await db
      .select()
      .from(bookmarks)
      .orderBy(desc(bookmarks.createdAt));

    return Response.json(results);
  } catch (error) {
    console.error("GET /api/bookmarks error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
