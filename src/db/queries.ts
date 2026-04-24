import { db } from "@/db";
import { collections, bookmarkCollections, bookmarks } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function getCollectionWithBookmarks(collectionId: number) {
  const [collection] = await db
    .select()
    .from(collections)
    .where(eq(collections.id, collectionId));

  if (!collection) return null;

  const collectionBookmarks = await db
    .select({
      id: bookmarks.id,
      url: bookmarks.url,
      title: bookmarks.title,
      summary: bookmarks.summary,
      tags: bookmarks.tags,
      favicon: bookmarks.favicon,
      readingTime: bookmarks.readingTime,
      userId: bookmarks.userId,
      createdAt: bookmarks.createdAt,
    })
    .from(bookmarkCollections)
    .innerJoin(bookmarks, eq(bookmarkCollections.bookmarkId, bookmarks.id))
    .where(eq(bookmarkCollections.collectionId, collectionId));

  return { ...collection, bookmarks: collectionBookmarks };
}
