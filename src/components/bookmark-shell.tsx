"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Bookmark } from "@/lib/types";
import { SaveForm } from "./save-form";
import { SearchBar } from "./search-bar";
import { BookmarkCard } from "./bookmark-card";
import { UserMenu } from "./user-menu";

export function BookmarkShell({
  initialBookmarks,
  user,
}: {
  initialBookmarks: Bookmark[];
  user?: { name: string | null; image: string | null };
}) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(initialBookmarks);
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [filtered, setFiltered] = useState<Bookmark[]>(initialBookmarks);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Client-side filter for instant feedback
  const clientFilter = useCallback(
    (q: string, items: Bookmark[], tag: string | null) => {
      let result = items;
      if (tag) {
        result = result.filter((b) => b.tags?.includes(tag));
      }
      if (!q.trim()) return result;
      const lower = q.toLowerCase();
      return result.filter(
        (b) =>
          b.title?.toLowerCase().includes(lower) ||
          b.summary?.toLowerCase().includes(lower) ||
          b.tags?.some((t) => t.toLowerCase().includes(lower))
      );
    },
    []
  );

  // When query or activeTag changes: instant client filter + debounced API call
  useEffect(() => {
    setFiltered(clientFilter(query, bookmarks, activeTag));

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (query.trim()) {
      debounceRef.current = setTimeout(async () => {
        try {
          const res = await fetch(
            `/api/bookmarks?q=${encodeURIComponent(query.trim())}`
          );
          const json = await res.json();
          if (json.success) {
            // Apply tag filter to server results too
            const data: Bookmark[] = json.data;
            setFiltered(
              activeTag ? data.filter((b) => b.tags?.includes(activeTag)) : data
            );
          }
        } catch {
          // Fall back to client filter
        }
      }, 400);
    }

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, bookmarks, activeTag, clientFilter]);

  function handleTagClick(tag: string) {
    setActiveTag((prev) => (prev === tag ? null : tag));
  }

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
          {user && <UserMenu user={user} />}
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

      {/* Active tag filter */}
      {activeTag && (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs text-zinc-400">Filtering by:</span>
          <button
            onClick={() => setActiveTag(null)}
            className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-300 hover:bg-zinc-700 transition-colors"
          >
            {activeTag}
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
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
            No bookmarks match{activeTag ? ` tag "${activeTag}"` : ""}{query ? ` "${query}"` : ""}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-3">
          {filtered.map((bookmark) => (
            <BookmarkCard
              key={bookmark.id}
              bookmark={bookmark}
              onDelete={handleDelete}
              onTagClick={handleTagClick}
              activeTag={activeTag ?? undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
