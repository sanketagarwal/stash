# Stash

AI-powered bookmark manager. Paste a URL; Claude generates a summary + tags; everything is searchable, organizable into collections, and accessible via a bookmarklet.

> ⚠️ **Everything here is being tested.** Schema, auth, bookmarklet, and collections are all actively in development on `feature/auth-and-bookmarklet`. Expect breaking changes.

## Stack

- **Next.js 16** (App Router) + React 19 + TypeScript (strict)
- **Tailwind CSS v4**
- **Neon Postgres** via `@neondatabase/serverless`
- **Drizzle ORM** for queries + migrations
- **NextAuth.js v5** (GitHub OAuth, JWT strategy)
- **Anthropic Claude** (Sonnet for speed, Opus for deeper analysis)
- **pnpm**

## Getting Started

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

### Environment

Create `.env.local`:

```bash
DATABASE_URL=postgres://...           # Neon connection string
ANTHROPIC_API_KEY=sk-ant-...
AUTH_SECRET=...                       # openssl rand -base64 32
AUTH_GITHUB_ID=...
AUTH_GITHUB_SECRET=...
```

## Database

Managed with Drizzle ORM against Neon Postgres. Schema lives in `src/db/schema.ts`.

### Tables

| Table | Purpose |
|---|---|
| `users` | GitHub-auth'd accounts (`github_id` unique, name/email/image) |
| `api_tokens` | SHA-256–hashed tokens for bookmarklet / programmatic access. Prefix `stash_`. Raw token returned only on creation |
| `bookmarks` | URL, title, AI summary, tags[], favicon, reading time, scoped by `user_id` |
| `collections` | Named buckets of bookmarks. `is_public` flag exposes a shareable page |
| `bookmark_collections` | Join table (composite PK on `bookmark_id` + `collection_id`) |

All user-owned rows cascade-delete with the user.

### Migrations

```bash
npx drizzle-kit generate   # Create a migration from schema changes
npx drizzle-kit migrate    # Apply migrations
npx drizzle-kit push       # Push schema directly (dev shortcut — skips migration files)
```

Migration files live in `drizzle/` and are committed to the repo.

## Commands

```bash
pnpm dev          # Start dev server
pnpm build        # Production build (run before deploying)
pnpm lint         # ESLint (core-web-vitals + typescript)
pnpm start        # Start production server
```

## Testing Status

🚧 All features below are **under active testing** — please file issues or poke around:

- **Auth** — NextAuth v5 + GitHub OAuth, JWT strategy. `resolveUser()` accepts session cookie *or* `Bearer` API token.
- **Bookmarks** — create/list/delete/search. AI summary + tags are generated on save; failures are non-fatal.
- **Collections** — group bookmarks, mark public/private, public share pages.
- **Bookmarklet** — `/bookmarklet` generates a draggable JS snippet with an embedded API token. CORS is enabled on `POST /api/bookmarks` only.
- **Browser import** — upload an exported bookmarks HTML file; streams progress back to the client.
- **Stats** — `/stats` dashboard with usage analytics.

## Project Layout

```
src/app/        Pages + API route handlers
src/components/ React components (one per file, named exports)
src/lib/        ai.ts, prompts.ts, auth.ts, auth-utils.ts, types.ts, utils.ts
src/db/         schema.ts, queries.ts, connection
drizzle/        Generated SQL migrations
```

Path alias: `@/*` → `./src/*`.

## Deploy

Deploys to Vercel. Run `pnpm build` locally first to catch type/lint errors.
