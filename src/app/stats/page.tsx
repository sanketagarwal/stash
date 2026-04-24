import { db } from "@/db";
import { sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { StatsDashboard } from "@/components/stats-dashboard";

export const dynamic = "force-dynamic";

export default async function StatsPage() {
  const session = await auth();
  if (!session?.user) redirect("/api/auth/signin");

  const userId = session.user.id;

  const [countResult, domainResult, tagResult, timelineResult, readingTimeResult, aiResult] =
    await Promise.all([
      db.execute(sql`SELECT count(*)::int AS count FROM bookmarks WHERE user_id = ${userId}`),
      db.execute(sql`
        SELECT substring(url from '://([^/]+)') AS domain, count(*)::int AS count
        FROM bookmarks WHERE user_id = ${userId}
        GROUP BY domain ORDER BY count DESC LIMIT 10
      `),
      db.execute(sql`
        SELECT tag, count(*)::int AS count
        FROM bookmarks, unnest(tags) AS tag
        WHERE user_id = ${userId}
        GROUP BY tag ORDER BY count DESC LIMIT 20
      `),
      db.execute(sql`
        SELECT date_trunc('day', created_at)::date::text AS day, count(*)::int AS count
        FROM bookmarks
        WHERE created_at > now() - interval '30 days' AND user_id = ${userId}
        GROUP BY day ORDER BY day
      `),
      db.execute(sql`
        SELECT
          round(avg(reading_time))::int AS avg,
          max(reading_time)::int AS max,
          min(reading_time)::int AS min,
          round(sum(reading_time))::int AS total
        FROM bookmarks WHERE reading_time IS NOT NULL AND user_id = ${userId}
      `),
      db.execute(sql`
        SELECT
          count(*) FILTER (WHERE summary IS NOT NULL AND summary != '')::int AS with_summary,
          count(*) FILTER (WHERE summary IS NULL OR summary = '')::int AS without_summary,
          round(avg(array_length(tags, 1)), 1)::float AS avg_tags_per_bookmark
        FROM bookmarks WHERE user_id = ${userId}
      `),
    ]);

  const data = {
    totalBookmarks: (countResult.rows[0] as { count: number }).count,
    uniqueTags: (tagResult.rows as { tag: string; count: number }[]).length,
    uniqueDomains: (domainResult.rows as { domain: string; count: number }[]).length,
    domains: domainResult.rows as { domain: string; count: number }[],
    tags: tagResult.rows as { tag: string; count: number }[],
    timeline: timelineResult.rows as { day: string; count: number }[],
    readingTime: (readingTimeResult.rows[0] ?? { avg: null, max: null, min: null, total: null }) as {
      avg: number | null; max: number | null; min: number | null; total: number | null;
    },
    ai: (aiResult.rows[0] ?? { with_summary: 0, without_summary: 0, avg_tags_per_bookmark: null }) as {
      with_summary: number; without_summary: number; avg_tags_per_bookmark: number | null;
    },
  };

  return <StatsDashboard data={data} />;
}
