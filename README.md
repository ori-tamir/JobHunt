# JobHunt

אתר הכנה לראיונות עבודה לסטודנטים להנדסת חשמל, מחשבים ומדעי המחשב. עברית, מימין לשמאל.

## Stack
- Next.js 16 (App Router) + TypeScript, Tailwind CSS 4
- Supabase: Postgres, auth, row level security
- Vercel hosting

## Local development
```bash
cp .env.example .env.local   # fill in the Supabase URL and publishable key
npm install
npm run dev
```

## Database
- `supabase/migrations/` holds the schema, RLS policies and the catalog seed, applied in order.
- The catalog seed is generated from `supabase/seed-data/*.csv`:
  `python3 scripts/build_seed.py` rewrites `20261214000002_seed_catalog.sql`. It is idempotent (upserts by natural keys).
- Shared catalog tables (`domains`, `roles`, `topics`, `topic_roles`, `tasks`) are readable by everyone and writable by admins only.
  Every per-user table is readable and writable only by its owner.

## Structure
- `src/lib/scoring.ts`: topic weakness score and "next task" selection
- `src/lib/data.ts`: server-side data access
- `src/app/actions.ts`: server actions for marking tasks, notes, closing topics
- `src/proxy.ts`: refreshes the Supabase session and redirects signed-out users to `/login`
