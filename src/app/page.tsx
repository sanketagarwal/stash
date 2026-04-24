import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { BookmarkShell } from "@/components/bookmark-shell";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await auth();
  if (!session?.user) redirect("/api/auth/signin");

  const allBookmarks = await db
    .select()
    .from(bookmarks)
    .where(eq(bookmarks.userId, session.user.id))
    .orderBy(desc(bookmarks.createdAt));

  const serialized = allBookmarks.map((b) => ({
    ...b,
    createdAt: b.createdAt?.toISOString() ?? new Date().toISOString(),
  }));

  return (
    <BookmarkShell
      initialBookmarks={serialized}
      user={{ name: session.user.name ?? null, image: session.user.image ?? null }}
    />
  );
}
