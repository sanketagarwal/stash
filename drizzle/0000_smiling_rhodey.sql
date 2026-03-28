CREATE TABLE "bookmarks" (
	"id" serial PRIMARY KEY NOT NULL,
	"url" text NOT NULL,
	"title" text,
	"summary" text,
	"tags" text[],
	"favicon" text,
	"created_at" timestamp DEFAULT now()
);
