# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Tech Stack
- Next.js 16 App Router, TypeScript strict mode, Tailwind CSS v4
- Neon Postgres via `@neondatabase/serverless`, Drizzle ORM for queries
- NextAuth.js v5 (Auth.js) with GitHub OAuth, JWT strategy
- Anthropic SDK (Claude Sonnet for speed, Claude Opus for complex analysis)
- Package manager: pnpm

## Commands

```bash
pnpm dev          # Start dev server (localhost:3000)
pnpm build        # Production build
pnpm lint         # ESLint (flat config, core-web-vitals + typescript)
pnpm start        # Start production server
```

Database:
```bash
npx drizzle-kit generate   # Generate migration from schema changes
npx drizzle-kit migrate    # Apply migrations
npx drizzle-kit push       # Push schema directly (dev shortcut)
```

## API Conventions
- All routes in `src/app/api/` using Route Handlers
- Every response: `{ success: boolean, data?: T, error?: string }`
- Validate all input — return 400 with descriptive error
- Use Drizzle typed queries — avoid raw SQL where possible
- async/await, no callbacks, proper try-catch on every route

## AI Integration
- All AI calls go through `src/lib/ai.ts` — never call Anthropic directly from routes
- System prompts centralized in `src/lib/prompts.ts`
- Always parse AI JSON responses with validation
- AI failures are non-fatal — bookmarks save without summary/tags if the call fails

## Frontend
- Server Components by default, Client Components only for interactivity
- Components in `src/components/`, one component per file
- Tailwind only — no CSS modules, no styled-components
- Dark mode first, responsive
- Loading states for every async operation

## Code Style
- TypeScript strict, no `any` types
- Named exports, no default exports for components (except Next.js pages/layouts which require default exports)
- Descriptive names, no abbreviations

## Structure
```
src/app/        — pages + API routes
src/components/ — React components
src/lib/        — utilities (ai.ts, prompts.ts, types.ts, utils.ts)
src/db/         — Drizzle schema + connection
```

## Key Patterns
- Path alias: `@/*` maps to `./src/*`
- Environment variables: `DATABASE_URL`, `ANTHROPIC_API_KEY`, `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` in `.env.local`
- Page fetch uses 10s timeout with `AbortSignal.timeout`
- Next.js 16 dynamic params use `Promise<{ id: string }>` pattern
- Search: instant client-side filter + 400ms debounced server-side ILIKE query
- Auth: NextAuth v5 with GitHub OAuth (JWT strategy), `resolveUser()` in `src/lib/auth-utils.ts` checks both session and Bearer token
- API tokens: SHA-256 hashed, raw token returned only on creation. Prefix: `stash_`
- All API routes require auth via `resolveUser()`, all queries scoped by `userId`
- Bookmarklet: `/bookmarklet` page generates draggable JS snippet with embedded API token
- CORS: only `POST /api/bookmarks` has CORS headers (for bookmarklet cross-origin requests)

## Rules
- URLs must be validated (http/https) before saving
- Never expose API keys in client code
- Run `pnpm build` before deploying
- Update this file when adding features
