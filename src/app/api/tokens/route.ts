import { db } from "@/db";
import { apiTokens } from "@/db/schema";
import { eq } from "drizzle-orm";
import { validateTokenName, successResponse, errorResponse } from "@/lib/utils";
import { resolveUser } from "@/lib/auth-utils";
import { NextRequest } from "next/server";
import crypto from "crypto";

export async function GET(request: NextRequest) {
  try {
    const { user } = await resolveUser(request);
    if (!user) return errorResponse("Unauthorized", 401);

    const tokens = await db
      .select({
        id: apiTokens.id,
        name: apiTokens.name,
        createdAt: apiTokens.createdAt,
      })
      .from(apiTokens)
      .where(eq(apiTokens.userId, user.id));

    const serialized = tokens.map((t) => ({
      ...t,
      createdAt: t.createdAt?.toISOString() ?? new Date().toISOString(),
    }));

    return successResponse(serialized);
  } catch (error) {
    console.error("GET /api/tokens error:", error);
    return errorResponse("Internal server error", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await resolveUser(request);
    if (!user) return errorResponse("Unauthorized", 401);

    const body = await request.json();
    const nameResult = validateTokenName(body.name);
    if (!nameResult.valid) {
      return errorResponse(nameResult.error, 400);
    }

    const rawToken = `stash_${crypto.randomBytes(32).toString("hex")}`;
    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const [created] = await db
      .insert(apiTokens)
      .values({
        userId: user.id,
        tokenHash,
        name: nameResult.name,
      })
      .returning({
        id: apiTokens.id,
        name: apiTokens.name,
        createdAt: apiTokens.createdAt,
      });

    return successResponse(
      {
        id: created.id,
        name: created.name,
        token: rawToken,
        createdAt: created.createdAt?.toISOString() ?? new Date().toISOString(),
      },
      201
    );
  } catch (error) {
    console.error("POST /api/tokens error:", error);
    return errorResponse("Internal server error", 500);
  }
}
