import { db } from "@/db";
import { collections, bookmarkCollections, bookmarks } from "@/db/schema";
import { validateId, validateBookmarkId, successResponse, errorResponse } from "@/lib/utils";
import { and, eq } from "drizzle-orm";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const idResult = validateId(id);

    if (!idResult.valid) {
      return errorResponse(idResult.error, 400);
    }

    const body = await request.json();
    const bmResult = validateBookmarkId(body.bookmarkId);

    if (!bmResult.valid) {
      return errorResponse(bmResult.error, 400);
    }

    // Verify collection exists
    const [collection] = await db
      .select()
      .from(collections)
      .where(eq(collections.id, idResult.numId));

    if (!collection) {
      return errorResponse("Collection not found", 404);
    }

    // Verify bookmark exists
    const [bookmark] = await db
      .select()
      .from(bookmarks)
      .where(eq(bookmarks.id, bmResult.bookmarkId));

    if (!bookmark) {
      return errorResponse("Bookmark not found", 404);
    }

    // Check if already in collection
    const [existing] = await db
      .select()
      .from(bookmarkCollections)
      .where(
        and(
          eq(bookmarkCollections.collectionId, idResult.numId),
          eq(bookmarkCollections.bookmarkId, bmResult.bookmarkId)
        )
      );

    if (existing) {
      return errorResponse("Bookmark already in collection", 409);
    }

    const [entry] = await db
      .insert(bookmarkCollections)
      .values({ collectionId: idResult.numId, bookmarkId: bmResult.bookmarkId })
      .returning();

    return successResponse(entry, 201);
  } catch (error) {
    console.error("POST /api/collections/[id]/bookmarks error:", error);
    return errorResponse("Internal server error", 500);
  }
}
