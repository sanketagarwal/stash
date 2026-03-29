"use client";

import { Bookmark } from "@/lib/types";
import { BookmarkCard } from "./bookmark-card";

export function CollectionView({
  collection,
  bookmarks,
}: {
  collection: { name: string; description: string | null; createdAt: string };
  bookmarks: Bookmark[];
}) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-16">
      {/* Header */}
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
        {collection.name}
      </h1>
      {collection.description && (
        <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
          {collection.description}
        </p>
      )}
      <p className="mt-3 text-xs text-zinc-600">
        {bookmarks.length} {bookmarks.length === 1 ? "bookmark" : "bookmarks"}
      </p>

      {/* Bookmarks grid */}
      {bookmarks.length === 0 ? (
        <div className="mt-24 text-center">
          <p className="text-zinc-500 text-sm">
            This collection has no bookmarks yet.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-3">
          {bookmarks.map((bookmark) => (
            <BookmarkCard key={bookmark.id} bookmark={bookmark} />
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="mt-12 text-center">
        <a
          href="/"
          className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
        >
          Powered by Stash
        </a>
      </div>
    </div>
  );
}
