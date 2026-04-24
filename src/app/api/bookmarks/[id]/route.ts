import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { validateId, validateTags, successResponse, errorResponse } from "@/lib/utils";
import { resolveUser } from "@/lib/auth-utils";
import { eq, and } from "drizzle-orm";
import { NextRequest } from "next/server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await resolveUser(request);
    if (!user) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    const idResult = validateId(id);
    if (!idResult.valid) return errorResponse(idResult.error, 400);

    const body = await request.json();
    const tagsResult = validateTags(body.tags);
    if (!tagsResult.valid) return errorResponse(tagsResult.error, 400);

    const [updated] = await db
      .update(bookmarks)
      .set({ tags: tagsResult.tags })
      .where(and(eq(bookmarks.id, idResult.numId), eq(bookmarks.userId, user.id)))
      .returning();

    if (!updated) return errorResponse("Bookmark not found", 404);
    return successResponse(updated);
  } catch (error) {
    console.error("PATCH /api/bookmarks/[id] error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await resolveUser(request);
    if (!user) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    const idResult = validateId(id);
    if (!idResult.valid) return errorResponse(idResult.error, 400);

    const [deleted] = await db
      .delete(bookmarks)
      .where(and(eq(bookmarks.id, idResult.numId), eq(bookmarks.userId, user.id)))
      .returning();

    if (!deleted) return errorResponse("Bookmark not found", 404);
    return successResponse(deleted);
  } catch (error) {
    console.error("DELETE /api/bookmarks/[id] error:", error);
    return errorResponse("Internal server error", 500);
  }
}
