"use client";

import { useState } from "react";
import { Bookmark } from "@/lib/types";

const TAG_COLORS = [
  "bg-blue-500/15 text-blue-400",
  "bg-emerald-500/15 text-emerald-400",
  "bg-violet-500/15 text-violet-400",
  "bg-amber-500/15 text-amber-400",
  "bg-rose-500/15 text-rose-400",
  "bg-cyan-500/15 text-cyan-400",
  "bg-pink-500/15 text-pink-400",
  "bg-teal-500/15 text-teal-400",
];

function tagColor(tag: string) {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  }
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

function timeAgo(date: string) {
  const seconds = Math.floor(
    (Date.now() - new Date(date).getTime()) / 1000
  );
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function BookmarkCard({
  bookmark,
  onDelete,
  onTagClick,
  activeTag,
}: {
  bookmark: Bookmark;
  onDelete?: (id: number) => void;
  onTagClick?: (tag: string) => void;
  activeTag?: string;
}) {
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <div className="group relative rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 hover:border-zinc-700 hover:bg-zinc-900 transition-all">
      {/* Delete button */}
      {onDelete && (
        <button
          onClick={() => setShowConfirm(true)}
          className="absolute top-3 right-3 rounded-md p-1 text-zinc-600 opacity-0 group-hover:opacity-100 hover:bg-zinc-800 hover:text-zinc-400 transition-all"
          aria-label="Delete bookmark"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}

      {/* Delete confirmation modal */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={() => setShowConfirm(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-zinc-700 bg-zinc-900 p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-medium text-zinc-100">
              Delete bookmark?
            </h3>
            <p className="mt-2 text-xs text-zinc-400">
              This will permanently remove{" "}
              <span className="text-zinc-300">
                {bookmark.title || bookmark.url}
              </span>
              . This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setShowConfirm(false)}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowConfirm(false);
                  onDelete?.(bookmark.id);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-500 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Favicon + Title */}
      <div className="flex items-start gap-2.5 pr-6">
        {bookmark.favicon && (
          <img
            src={bookmark.favicon}
            alt=""
            className="mt-0.5 h-4 w-4 rounded-sm shrink-0"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        )}
        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-zinc-100 hover:text-white leading-snug line-clamp-2"
        >
          {bookmark.title || bookmark.url}
        </a>
      </div>

      {/* Summary */}
      {bookmark.summary && (
        <p className="mt-2.5 text-xs leading-relaxed text-zinc-400 line-clamp-3">
          {bookmark.summary}
        </p>
      )}

      {/* Tags + time */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {bookmark.tags?.map((tag) => (
          <button
            key={tag}
            onClick={() => onTagClick?.(tag)}
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition-opacity ${tagColor(tag)} ${
              activeTag && activeTag !== tag ? "opacity-40" : ""
            } ${onTagClick ? "cursor-pointer hover:opacity-80" : ""}`}
          >
            {tag}
          </button>
        ))}
        {bookmark.readingTime && (
          <span className="text-[11px] text-zinc-600 shrink-0">
            {bookmark.readingTime} min read
          </span>
        )}
        <span className="ml-auto text-[11px] text-zinc-600 shrink-0">
          {timeAgo(bookmark.createdAt)}
        </span>
      </div>
    </div>
  );
}
