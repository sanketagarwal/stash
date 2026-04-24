import { db } from "@/db";
import { collections } from "@/db/schema";
import { getCollectionWithBookmarks } from "@/db/queries";
import { validateId, successResponse, errorResponse } from "@/lib/utils";
import { resolveUser } from "@/lib/auth-utils";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await resolveUser(request);
    if (!user) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    const idResult = validateId(id);
    if (!idResult.valid) return errorResponse(idResult.error, 400);

    const [col] = await db.select().from(collections).where(eq(collections.id, idResult.numId));
    if (!col) return errorResponse("Collection not found", 404);
    if (col.userId !== user.id && !col.isPublic) return errorResponse("Collection not found", 404);

    const collection = await getCollectionWithBookmarks(idResult.numId);
    if (!collection) return errorResponse("Collection not found", 404);

    return successResponse(collection);
  } catch (error) {
    console.error("GET /api/collections/[id] error:", error);
    return errorResponse("Internal server error", 500);
  }
}
