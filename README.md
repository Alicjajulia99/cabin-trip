# Cabin trip 🏔️

A small website for our cabin trip: a feed for updates, photos, questions and polls (with a shopping list per option), a group chat, a day-by-day plan, a list of who brings what, all the practical info, and RSVPs.

- **React + TypeScript**, built with **Vite**, styled with **CSS Modules**
- Data, logins and photos live in **Supabase** (free plan)
- Hosted free on **GitHub Pages**, deployed automatically on every push

## Run it on your computer

You need [Node.js](https://nodejs.org) (version 20 or newer).

```bash
npm install     # first time only
npm run dev     # opens http://localhost:5173
```

The site talks to the real Supabase project, so anything you post here is real.
To try it with sample data instead, empty `SUPABASE_URL` in `src/config.ts` (demo mode).

Other commands:

```bash
npm run build      # type-check + build to dist/
npm run preview    # serve the built site locally
npm run typecheck  # only check types
```

## Put it online (GitHub Pages)

1. Push this folder to a GitHub repo (e.g. `cabin-trip`), branch `main`.
2. On GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` now builds and publishes the site (see the **Actions** tab).
   The address is `https://<your-username>.github.io/<repo-name>/`.

## How people join

1. Send the link in the group chat.
2. Tell them the **secret word** separately (it is not in the code).
3. First time: **New here** → name, email, password and the secret word.
4. Later, on any phone or browser: **Log in** with email and password.
   "Forgot password?" sends a reset link by email.

Tip: on a phone, *Share → Add to Home Screen* makes it feel like an app.

## Supabase settings

- Database tables, security rules, live updates and photo storage: `supabase/schema.sql`
- **Authentication → Sign In / Providers → Email**: "Confirm email" **off**
- **Authentication → URL Configuration**: Site URL = your GitHub Pages address; add
  `http://localhost:5173/**` under Redirect URLs (for password reset emails while testing)
- Change the secret word in **SQL Editor**:
  ```sql
  update trip_secret set code = 'your-new-word' where id = 1;
  ```
  People who already joined stay in.

## How it's protected

- Only logged-in members who typed the secret word can read or write anything (row-level security on every table).
- The secret word can't be read through the API, and wrong guesses are limited (5 per person per hour, 100 in total per hour).
- People can only delete their own posts, comments and messages. The plan, bring list and info are shared.
- Photos are in a private storage bucket, shown through links that expire after 12 hours.
- `src/config.ts` holds the project URL and the *public* anon key. Those are meant to be public. Never put the service_role / secret key in this project.

## Project structure

```
src/
  main.tsx              app entry
  App.tsx               layout + tab switching
  config.ts             Supabase URL + public key
  types.ts              data types + the Api interface
  state/TripContext.tsx all shared state: data, login, live updates, toasts
  lib/supabaseApi.ts    talks to Supabase
  lib/demoApi.ts        local sample data for demo mode
  lib/utils.ts, hooks.ts
  components/           Hero, Tabs, AuthModal, Avatar, Toast
  views/                Feed (+ Poll), Chat, Plan, Bring, Info, Crew
  styles/global.css     colours + base styles (change the theme here)
  styles/ui.module.css  shared buttons, cards, forms
supabase/schema.sql     database setup
.github/workflows/      GitHub Pages deploy
```

Free-plan note: Supabase pauses a project after a week with no activity. If the site says it can't connect, open the project on supabase.com and click **Restore**.
