import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { generateSummaryAndTags } from "@/lib/ai";
import { validateUrl, errorResponse } from "@/lib/utils";
import { resolveUser } from "@/lib/auth-utils";
import { eq, and } from "drizzle-orm";
import { NextRequest } from "next/server";

const MAX_BOOKMARKS = 200;
const MAX_CONCURRENT = 5;

interface ImportItem {
  url: string;
  title?: string;
}

async function processBookmark(
  item: ImportItem,
  index: number,
  total: number,
  userId: number
): Promise<string> {
  const urlResult = validateUrl(item.url);
  if (!urlResult.valid) {
    return JSON.stringify({ index, total, status: "error", url: item.url, error: urlResult.error });
  }

  const url = urlResult.parsed.href;

  const existing = await db
    .select({ id: bookmarks.id })
    .from(bookmarks)
    .where(and(eq(bookmarks.url, url), eq(bookmarks.userId, userId)))
    .limit(1);
  if (existing.length > 0) {
    return JSON.stringify({ index, total, status: "skipped", url });
  }

  let title = item.title || "";
  let favicon = "";
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Stash/1.0" },
      signal: AbortSignal.timeout(10000),
    });
    const html = await res.text();
    if (!title) {
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      title = titleMatch ? titleMatch[1].trim() : "";
    }
    const iconMatch = html.match(
      /<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']+)["']/i
    );
    if (iconMatch) {
      favicon = iconMatch[1].startsWith("http")
        ? iconMatch[1]
        : new URL(iconMatch[1], urlResult.parsed.origin).href;
    } else {
      favicon = `${urlResult.parsed.origin}/favicon.ico`;
    }
  } catch {
    favicon = `${urlResult.parsed.origin}/favicon.ico`;
  }

  let summary = "";
  let tags: string[] = [];
  let readingTime: number | null = null;
  try {
    const ai = await generateSummaryAndTags(url, title);
    summary = ai.summary;
    tags = ai.tags;
    readingTime = ai.readingTime;
  } catch {
    // Save without AI
  }

  const [bookmark] = await db
    .insert(bookmarks)
    .values({ url, title, summary, tags, favicon, readingTime, userId })
    .returning();

  const serialized = {
    ...bookmark,
    createdAt: bookmark.createdAt?.toISOString() ?? new Date().toISOString(),
  };

  return JSON.stringify({ index, total, status: "ok", bookmark: serialized });
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await resolveUser(request);
    if (!user) return errorResponse("Unauthorized", 401);

    const body = await request.json();
    const items: unknown = body.bookmarks;

    if (!Array.isArray(items) || items.length === 0) {
      return errorResponse("bookmarks must be a non-empty array", 400);
    }

    if (items.length > MAX_BOOKMARKS) {
      return errorResponse(`Maximum ${MAX_BOOKMARKS} bookmarks per import`, 400);
    }

    for (const item of items) {
      if (!item || typeof item !== "object" || typeof (item as ImportItem).url !== "string") {
        return errorResponse("Each bookmark must have a url string", 400);
      }
    }

    const validItems = items as ImportItem[];
    const total = validItems.length;
    const userId = user.id;

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        let imported = 0;
        let skipped = 0;
        let failed = 0;
        let nextIndex = 0;

        async function runWorker() {
          while (nextIndex < total) {
            const i = nextIndex++;
            try {
              const line = await processBookmark(validItems[i], i, total, userId);
              controller.enqueue(encoder.encode(line + "\n"));
              const parsed = JSON.parse(line);
              if (parsed.status === "ok") imported++;
              else if (parsed.status === "skipped") skipped++;
              else failed++;
            } catch (err) {
              const errorLine = JSON.stringify({
                index: i, total, status: "error", url: validItems[i].url,
                error: err instanceof Error ? err.message : "Unknown error",
              });
              controller.enqueue(encoder.encode(errorLine + "\n"));
              failed++;
            }
          }
        }

        const workers = Array.from(
          { length: Math.min(MAX_CONCURRENT, total) },
          () => runWorker()
        );
        await Promise.all(workers);

        const doneLine = JSON.stringify({ done: true, imported, skipped, failed });
        controller.enqueue(encoder.encode(doneLine + "\n"));
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("POST /api/bookmarks/import error:", error);
    return errorResponse("Internal server error", 500);
  }
}
