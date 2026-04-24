import { db } from "@/db";
import { apiTokens } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { validateId, successResponse, errorResponse } from "@/lib/utils";
import { resolveUser } from "@/lib/auth-utils";
import { NextRequest } from "next/server";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await resolveUser(request);
    if (!user) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    const idResult = validateId(id);
    if (!idResult.valid) {
      return errorResponse(idResult.error, 400);
    }

    const [deleted] = await db
      .delete(apiTokens)
      .where(and(eq(apiTokens.id, idResult.numId), eq(apiTokens.userId, user.id)))
      .returning();

    if (!deleted) {
      return errorResponse("Token not found", 404);
    }

    return successResponse({ id: deleted.id });
  } catch (error) {
    console.error("DELETE /api/tokens/[id] error:", error);
    return errorResponse("Internal server error", 500);
  }
}
