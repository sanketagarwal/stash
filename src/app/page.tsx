import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { desc } from "drizzle-orm";
import { BookmarkShell } from "@/components/bookmark-shell";

export const dynamic = "force-dynamic";

export default async function Home() {
  const allBookmarks = await db
    .select()
    .from(bookmarks)
    .orderBy(desc(bookmarks.createdAt));

  // Serialize timestamps to strings for the client
  const serialized = allBookmarks.map((b) => ({
    ...b,
    createdAt: b.createdAt?.toISOString() ?? new Date().toISOString(),
  }));

  return <BookmarkShell initialBookmarks={serialized} />;
}
