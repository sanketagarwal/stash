import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { apiTokens, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import crypto from "crypto";

interface AuthUser {
  id: number;
  name: string | null;
  email: string | null;
  image: string | null;
}

export async function resolveUser(
  request: NextRequest
): Promise<{ user: AuthUser | null }> {
  // Check Bearer token first
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const rawToken = authHeader.slice(7);
    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const result = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
      })
      .from(apiTokens)
      .innerJoin(users, eq(apiTokens.userId, users.id))
      .where(eq(apiTokens.tokenHash, tokenHash))
      .limit(1);

    if (result.length > 0) {
      return { user: result[0] };
    }
    return { user: null };
  }

  // Fall back to session auth
  const session = await auth();
  if (session?.user?.id) {
    return {
      user: {
        id: session.user.id,
        name: session.user.name ?? null,
        email: session.user.email ?? null,
        image: session.user.image ?? null,
      },
    };
  }

  return { user: null };
}
