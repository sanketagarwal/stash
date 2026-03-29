"use client";

import { useState, useRef } from "react";

interface ParsedBookmark {
  url: string;
  title: string;
}

interface ImportResult {
  index: number;
  total: number;
  status: "ok" | "skipped" | "error";
  url?: string;
  bookmark?: { id: number; url: string; title: string | null };
  error?: string;
}

type Phase = "upload" | "preview" | "importing" | "done";

function parseBookmarksHtml(html: string): ParsedBookmark[] {
  const results: ParsedBookmark[] = [];
  const regex = /<A\s+HREF="([^"]+)"[^>]*>([^<]*)<\/A>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const rawUrl = match[1];
    const title = match[2].trim();
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        // Use normalized URL (parsed.href) for consistency with server-side validation
        results.push({ url: parsed.href, title });
      }
    } catch {
      // skip invalid URLs
    }
  }
  // Deduplicate by normalized URL
  const seen = new Set<string>();
  return results.filter((b) => {
    if (seen.has(b.url)) return false;
    seen.add(b.url);
    return true;
  });
}

export function ImportForm() {
  const [phase, setPhase] = useState<Phase>("upload");
  const [parsed, setParsed] = useState<ParsedBookmark[]>([]);
  const [results, setResults] = useState<ImportResult[]>([]);
  const [summary, setSummary] = useState({ imported: 0, skipped: 0, failed: 0 });
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File) {
    setError("");
    if (!file.name.endsWith(".html") && !file.name.endsWith(".htm")) {
      setError("Please select an HTML file (Chrome bookmarks export).");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const html = e.target?.result as string;
      const bookmarks = parseBookmarksHtml(html);
      if (bookmarks.length === 0) {
        setError("No bookmarks found in this file. Make sure it's a Chrome bookmarks export.");
        return;
      }
      setParsed(bookmarks);
      setPhase("preview");
    };
    reader.readAsText(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  async function startImport() {
    setPhase("importing");
    setResults([]);
    setSummary({ imported: 0, skipped: 0, failed: 0 });
    setError("");

    try {
      const res = await fetch("/api/bookmarks/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookmarks: parsed }),
      });

      if (!res.ok || !res.body) {
        const json = await res.json().catch(() => ({ error: "Import failed" }));
        setError(json.error || "Import failed");
        setPhase("preview");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event = JSON.parse(line);
            if (event.done) {
              setSummary({ imported: event.imported, skipped: event.skipped, failed: event.failed });
              setPhase("done");
            } else {
              setResults((prev) => [...prev, event as ImportResult]);
            }
          } catch {
            // skip malformed lines
          }
        }
      }

      // Process any remaining buffer
      if (buffer.trim()) {
        try {
          const event = JSON.parse(buffer);
          if (event.done) {
            setSummary({ imported: event.imported, skipped: event.skipped, failed: event.failed });
            setPhase("done");
          }
        } catch {
          // ignore
        }
      }
    } catch {
      setError("Network error during import.");
      setPhase("preview");
    }
  }

  const progress = results.length;
  const total = parsed.length;
  const pct = total > 0 ? Math.round((progress / total) * 100) : 0;

  return (
    <div>
      {/* Upload phase */}
      {phase === "upload" && (
        <div>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-12 text-center transition-colors ${
              dragOver
                ? "border-zinc-500 bg-zinc-800/50"
                : "border-zinc-700 hover:border-zinc-600 hover:bg-zinc-900"
            }`}
          >
            <svg className="mx-auto h-10 w-10 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <p className="mt-3 text-sm text-zinc-300">
              Drop your Chrome bookmarks export file here
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              or click to browse (.html)
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".html,.htm"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
          </div>
          <p className="mt-4 text-xs text-zinc-600">
            Export from Chrome: Bookmarks Manager (Ctrl+Shift+O) → ⋮ → Export bookmarks
          </p>
        </div>
      )}

      {/* Preview phase */}
      {phase === "preview" && (
        <div>
          <p className="text-sm text-zinc-300">
            Found <span className="font-medium text-zinc-100">{parsed.length}</span> bookmarks
          </p>
          <div className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-900/50">
            {parsed.map((b, i) => (
              <div key={i} className="border-b border-zinc-800/50 px-3 py-2 last:border-0">
                <p className="truncate text-xs text-zinc-300">{b.title || b.url}</p>
                <p className="truncate text-[11px] text-zinc-600">{b.url}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => { setPhase("upload"); setParsed([]); setError(""); }}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={startImport}
              className="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-medium text-zinc-900 hover:bg-white transition-colors"
            >
              Import {parsed.length} bookmarks
            </button>
          </div>
        </div>
      )}

      {/* Importing phase */}
      {phase === "importing" && (
        <div>
          <div className="flex items-center justify-between text-sm text-zinc-300">
            <span>Importing bookmarks...</span>
            <span className="text-zinc-500">{progress} / {total} ({pct}%)</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-zinc-100 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-4 max-h-64 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-900/50">
            {results.map((r, i) => (
              <div key={i} className="flex items-center gap-2 border-b border-zinc-800/50 px-3 py-2 last:border-0">
                <span className="shrink-0">
                  {r.status === "ok" && <span className="text-emerald-400 text-xs">&#10003;</span>}
                  {r.status === "skipped" && <span className="text-amber-400 text-xs">&#8212;</span>}
                  {r.status === "error" && <span className="text-red-400 text-xs">&#10007;</span>}
                </span>
                <span className="truncate text-xs text-zinc-400">
                  {r.bookmark?.title || r.url || `Bookmark ${r.index + 1}`}
                </span>
                {r.status === "skipped" && (
                  <span className="ml-auto shrink-0 text-[11px] text-zinc-600">duplicate</span>
                )}
                {r.status === "error" && (
                  <span className="ml-auto shrink-0 text-[11px] text-red-400/70">{r.error}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Done phase */}
      {phase === "done" && (
        <div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center">
            <p className="text-lg font-medium text-zinc-100">Import complete</p>
            <div className="mt-3 flex justify-center gap-6 text-sm">
              <div>
                <span className="font-medium text-emerald-400">{summary.imported}</span>
                <span className="ml-1 text-zinc-500">imported</span>
              </div>
              {summary.skipped > 0 && (
                <div>
                  <span className="font-medium text-amber-400">{summary.skipped}</span>
                  <span className="ml-1 text-zinc-500">skipped</span>
                </div>
              )}
              {summary.failed > 0 && (
                <div>
                  <span className="font-medium text-red-400">{summary.failed}</span>
                  <span className="ml-1 text-zinc-500">failed</span>
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => { setPhase("upload"); setParsed([]); setResults([]); setError(""); }}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
            >
              Import more
            </button>
            <a
              href="/"
              className="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-medium text-zinc-900 hover:bg-white transition-colors"
            >
              View bookmarks
            </a>
          </div>
        </div>
      )}

      {/* Error display */}
      {error && (
        <p className="mt-3 text-xs text-red-400">{error}</p>
      )}
    </div>
  );
}
