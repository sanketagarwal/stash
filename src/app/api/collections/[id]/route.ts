import { getCollectionWithBookmarks } from "@/db/queries";
import { validateId, successResponse, errorResponse } from "@/lib/utils";
import { NextRequest } from "next/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const idResult = validateId(id);

    if (!idResult.valid) {
      return errorResponse(idResult.error, 400);
    }

    const collection = await getCollectionWithBookmarks(idResult.numId);

    if (!collection) {
      return errorResponse("Collection not found", 404);
    }

    return successResponse(collection);
  } catch (error) {
    console.error("GET /api/collections/[id] error:", error);
    return errorResponse("Internal server error", 500);
  }
}
