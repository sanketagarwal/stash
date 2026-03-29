import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { successResponse, errorResponse } from "@/lib/utils";
import { sql } from "drizzle-orm";

export async function GET() {
  try {
    // Run all queries in parallel
    const [countResult, domainResult, tagResult, timelineResult, readingTimeResult, aiResult] =
      await Promise.all([
        // Total bookmarks
        db.select({ count: sql<number>`count(*)` }).from(bookmarks),

        // Top domains
        db.execute(sql`
          SELECT substring(url from '://([^/]+)') AS domain, count(*)::int AS count
          FROM bookmarks
          GROUP BY domain ORDER BY count DESC LIMIT 10
        `),

        // Top tags
        db.execute(sql`
          SELECT tag, count(*)::int AS count
          FROM bookmarks, unnest(tags) AS tag
          GROUP BY tag ORDER BY count DESC LIMIT 20
        `),

        // Bookmarks per day (last 30 days)
        db.execute(sql`
          SELECT date_trunc('day', created_at)::date::text AS day, count(*)::int AS count
          FROM bookmarks
          WHERE created_at > now() - interval '30 days'
          GROUP BY day ORDER BY day
        `),

        // Reading time stats
        db.execute(sql`
          SELECT
            round(avg(reading_time))::int AS avg,
            max(reading_time)::int AS max,
            min(reading_time)::int AS min,
            round(sum(reading_time))::int AS total
          FROM bookmarks WHERE reading_time IS NOT NULL
        `),

        // AI enrichment rate
        db.execute(sql`
          SELECT
            count(*) FILTER (WHERE summary IS NOT NULL AND summary != '')::int AS with_summary,
            count(*) FILTER (WHERE summary IS NULL OR summary = '')::int AS without_summary,
            round(avg(array_length(tags, 1)), 1)::float AS avg_tags_per_bookmark
          FROM bookmarks
        `),
      ]);

    const totalBookmarks = countResult[0].count;
    const domains = domainResult.rows as { domain: string; count: number }[];
    const tags = tagResult.rows as { tag: string; count: number }[];
    const timeline = timelineResult.rows as { day: string; count: number }[];
    const readingTime = readingTimeResult.rows[0] as {
      avg: number | null;
      max: number | null;
      min: number | null;
      total: number | null;
    };
    const ai = aiResult.rows[0] as {
      with_summary: number;
      without_summary: number;
      avg_tags_per_bookmark: number | null;
    };

    return successResponse({
      totalBookmarks,
      uniqueTags: tags.length,
      uniqueDomains: domains.length,
      domains,
      tags,
      timeline,
      readingTime,
      ai,
    });
  } catch (error) {
    console.error("GET /api/stats error:", error);
    return errorResponse("Internal server error", 500);
  }
}
