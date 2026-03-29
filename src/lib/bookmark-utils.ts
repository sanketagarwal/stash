import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { generateSummaryAndTags } from "@/lib/ai";

export async function fetchAndSaveBookmark(
  url: string,
  parsed: URL,
  existingTitle?: string
): Promise<typeof bookmarks.$inferSelect | null> {
  let title = existingTitle || "";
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
        : new URL(iconMatch[1], parsed.origin).href;
    } else {
      favicon = `${parsed.origin}/favicon.ico`;
    }
  } catch {
    favicon = `${parsed.origin}/favicon.ico`;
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
    // AI call failed — save bookmark without summary/tags
  }

  const [bookmark] = await db
    .insert(bookmarks)
    .values({ url, title, summary, tags, favicon, readingTime })
    .onConflictDoNothing({ target: bookmarks.url })
    .returning();

  return bookmark ?? null;
}
