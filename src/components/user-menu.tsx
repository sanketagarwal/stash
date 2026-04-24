"use client";

import { useState, useRef, useEffect } from "react";

export function UserMenu({ user }: { user: { name: string | null; image: string | null } }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 overflow-hidden hover:border-zinc-600 transition-colors"
      >
        {user.image ? (
          <img src={user.image} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="text-xs font-medium text-zinc-400">
            {user.name?.[0]?.toUpperCase() ?? "?"}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 w-48 rounded-xl border border-zinc-700 bg-zinc-900 p-1 shadow-lg">
          <div className="px-3 py-2 border-b border-zinc-800">
            <p className="text-sm font-medium text-zinc-200 truncate">{user.name ?? "User"}</p>
          </div>
          <a
            href="/bookmarklet"
            className="flex w-full items-center rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
          >
            Bookmarklet
          </a>
          <a
            href="/api/auth/signout"
            className="flex w-full items-center rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-red-400 transition-colors"
          >
            Sign out
          </a>
        </div>
      )}
    </div>
  );
}
