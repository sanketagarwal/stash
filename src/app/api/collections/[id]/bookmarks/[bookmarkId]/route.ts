import { db } from "@/db";
import { bookmarkCollections, collections } from "@/db/schema";
import { validateId, successResponse, errorResponse } from "@/lib/utils";
import { resolveUser } from "@/lib/auth-utils";
import { and, eq } from "drizzle-orm";
import { NextRequest } from "next/server";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; bookmarkId: string }> }
) {
  try {
    const { user } = await resolveUser(request);
    if (!user) return errorResponse("Unauthorized", 401);

    const { id, bookmarkId } = await params;
    const idResult = validateId(id);
    const bmIdResult = validateId(bookmarkId);
    if (!idResult.valid) return errorResponse(idResult.error, 400);
    if (!bmIdResult.valid) return errorResponse("Invalid bookmark ID", 400);

    const [collection] = await db
      .select()
      .from(collections)
      .where(and(eq(collections.id, idResult.numId), eq(collections.userId, user.id)));
    if (!collection) return errorResponse("Collection not found", 404);

    const [deleted] = await db
      .delete(bookmarkCollections)
      .where(
        and(
          eq(bookmarkCollections.collectionId, idResult.numId),
          eq(bookmarkCollections.bookmarkId, bmIdResult.numId)
        )
      )
      .returning();

    if (!deleted) return errorResponse("Bookmark not found in collection", 404);
    return successResponse(deleted);
  } catch (error) {
    console.error("DELETE /api/collections/[id]/bookmarks/[bookmarkId] error:", error);
    return errorResponse("Internal server error", 500);
  }
}
