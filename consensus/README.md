# The Consensus

**The definitive, data-driven scoreboard for cultural debates.**

Vote on battle rap, sports, music, film — any "A vs B" argument worth having.
Built as a single Next.js 14 codebase that ships the mobile-optimized web app **and** the Creator Suite with transparent OBS-ready overlays.

- 🗳️ **Universal voting engine** — permanent polls, round-by-round support, milestone badges
- 💬 **Real-time threaded comments** — upvotes, replies, live sync
- 📺 **Creator Suite** — verified streamers generate secure 1080p overlay links
- 🔌 **Chat integrations** — Twitch/YouTube `!vote A` / `!vote B` / `!vote tie` parsing
- 🧪 **Demo mode** — runs with zero config so you can explore the UI immediately

---

## Quick start

```bash
cd consensus
npm install
cp .env.example .env.local   # optional — app runs in demo mode without it
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Runs in two modes

| Mode | Trigger | Behavior |
|---|---|---|
| **Demo** | No Supabase env vars | Seeded sample polls, votes/comments stay client-side, no auth. |
| **Live** | `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` set | Real auth, realtime votes, persistent comments, overlay tokens. |

---

## Connecting Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. In the SQL editor, run the schema and seed:
   ```bash
   # Or copy/paste these files into the Supabase SQL Editor
   consensus/supabase/schema.sql
   consensus/supabase/seed.sql
   ```
3. Enable **Authentication → Providers**: Email (magic link), Google, Apple, Twitch (for streamers).
4. Set the **Site URL** to `http://localhost:3000` (and your production URL).
5. Copy `.env.example` to `.env.local` and fill in:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...          # server-only, required for /api/overlay/tally
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

Realtime is enabled in the schema (`alter publication supabase_realtime add table …`), so vote counts and comments stream live to every open tab.

---

## Project structure

```
consensus/
├── src/
│   ├── app/
│   │   ├── (app)/                  # Main app shell (tabs, auth, voting)
│   │   │   ├── page.tsx            # Feed
│   │   │   ├── poll/[id]/          # Poll detail (vote + comments)
│   │   │   ├── search/             # Search
│   │   │   ├── leaderboard/        # Top polls by volume
│   │   │   ├── creator/            # Creator Suite dashboard
│   │   │   ├── profile/            # User profile
│   │   │   └── auth/               # Magic link + OAuth
│   │   ├── overlay/[token]/        # Transparent OBS browser-source overlay
│   │   ├── auth/callback/          # OAuth / magic-link session exchange
│   │   └── api/overlay/tally/      # Chat-bot webhook (Twitch/YouTube)
│   ├── components/                 # UI primitives + feature components
│   ├── lib/
│   │   ├── supabase/               # Browser / server / middleware clients
│   │   ├── queries.ts              # Server-side data access (+ demo fallback)
│   │   ├── moderation.ts           # Profanity filter
│   │   ├── chat-parser.ts          # !vote command parser
│   │   └── types.ts                # Shared domain types
│   └── middleware.ts               # Refreshes Supabase session cookie
└── supabase/
    ├── schema.sql                  # Tables, RLS, triggers, realtime
    └── seed.sql                    # Sample polls
```

---

## Data model

| Table | Purpose |
|---|---|
| `users` | Public profile mirror of `auth.users` (username, reputation, streamer flag) |
| `polls` | Entity A vs Entity B, category-agnostic, permanent |
| `votes` | One vote per `(user_id, poll_id)` — enforces single vote, supports round JSON |
| `comments` | Nested threading via `parent_comment_id` |
| `comment_reactions` | Upvote / downvote per user (auto-syncs aggregates via trigger) |
| `streamer_overlays` | OBS overlay config + audience split JSON, unique secret `overlay_token` |
| `reports` | Moderation queue |

View `poll_tallies` gives the vote breakdown per poll for ultra-fast UI reads.

Row-Level Security is on for every table — see [`supabase/schema.sql`](supabase/schema.sql).

---

## The Creator Suite

1. Sign in → visit `/creator`.
2. Pick a poll + (optionally) your Twitch channel → **Generate overlay link**.
3. In OBS / StreamYard: **Add → Browser Source**
   - URL: `https://<your-domain>/overlay/<token>`
   - Width `1920`, Height `1080`, **transparent background** is applied automatically.
4. Connect a chat bot (e.g. [tmi.js](https://tmijs.com/) for Twitch) and have it POST to the tally API whenever a viewer says `!vote A`:

   ```js
   await fetch("https://your-domain/api/overlay/tally", {
     method: "POST",
     headers: { "Content-Type": "application/json" },
     body: JSON.stringify({
       overlay_token: "<the secret token>",
       message: { username: tags["display-name"], text: message }
     })
   });
   ```

   Or push pre-aggregated splits from your own counter:

   ```js
   body: JSON.stringify({
     overlay_token: "...",
     split: { A: 312, B: 188, TIE: 14 }
   })
   ```

The overlay live-subscribes to Supabase Realtime, so the bars animate in under a second of the DB update.

---

## Phase 1 checklist (from the PRD)

- [x] **Auth & Navigation** — Supabase magic link + Google/Apple/Twitch OAuth, 5-tab shell (Feed, Search, Leaderboard, Creator, Profile) with responsive bottom nav.
- [x] **Database Connectivity** — Polls feed loads dynamically from `public.polls` + `poll_tallies`; realtime channels attached for votes & comments.
- [x] **Voting Logic** — Single-transaction upsert with `UNIQUE(user_id, poll_id)`, optimistic UI, round-by-round auto-derives overall winner.
- [x] **Comment Engine** — Nested threading, upvote/downvote with trigger-synced aggregates, real-time refresh, moderation filter.
- [x] **Creator Overlay** — `/overlay/[token]` with forced transparent background, sized for 1080p OBS browser sources.

---

## Going cross-platform

This repo is a Next.js PWA — it already covers iOS/Android/Web via the mobile web.

For native iOS/Android with the same backend:
- Stand up an **Expo (React Native)** project in `apps/mobile/`.
- Reuse `@supabase/supabase-js` directly; copy `src/lib/types.ts` + `queries.ts`.
- Replace the `*.tsx` pages with equivalent RN screens — the Supabase data layer is framework-agnostic.

---

## License

MIT
