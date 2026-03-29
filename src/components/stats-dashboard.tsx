"use client";

interface StatsData {
  totalBookmarks: number;
  uniqueTags: number;
  uniqueDomains: number;
  domains: { domain: string; count: number }[];
  tags: { tag: string; count: number }[];
  timeline: { day: string; count: number }[];
  readingTime: { avg: number | null; max: number | null; min: number | null; total: number | null };
  ai: { with_summary: number; without_summary: number; avg_tags_per_bookmark: number | null };
}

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

function tagColor(index: number) {
  return TAG_COLORS[index % TAG_COLORS.length];
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
      <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold text-zinc-100">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}

function DomainBar({ domain, count, max }: { domain: string; count: number; max: number }) {
  const pct = Math.max((count / max) * 100, 4);
  return (
    <div className="flex items-center gap-3">
      <span className="w-40 truncate text-sm text-zinc-300 shrink-0">{domain}</span>
      <div className="flex-1 h-6 rounded-md bg-zinc-800/50 overflow-hidden">
        <div
          className="h-full rounded-md bg-blue-500/30 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-zinc-500 w-8 text-right">{count}</span>
    </div>
  );
}

function TimelineBar({ day, count, max }: { day: string; count: number; max: number }) {
  const pct = Math.max((count / max) * 100, 8);
  const label = new Date(day + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  return (
    <div className="flex flex-col items-center gap-1.5 flex-1 min-w-[40px]">
      <span className="text-xs font-medium text-zinc-400">{count}</span>
      <div className="w-full h-32 rounded-md bg-zinc-800/50 flex items-end overflow-hidden">
        <div
          className="w-full rounded-md bg-emerald-500/30 transition-all"
          style={{ height: `${pct}%` }}
        />
      </div>
      <span className="text-[10px] text-zinc-500">{label}</span>
    </div>
  );
}

export function StatsDashboard({ data }: { data: StatsData }) {
  const totalWithAI = data.ai.with_summary + data.ai.without_summary;
  const aiRate = totalWithAI > 0 ? Math.round((data.ai.with_summary / totalWithAI) * 100) : 0;
  const maxDomain = data.domains[0]?.count ?? 1;
  const maxTimeline = Math.max(...data.timeline.map((t) => t.count), 1);
  const maxTagCount = data.tags[0]?.count ?? 1;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-16">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Stats</h1>
        <a
          href="/"
          className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300 transition-colors"
        >
          Back
        </a>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Bookmarks" value={data.totalBookmarks} />
        <StatCard label="Unique Tags" value={data.uniqueTags} />
        <StatCard label="Domains" value={data.uniqueDomains} />
        <StatCard
          label="AI Enriched"
          value={`${aiRate}%`}
          sub={`${data.ai.with_summary} of ${totalWithAI}`}
        />
      </div>

      {/* Reading time */}
      {data.readingTime.avg != null && (
        <div className="mt-6 grid grid-cols-3 gap-3">
          <StatCard label="Avg Read Time" value={`${data.readingTime.avg} min`} />
          <StatCard label="Total Read Time" value={`${data.readingTime.total} min`} />
          <StatCard
            label="Tags / Bookmark"
            value={data.ai.avg_tags_per_bookmark ?? 0}
          />
        </div>
      )}

      {/* Timeline */}
      {data.timeline.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-medium text-zinc-400 mb-4">Bookmarks Over Time</h2>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
            <div className="flex gap-2 items-end">
              {data.timeline.map((t) => (
                <TimelineBar key={t.day} day={t.day} count={t.count} max={maxTimeline} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Top domains */}
      {data.domains.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-medium text-zinc-400 mb-4">Top Domains</h2>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2.5">
            {data.domains.map((d) => (
              <DomainBar key={d.domain} domain={d.domain} count={d.count} max={maxDomain} />
            ))}
          </div>
        </section>
      )}

      {/* Tag cloud */}
      {data.tags.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-medium text-zinc-400 mb-4">Tag Cloud</h2>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
            <div className="flex flex-wrap gap-2">
              {data.tags.map((t, i) => {
                const scale = 0.75 + (t.count / maxTagCount) * 0.5;
                return (
                  <span
                    key={t.tag}
                    className={`inline-flex items-center rounded-full px-3 py-1 font-medium ${tagColor(i)}`}
                    style={{ fontSize: `${scale}rem` }}
                  >
                    {t.tag}
                    <span className="ml-1.5 opacity-60">{t.count}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
