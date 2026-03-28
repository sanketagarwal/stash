import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const bookmarks = pgTable("bookmarks", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  title: text("title"),
  summary: text("summary"),
  tags: text("tags").array(),
  favicon: text("favicon"),
  createdAt: timestamp("created_at").defaultNow(),
});
