import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { fetchAndSaveBookmark } from "@/lib/bookmark-utils";
import { validateUrl, errorResponse } from "@/lib/utils";
import { eq } from "drizzle-orm";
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
  processingUrls: Set<string>
): Promise<string> {
  const urlResult = validateUrl(item.url);
  if (!urlResult.valid) {
    return JSON.stringify({ index, total, status: "error", url: item.url, error: urlResult.error });
  }

  const url = urlResult.parsed.href;

  // Check if another worker is already processing this URL (in-memory lock)
  if (processingUrls.has(url)) {
    return JSON.stringify({ index, total, status: "skipped", url });
  }
  processingUrls.add(url);

  // Check for existing bookmark in database
  const existing = await db.select({ id: bookmarks.id }).from(bookmarks).where(eq(bookmarks.url, url)).limit(1);
  if (existing.length > 0) {
    return JSON.stringify({ index, total, status: "skipped", url });
  }

  const result = await fetchAndSaveBookmark(url, urlResult.parsed, item.title);
  
  if (!result) {
    return JSON.stringify({ index, total, status: "skipped", url });
  }

  const serialized = {
    ...result,
    createdAt: result.createdAt?.toISOString() ?? new Date().toISOString(),
  };

  return JSON.stringify({ index, total, status: "ok", bookmark: serialized });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const items: unknown = body.bookmarks;

    if (!Array.isArray(items) || items.length === 0) {
      return errorResponse("bookmarks must be a non-empty array", 400);
    }

    if (items.length > MAX_BOOKMARKS) {
      return errorResponse(`Maximum ${MAX_BOOKMARKS} bookmarks per import`, 400);
    }

    // Validate structure upfront
    for (const item of items) {
      if (!item || typeof item !== "object" || typeof (item as ImportItem).url !== "string") {
        return errorResponse("Each bookmark must have a url string", 400);
      }
    }

    const validItems = items as ImportItem[];
    const total = validItems.length;

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        let imported = 0;
        let skipped = 0;
        let failed = 0;

        // Track URLs being processed to prevent race conditions between workers
        const processingUrls = new Set<string>();

        // Concurrency-limited pool
        let nextIndex = 0;

        async function runWorker() {
          while (nextIndex < total) {
            const i = nextIndex++;
            try {
              const line = await processBookmark(validItems[i], i, total, processingUrls);
              controller.enqueue(encoder.encode(line + "\n"));
              const parsed = JSON.parse(line);
              if (parsed.status === "ok") imported++;
              else if (parsed.status === "skipped") skipped++;
              else failed++;
            } catch (err) {
              const errorLine = JSON.stringify({
                index: i,
                total,
                status: "error",
                url: validItems[i].url,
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
