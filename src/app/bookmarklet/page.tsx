import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { apiTokens } from "@/db/schema";
import { eq } from "drizzle-orm";
import { BookmarkletSetup } from "@/components/bookmarklet-setup";

export const dynamic = "force-dynamic";

export default async function BookmarkletPage() {
  const session = await auth();
  if (!session?.user) redirect("/api/auth/signin");

  const tokens = await db
    .select({ id: apiTokens.id, name: apiTokens.name, createdAt: apiTokens.createdAt })
    .from(apiTokens)
    .where(eq(apiTokens.userId, session.user.id));

  const serialized = tokens.map((t) => ({
    ...t,
    createdAt: t.createdAt?.toISOString() ?? new Date().toISOString(),
  }));

  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-16">
      <div className="mb-8 flex items-center gap-4">
        <a
          href="/"
          className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          &larr; Back
        </a>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
          Bookmarklet
        </h1>
      </div>
      <BookmarkletSetup initialTokens={serialized} origin={origin} />
    </div>
  );
}
