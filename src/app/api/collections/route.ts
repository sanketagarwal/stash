import { db } from "@/db";
import { collections, bookmarkCollections } from "@/db/schema";
import { validateCollectionInput, successResponse, errorResponse } from "@/lib/utils";
import { resolveUser } from "@/lib/auth-utils";
import { desc, eq, sql } from "drizzle-orm";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { user } = await resolveUser(request);
    if (!user) return errorResponse("Unauthorized", 401);

    const body = await request.json();
    const result = validateCollectionInput(body);
    if (!result.valid) return errorResponse(result.error, 400);

    const [collection] = await db
      .insert(collections)
      .values({ name: result.name, description: result.description, userId: user.id })
      .returning();

    return successResponse(collection, 201);
  } catch (error) {
    console.error("POST /api/collections error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function GET(request: NextRequest) {
  try {
    const { user } = await resolveUser(request);
    if (!user) return errorResponse("Unauthorized", 401);

    const results = await db
      .select({
        id: collections.id,
        name: collections.name,
        description: collections.description,
        isPublic: collections.isPublic,
        createdAt: collections.createdAt,
        bookmarkCount: sql<number>`cast(count(${bookmarkCollections.bookmarkId}) as int)`,
      })
      .from(collections)
      .leftJoin(bookmarkCollections, eq(collections.id, bookmarkCollections.collectionId))
      .where(eq(collections.userId, user.id))
      .groupBy(collections.id)
      .orderBy(desc(collections.createdAt));

    return successResponse(results);
  } catch (error) {
    console.error("GET /api/collections error:", error);
    return errorResponse("Internal server error", 500);
  }
}
