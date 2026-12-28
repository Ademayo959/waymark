# Waymark

Waymark site: landing page (`/`), waitlist page for sharing (`/waitlist`), sign up (`/signup`) and log in (`/login`).
Built with Next.js (App Router), TypeScript, Tailwind CSS and Supabase.

## Setup

1. Install dependencies: `npm install`
2. In the Supabase SQL editor, run `supabase/migrations/20251226000000_create_waitlist.sql`
   (or `supabase db push` if you use the Supabase CLI).
3. Copy `.env.example` to `.env.local` and fill in `SUPABASE_URL` and
   `SUPABASE_PUBLISHABLE_KEY` from Project Settings > API.
4. Run `npm run dev` and open http://localhost:3000.

## How the waitlist works

- The form posts to a server action (`src/app/waitlist/actions.ts`) that validates the email with Zod
  and inserts it into `public.waitlist`.
- The site only uses the public key. Row-level security lets that key insert rows and nothing else,
  so signups can only be read from the Supabase dashboard.
- Repeat signups show the same success message, so the form doesn't reveal who is already on the list.
- The landing page (`/`) has its own signup in the footer (`#join`). The goal typed into the hero is
  carried down to it and saved with the email, unless the visitor removes it.
- `/waitlist` is a standalone page for sharing. It uses the same signup form.

## Sign up and log in

- Uses Supabase Auth (email + password, and Google). Sessions are stored in httpOnly cookies via `@supabase/ssr`;
  `src/proxy.ts` refreshes them.
- In Supabase, under Authentication > URL Configuration:
  - Set Site URL to `http://localhost:3000` (your production URL later).
  - Add `http://localhost:3000/**` (and `https://your-domain/**`) to Redirect URLs. The wildcard is needed
    because reset and Google links carry a `?next=` path.
- Flows: sign up (with "Resend email"), log in, forgot password (`/forgot-password`), reset password
  (`/reset-password`), sign out. `/auth/callback` accepts both `?code=` links and `?token_hash=&type=` links.
- `src/proxy.ts` sends signed-out visitors from `/dashboard` to `/login?next=…`, and signed-in users from
  `/login`, `/signup` and `/forgot-password` to `/dashboard`.
- To enable "Continue with Google", turn on the Google provider under Authentication > Providers.
- Optionally set `SITE_URL` (e.g. `https://waymark.app`) so email links use the right domain.
- The goal typed in the landing-page hero is passed to `/signup` and stored in the user's metadata as `first_goal`.

## PWA

- `src/app/manifest.ts` (served at `/manifest.webmanifest`), icons in `public/icons/`, service worker
  `public/sw.js`, offline page `public/offline.html`.
- The service worker caches build files and images, never pages, so signed-in data isn't stored on the device.
  It also handles push notifications, ready for check-in reminders.
- It only registers in production. Test with `npm run build && npm start` (stop `npm run dev` first).
  Installing needs HTTPS, except on `localhost`.

## Check-ins, AI and reminders

- Run `supabase/migrations/20251228000000_checkins_chat_push.sql` after the first two migrations.
- Env vars (see `.env.example`): `GEMINI_API_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`,
  `CRON_SECRET`, `SUPABASE_SECRET_KEY`. Generate VAPID keys with `npx web-push generate-vapid-keys`.
- `/dashboard/check-ins`: one chat per goal, in Soft, Normal or Strict father mode (`src/lib/ai.ts`). When the user
  reports progress or says they've finished, the goal is updated and a history entry is added.
- The camera button on Home reads goals from a photo with Gemini, adds them, then asks for frequency and mode.
- `vercel.json` runs `/api/cron/checkins` daily at 17:00 UTC (Vercel Hobby allows once a day). It writes the opening
  message for every check-in due in the next 12 hours, sends the push, and moves repeating check-ins on.
