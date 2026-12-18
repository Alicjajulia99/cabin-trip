# Cabin trip — project notes for Claude

A private group site for a cabin trip with ~13 friends: feed (updates, questions, photos, polls), group chat, day-by-day plan, "who brings what" list, practical info, and RSVPs. Live at https://alicjajulia99.github.io/cabin-trip/

## Stack
- React 19 + TypeScript (strict), Vite, **CSS Modules** (one `*.module.css` next to each component)
- Supabase (project ref `dwldyfgwzrjifgzzmdty`, region eu-north-1, free plan) for database, auth, realtime and photo storage
- GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`): every push to `main` builds and deploys. Pages source = "GitHub Actions".

## Commands
```bash
npm install
npm run dev        # http://localhost:5173 — talks to the REAL Supabase project
npm run build      # tsc --noEmit + vite build (must pass before pushing)
npm run typecheck
```
Demo mode: set `SUPABASE_URL = ""` in `src/config.ts` → uses `src/lib/demoApi.ts` with local sample data (localStorage). Handy for UI work without touching real data. Don't commit that change.

## Structure
- `src/types.ts` — all row types, `Tables`, `TABLES` list, and the `Api` interface both backends implement
- `src/lib/supabaseApi.ts` — real backend (auth, CRUD, realtime, signed photo URLs). `ORDER` sets sort/limit per table
- `src/lib/demoApi.ts` — local backend + seed data. Bump `KEY` when the data shape changes
- `src/state/TripContext.tsx` — all shared state: `data`, `me`, auth modal mode, `act()` (save + toast), live-reload queue
- `src/components/` — Hero (SVG scene), Tabs, AuthModal, Avatar, Toast, RichText (safe links + `[word](url)`), LinkInserter ("Add link" button)
- `src/views/` — Feed (+ Poll), Chat, Plan, Bring, Info, Crew
- `src/styles/global.css` — theme tokens (cozy Scandinavian: forest green, wood, lingonberry, oat) + base elements; `ui.module.css` — shared buttons/cards/forms
- `supabase/schema.sql` — full database setup (keep it in sync with any migration you apply)

Adding a table: add the type + `Tables` key + `TABLES` entry in `types.ts`, an empty array in `EMPTY` (TripContext), optional `ORDER` entry, demo seed data, then the SQL (table, RLS policies, add to `supabase_realtime` publication) in Supabase **and** in `schema.sql`.

## Auth & security model
- Email + password accounts ("Confirm email" is OFF in Supabase). New users also type a **secret word** once; `join_trip(code, name)` (security definer RPC) adds them to `members`.
- The secret word lives only in the `trip_secret` table (no RLS policies → unreadable via API). **Never put it in the repo.** Change it with `update trip_secret set code = '…' where id = 1;`
- Wrong-word attempts are rate-limited via `join_attempts` (5/person/hour, 100 total/hour).
- RLS on every table: only members (`is_member()`) can read/write. Posts/comments/messages: delete own only; posts update own (used to close polls). Plan, bring, info, option_items: shared, any member can edit.
- Polls: posts with `kind = 'poll'` + `poll_options`, `poll_votes`, `option_items`. Trigger `poll_vote_rules` enforces single choice and blocks votes on closed polls. Picking a winner closes the poll and copies that option's items to `bring`.
- Photos: private `photos` bucket, shown via signed URLs (12 h).
- `src/config.ts` holds the project URL + public anon key (meant to be public). Never add the service_role/secret key.
- User text is rendered as React text only (no `dangerouslySetInnerHTML`); `RichText` only creates http(s) links.

## Supabase dashboard settings
- Authentication → Providers → Email: Confirm email OFF; anonymous sign-ins OFF
- Authentication → URL Configuration: Site URL `https://alicjajulia99.github.io/cabin-trip/`, redirect URLs include that `/**` and `http://localhost:5173/**`
- Free plan pauses after ~7 days without activity → "Restore" in the dashboard

## Working notes
- The owner (Alicja) prefers plain, simple explanations and step-by-step instructions.
- Test changes on phone width (390px) too — on phones the tabs become a bottom bar.
- The old vanilla-JS version is in `~/Documents/cabin-trip-old-js-version` (backup, not used).
