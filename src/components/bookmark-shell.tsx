"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Bookmark } from "@/lib/types";
import { SaveForm } from "./save-form";
import { SearchBar } from "./search-bar";
import { BookmarkCard } from "./bookmark-card";

export function BookmarkShell({
  initialBookmarks,
}: {
  initialBookmarks: Bookmark[];
}) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(initialBookmarks);
  const [query, setQuery] = useState("");
  const [filtered, setFiltered] = useState<Bookmark[]>(initialBookmarks);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Client-side filter for instant feedback
  const clientFilter = useCallback(
    (q: string, items: Bookmark[]) => {
      if (!q.trim()) return items;
      const lower = q.toLowerCase();
      return items.filter(
        (b) =>
          b.title?.toLowerCase().includes(lower) ||
          b.summary?.toLowerCase().includes(lower) ||
          b.tags?.some((t) => t.toLowerCase().includes(lower))
      );
    },
    []
  );

  // When query changes: instant client filter + debounced API call
  useEffect(() => {
    setFiltered(clientFilter(query, bookmarks));

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (query.trim()) {
      debounceRef.current = setTimeout(async () => {
        try {
          const res = await fetch(
            `/api/bookmarks?q=${encodeURIComponent(query.trim())}`
          );
          const json = await res.json();
          if (json.success) {
            setFiltered(json.data);
          }
        } catch {
          // Fall back to client filter
        }
      }, 400);
    }

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, bookmarks, clientFilter]);

  function handleSaved(bookmark: Bookmark) {
    setBookmarks((prev) => [bookmark, ...prev]);
  }

  async function handleDelete(id: number) {
    try {
      const res = await fetch(`/api/bookmarks/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        setBookmarks((prev) => prev.filter((b) => b.id !== id));
      }
    } catch {
      // Silently fail
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-16">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
          Stash
        </h1>
        <div className="flex items-center gap-2">
          <a
            href="/stats"
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300 transition-colors"
          >
            Stats
          </a>
          <a
            href="/import"
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300 transition-colors"
          >
            Import
          </a>
        </div>
      </div>

      {/* Save form */}
      <SaveForm onSaved={handleSaved} />

      {/* Search */}
      {bookmarks.length > 0 && (
        <div className="mt-6">
          <SearchBar value={query} onChange={setQuery} />
        </div>
      )}

      {/* Bookmarks grid */}
      {bookmarks.length === 0 ? (
        <div className="mt-24 text-center">
          <p className="text-zinc-500 text-sm">No bookmarks yet.</p>
          <p className="mt-1 text-zinc-600 text-xs">
            Paste a URL above to save your first link.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="text-zinc-500 text-sm">
            No bookmarks match &ldquo;{query}&rdquo;
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-3">
          {filtered.map((bookmark) => (
            <BookmarkCard
              key={bookmark.id}
              bookmark={bookmark}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
