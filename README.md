# Lingo Clone — Duolingo-style language learning app

A working language-learning app modelled on Duolingo's path + lesson experience.
React 19 + TypeScript + Vite + Tailwind v4 on the front end, Supabase (Postgres
+ RLS + Auth) on the back end, with server-authoritative grading.

```
app/     React SPA (learning path, lesson player, auth)
scripts/ seed generator + SQL
docs/    capability report and implementation blueprint
```

## Run it

```bash
cd app
npm install
npm run dev          # http://localhost:5173
```

Requires Node 24 (the repo's toolchain at `~/.local/toolchains/node24` already
satisfies this).

## What's built

**Learning path** — unit header bands, zig-zagging node column, three node
states (locked / active with pulsing ring and `START` tab / completed with a
checkmark), streak-gems-hearts top bar, icon bottom nav.

**Lesson player** — segmented progress bar, heart counter, prompt, and the
signature slide-up feedback bar (green for correct, red showing the correct
solution). Supports five exercise types:

| Type | Interaction |
| --- | --- |
| `translate_tiles` | tap words into an answer strip, tap to remove, optional TTS playback |
| `multiple_choice` | tap one of three cards |
| `select_image` | tap one of three picture cards |
| `fill_blank` | sentence with a dashed blank, choose the word |
| `match_pairs` | two columns, tap a pair; correct pairs lock green |

**Economy** — hearts (5 max, −1 per wrong answer, +1 per 4h regenerated),
XP (base per level + 5 for a clean run), gems, and calendar-day streaks.

## Content

Authored for this project — **not** copied from Duolingo. One Spanish course,
3 units, 9 levels, 74 exercises, generated deterministically by
`scripts/gen-seed.mjs` and stored in Postgres.

```bash
node scripts/gen-seed.mjs all > scripts/seed.sql   # regenerate
```

## Backend

Project `duolingo-clone` (`lyawtqcgaphygcapkjgi`, eu-west-1). Ten tables:
`courses`, `units`, `levels`, `exercises`, `profiles`, `user_stats`,
`user_progress`, `lesson_sessions`, `exercise_attempts`, `daily_activity`.

**Security posture**

- RLS is on for every table. Content tables are read-only to `anon`; every user
  table is scoped to `auth.uid() = user_id`.
- The client can only **read** `user_stats` / `user_progress`. All mutations go
  through `SECURITY DEFINER` RPCs: `start_lesson`, `submit_answer`,
  `finish_lesson`, `refill_hearts`.
- **Correct answers never reach the browser.** `submit_answer` compares the
  answer server-side and returns only `{correct, expected, hearts}`.
- Heart regeneration is computed in SQL from `hearts_updated_at`, so a tampered
  client clock cannot grant hearts.
- Level locking is re-checked server-side; calling `start_lesson` on a locked
  level raises `level_locked` (verified).

Verified by direct SQL: a second user's session sees **0** rows of the first
user's stats and progress, while still seeing all 74 content exercises.

## Two operating modes

The browser talks straight to Supabase, but this sandbox's egress rules block
`*.supabase.co`, so the app cannot reach the backend *from here*. It therefore
probes connectivity at boot:

- **Backend reachable** → real auth (email + password), Postgres-backed
  progress, server-side grading.
- **Backend unreachable** → a clearly-labelled demo mode backed by
  `localStorage`, using the same rules mirrored in `src/lib/demo.ts`. A yellow
  banner says so.

Demo mode is not a security boundary and is never used when the backend
answers.

## Verified

- `tsc --noEmit` clean; `vite build` succeeds (465 kB JS / 134 kB gzipped).
- All five exercise payload shapes validated (no duplicate options, correct
  answers present in token banks).
- SQL flow, executed as a real authenticated session: `start_lesson` →
  correct answer (`true`) → wrong answer (`false`, heart −1) →
  `finish_lesson` (10 XP, 2 gems, streak 1) → level 2 unlocked.
- 18 assertions on the local game rules (hearts, XP, gems, streaks, regen).

## Roadmap

Out of scope for v1: leagues, friends, quests, shop, speaking exercises, more
courses, guidebook content.

## Notice

A study clone. No affiliation with Duolingo. Duolingo's name, mascot, artwork
and course text are not reproduced here; all lesson content is authored for
this project.
