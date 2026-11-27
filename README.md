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
checkmark), streak-and-XP top bar, and a profile entry point.

**Lesson player** — segmented progress bar, prompt, and the
signature slide-up feedback bar (green for correct, red showing the correct
solution). Supports five exercise types:

| Type | Interaction |
| --- | --- |
| `translate_tiles` | tap words into an answer strip, tap to remove, optional TTS playback |
| `multiple_choice` | tap one of three cards |
| `select_image` | tap one of three picture cards |
| `fill_blank` | sentence with a dashed blank, choose the word |
| `match_pairs` | two columns, tap a pair; correct pairs lock green |

**Progress** — XP (base per level + 5 for a flawless run, 5 for a replay),
calendar-day streaks, per-lesson best score, and course completion. There are
**no hearts, lives, energy, timers or currencies**, and no shop. A wrong answer
costs nothing: it shows the solution and offers "Try again" as many times as
you like.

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

- RLS is on for every table, and the default Supabase grants were revoked:
  `anon` may read content only, `authenticated` may also read its own rows.
  No table is writable by a client.
- All mutations go through `SECURITY DEFINER` RPCs: `start_lesson`,
  `submit_answer`, `finish_lesson`.
- **Correct answers never reach the browser.** `submit_answer` compares the
  answer server-side and returns only `{correct, expected}`. The `exercises.payload`
  column holding answer keys is not granted to clients at all; clients read a
  generated `payload_public` projection instead.
- Level locking is re-checked server-side; calling `start_lesson` on a locked
  level raises `level_locked` (verified).
- `finish_lesson` is idempotent (`session_already_finished`) and refuses a
  session where not every exercise was attempted (`lesson_incomplete`), so XP
  cannot be claimed for an unplayed lesson.

Verified by direct SQL: a second user's session sees **0** rows of the first
user's stats and progress, while still seeing all 74 content exercises.

## Two operating modes

The browser talks straight to Supabase, but this sandbox's egress rules block
`*.supabase.co`, so the app cannot reach the backend *from here*. It therefore
probes connectivity at boot:

- **Backend reachable** → real auth (email + password), Postgres-backed
  progress, server-side grading.
- **Backend unreachable** → a clearly-labelled offline demo backed by
  `localStorage`, driven by the same course content
  (`src/lib/demoCourse.ts` is generated from `scripts/gen-seed.mjs`) and the
  same rules (`src/lib/demo.ts` mirrors the SQL). A yellow banner states that
  you are not signed in and nothing syncs; a **Try connecting again** button
  re-probes instead of pinning the session to demo mode.

Demo mode is not a security boundary and is never used when the backend
answers.

## Verified

Run `npm test` (Vitest + jsdom) — 30 assertions covering the full learning loop,
the grading/unlock rules, both startup modes, and responsive constraints.

- `tsc --noEmit` clean; `vite build` succeeds (490 kB JS / 137 kB gzipped).
- **Full lesson click-through in a real DOM**: open lesson → answer wrong →
  "Correct solution" appears with no penalty → retry three times → answer
  correctly → finish all 8 exercises → summary awards XP → back to path with
  the next lesson unlocked → remount with the same storage and progress is
  still there.
- Backend SQL suite (`scripts/tests/backend-progression.sql`), executed as a
  real authenticated session: unlocked/locked rules, unlimited wrong retries,
  per-exercise mistake counting, double-finish rejection, practice XP on
  replay, and `anon` being unable to read answers or call RPCs.

## Roadmap

Out of scope and therefore **not shown in the navigation**: leagues, friends,
quests, shop, speaking exercises, more courses, guidebook content. The bottom
nav was removed rather than left as dead buttons; the one real destination
(Profile) is reachable from the avatar in the header.

## Notice

A study clone. No affiliation with Duolingo. Duolingo's name, mascot, artwork
and course text are not reproduced here; all lesson content is authored for
this project.
