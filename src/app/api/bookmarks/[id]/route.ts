import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numId = parseInt(id, 10);

    if (isNaN(numId)) {
      return Response.json({ error: "Invalid ID" }, { status: 400 });
    }

    const [deleted] = await db
      .delete(bookmarks)
      .where(eq(bookmarks.id, numId))
      .returning();

    if (!deleted) {
      return Response.json({ error: "Bookmark not found" }, { status: 404 });
    }

    return Response.json(deleted);
  } catch (error) {
    console.error("DELETE /api/bookmarks/[id] error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
