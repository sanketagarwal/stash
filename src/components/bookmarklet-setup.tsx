"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { generateBookmarkletCode } from "@/lib/bookmarklet-code";

interface Token {
  id: number;
  name: string;
  createdAt: string;
}

interface BookmarkletSetupProps {
  initialTokens: Token[];
  origin: string;
}

export function BookmarkletSetup({ initialTokens, origin }: BookmarkletSetupProps) {
  const [tokens, setTokens] = useState<Token[]>(initialTokens);
  const [newTokenName, setNewTokenName] = useState("");
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const bookmarkletRef = useRef<HTMLAnchorElement>(null);

  // React blocks javascript: URLs, so set href via DOM after render
  const setBookmarkletHref = useCallback(() => {
    if (bookmarkletRef.current && createdToken) {
      bookmarkletRef.current.setAttribute(
        "href",
        generateBookmarkletCode(createdToken, origin)
      );
    }
  }, [createdToken, origin]);

  useEffect(() => {
    setBookmarkletHref();
  }, [setBookmarkletHref]);

  async function handleCreate() {
    if (!newTokenName.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newTokenName.trim() }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error);
        return;
      }
      setCreatedToken(json.data.token);
      setTokens((prev) => [
        ...prev,
        { id: json.data.id, name: json.data.name, createdAt: json.data.createdAt },
      ]);
      setNewTokenName("");
    } catch {
      setError("Failed to create token");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      const res = await fetch(`/api/tokens/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        setTokens((prev) => prev.filter((t) => t.id !== id));
      }
    } catch {
      // silently fail
    }
  }

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Instructions */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
        <h2 className="text-sm font-medium text-zinc-100 mb-2">How it works</h2>
        <ol className="list-decimal list-inside text-xs text-zinc-400 space-y-1.5">
          <li>Create an API token below</li>
          <li>Drag the bookmarklet button to your bookmarks bar</li>
          <li>Click it on any page to save the URL to Stash</li>
        </ol>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-800/50 bg-red-900/20 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Create token */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
        <h2 className="text-sm font-medium text-zinc-100 mb-3">Create API Token</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={newTokenName}
            onChange={(e) => setNewTokenName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            placeholder="Token name (e.g. My Laptop)"
            className="flex-1 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-zinc-500 focus:outline-none"
          />
          <button
            onClick={handleCreate}
            disabled={loading || !newTokenName.trim()}
            className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-white disabled:opacity-50 transition-colors"
          >
            {loading ? "Creating..." : "Create"}
          </button>
        </div>
      </div>

      {/* Just-created token */}
      {createdToken && (
        <div className="rounded-xl border border-emerald-800/50 bg-emerald-900/20 p-5">
          <h2 className="text-sm font-medium text-emerald-400 mb-2">
            Token Created
          </h2>
          <p className="text-xs text-zinc-400 mb-3">
            Copy this token now &mdash; it won&apos;t be shown again.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 rounded-lg bg-zinc-800 px-3 py-2 text-xs text-zinc-300 font-mono overflow-x-auto">
              {createdToken}
            </code>
            <button
              onClick={() => handleCopy(createdToken)}
              className="shrink-0 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-emerald-800/30">
            <p className="text-xs text-zinc-400 mb-3">
              Drag this button to your bookmarks bar:
            </p>
            <a
              ref={bookmarkletRef}
              href="#"
              onClick={(e) => e.preventDefault()}
              className="inline-block rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-white transition-colors cursor-grab active:cursor-grabbing"
              draggable
            >
              + Save to Stash
            </a>
            <p className="mt-2 text-[11px] text-zinc-600">
              Or right-click &rarr; &quot;Bookmark This Link&quot;
            </p>
          </div>
        </div>
      )}

      {/* Existing tokens */}
      {tokens.length > 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
          <h2 className="text-sm font-medium text-zinc-100 mb-3">Your Tokens</h2>
          <div className="space-y-2">
            {tokens.map((token) => (
              <div
                key={token.id}
                className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2"
              >
                <div>
                  <span className="text-sm text-zinc-200">{token.name}</span>
                  <span className="ml-2 text-[11px] text-zinc-600">
                    {new Date(token.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <button
                  onClick={() => handleDelete(token.id)}
                  className="rounded-md p-1 text-zinc-600 hover:bg-zinc-800 hover:text-red-400 transition-colors"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
