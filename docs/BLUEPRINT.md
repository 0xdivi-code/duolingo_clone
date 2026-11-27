# Duolingo Clone — Implementation Blueprint

Built from the evidence in [CAPABILITY-REPORT.md](CAPABILITY-REPORT.md).
Every claim is tagged:

- **OBSERVED** — seen in a real Duolingo screenshot or fetched official page
- **REPORTED** — described by third-party sources (UX write-ups, product reviews)
- **INFERRED** — design decision for this build, not a claim about Duolingo

---

## 1. What the real product does

### 1.1 Home screen: the path

**OBSERVED** (official Duolingo blog + app screenshots):

```
┌─────────────────────────────────┐
│ 🇪🇸  🔥 12    💎 500    ❤️ 5     │  ← top bar: course flag, streak, gems, hearts
├─────────────────────────────────┤
│ Unit 1                          │  ← unit header, coloured, full-bleed
│ Use basic phrases, greet people │
│                          [📖]   │  ← guidebook button
├─────────────────────────────────┤
│            ✓ (completed, gold)  │
│            ✓                    │
│          ┌──────┐               │
│          │START │               │  ← current node, pulsing ring + "START"
│          └──────┘               │
│            🦉 (Duo character)   │
│        📖 (story)               │
│        🔒 (locked)              │
│                                 │
├─────────────────────────────────┤
│  🏠   🎧   👥   🛡️   🏆   ⋯     │  ← bottom nav: home, practice, leagues, quests, shop, more
└─────────────────────────────────┘
```

Key **OBSERVED** details:
- Nodes are spaced in a **vertically scrolling, slightly zig-zagging path**, not a grid.
- The active node is **larger**, has a **pulsing ring** and a floating `START` label.
- Completed nodes show a **checkmark** and are **gold/amber**.
- Locked nodes are **grey with a padlock**.
- Story nodes carry a **book icon**; they sit inline in the path.
- A coloured **unit header band** with the unit number and a one-line goal sits above each unit's nodes.
- **Bottom nav** uses icons only; the home icon is highlighted when active.
- Top bar counters are **icon + number**, monochrome icons, coloured numerals.

**REPORTED**: units are grouped into **sections** (checkpoints); a unit contains
roughly 5–8 levels; a level is one lesson of ~10–20 exercises; a lesson takes
3–4 minutes.

### 1.2 Lesson player

**OBSERVED** (lesson screenshot, Japanese course):
- Top: a **segmented progress bar** (one segment per exercise, filled left→right).
- A **heart counter** and a settings gear sit in the top-right.
- Prompt headline is large and centred: "Translate this sentence".
- Below it, a **speaker button** (blue, rounded) and the source sentence in large type; **target words are underlined** (tappable hints).
- Bottom: a **word-bank tray** — rounded pill tiles of English words.
- The primary action button sits full-width under the tray and is **disabled/greyed until input is valid**.

**REPORTED**: on a correct answer the button turns green and slides up a
**feedback bar** with the solution and a `CONTINUE` button; on a wrong answer the
bar is **red**, shows the correct answer, and costs one heart.

### 1.3 Exercise types

**REPORTED** across several independent sources, with consistent mechanics:

| Type | Prompt | Interaction | Auto-check? |
|---|---|---|---|
| `translate_tiles` | Translate this sentence | Tap word tiles into an answer strip; tiles can be tapped back | No — needs Check |
| `translate_type` | Translate this sentence | Free-text typing, accent-tolerant comparison | No — needs Check |
| `multiple_choice` | Which one of these is "…"? | Tap one of 3–4 cards | Yes, on tap |
| `select_image` | Which one of these is "…"? | Tap one of 2–4 picture cards | Yes, on tap |
| `fill_blank` | Fill in the blank | Choose 1 of 3 options to complete a sentence | Yes, on tap |
| `match_pairs` | Tap the matching pairs | Two columns; tap one from each to pair them | Yes, per pair |
| `listen_type` | Type what you hear | Speaker button + free text | No — needs Check |
| `listen_select` | Tap what you hear | Speaker + word tiles | No — needs Check |

**INFERRED**: supporting systems needed to make these feel real —
queued mistakes re-surfaced at the end of the lesson, combo counter,
per-exercise "hint" popovers, and a "report a problem" affordance.

### 1.4 Progression & economy

**OBSERVED**: hearts, gems, streak, unit/level structure.
**REPORTED**:
- 5 hearts max; wrong answer costs 1; practice or gems refill.
- XP per lesson, daily goal, streak increments once per calendar day.
- Crown/level completion marks a node gold.
- Leagues and quests exist but are out of scope for v1 (**INFERRED**).

---

## 2. Scope for v1

**In scope** — enough to be genuinely usable, not a toy:

1. Course/unit/level path with lock → available → completed states.
2. Full lesson player with **5 exercise types** (`translate_tiles`,
   `multiple_choice`, `select_image`, `fill_blank`, `match_pairs`)
   plus `listen_type` if TTS audio is available.
3. Hearts, XP, streak, gems with server-authoritative rules.
4. Per-user progress persisted in Postgres via Supabase.
5. Feedback bar, progress segments, end-of-lesson summary.

**Out of scope (v1)**: leagues, friends, quests, shop, speaking exercises,
notifications, subscriptions.

---

## 3. Architecture

```
┌──────────────────────────────┐
│  React + TypeScript (Vite)   │  SPA, mobile-first, 430 px design column
│  Tailwind CSS                │  design tokens → Duolingo-like palette
│  Framer Motion (optional)    │  node pulse, feedback slide-up, tile add/remove
└──────────────┬───────────────┘
               │ supabase-js (anon key, RLS enforced)
┌──────────────▼───────────────┐
│  Supabase (NEW project only) │
│  Postgres + RLS + Auth       │
│  ~10 tables (see §5)         │
└──────────────────────────────┘
```

Why a client-first SPA with RLS: the interactive surface is the product, and
Supabase RLS lets the client talk to Postgres directly without a bespoke API
layer, while keeping hearts/XP authoritative in `SECURITY DEFINER` RPCs so a
user can't grant themselves 10,000 XP from the console.

> ⚠️ **Hard constraint:** this app gets its **own** Supabase project. The
> existing `Vercel` project is a crypto custody platform and must not host
> language-learning tables or ship its anon key to a new frontend.

---

## 4. Data model

```sql
-- Content (authored, read-only to clients)
courses     (id, code, name, native_name, flag_emoji, from_language, to_language)
units       (id, course_id, position, title, goal, color)
levels      (id, unit_id, position, title, kind)          -- kind: lesson|story|checkpoint
exercises   (id, level_id, position, type, prompt, payload jsonb)
   -- payload is type-specific and validated by the app, e.g.
   --   translate_tiles: {source, tokens:[{id,text,isDistractor}], answer:[text], direction}
   --   multiple_choice: {word, options:[{id,text,imageUrl}], correctId}
   --   match_pairs:     {pairs:[{id,left,right}]}

-- User state (owner-scoped, RLS on auth.uid())
profiles        (id → auth.users, username, avatar_seed, created_at)
user_stats      (user_id, total_xp, gems, hearts, hearts_updated_at,
                 current_streak, longest_streak, last_active_on, daily_goal_xp)
user_progress   (user_id, level_id, crowns, completed_at, best_score)   -- PK(user_id, level_id)
lesson_sessions (id, user_id, level_id, started_at, finished_at,
                 xp_earned, hearts_lost, mistakes int, status)
daily_activity  (user_id, activity_date, xp)                            -- PK(user_id, activity_date)
```

Indexes: `units(course_id, position)`, `levels(unit_id, position)`,
`exercises(level_id, position)`, `user_progress(user_id)`,
`daily_activity(user_id, activity_date)`.

### Authoritative mutations (RPC, not table writes)

Client may **not** write `user_stats` directly. Instead:

| RPC | Purpose | Server-side rules |
|---|---|---|
| `start_lesson(level_id)` | open a session | rejects locked levels; refuses if hearts = 0 |
| `submit_answer(session_id, exercise_id, answer jsonb)` | grade one answer | compares server-side; decrements a heart on wrong; records the attempt |
| `finish_lesson(session_id)` | close + award | XP = base + accuracy bonus; hearts_regen; streak update; `user_progress` upsert |
| `refill_hearts()` | spend gems | 5 hearts for 350 gems, only when hearts < 5 |
| `practice_again(level_id)` | replay | allows completed levels, XP at 50% |

Hearts regenerate **1 per 4 hours** (capped at 5) — computed as
`min(5, hearts + floor((now - hearts_updated_at)/4h))` inside a
`SECURITY DEFINER` helper, so it can't be spoofed by the client clock.

Row-level security: `user_stats`, `user_progress`, `lesson_sessions`,
`daily_activity` all `using (auth.uid() = user_id)`. Content tables
`select`-only to `anon`. Grading logic never ships correct answers to the client
in a way that matters — `payload->'answer'` is returned only in the
`submit_answer` response (the client needs to render the correction).

---

## 5. Design system (from OBSERVED screenshots)

```
Feather green   #58CC02  (primary action, correct, active node)
Green shadow    #58A700  (button 3-D base)
Macaw blue      #1CB0F6  (links, speaker button, listen accents)
Cardinal red    #FF4B4B  (hearts, errors)
Fox orange      #FF9600  (streak flame, XP)
Bee yellow      #FFC800  (gold/completed nodes)
Beetle purple   #CE82FF  (bonus, legendary)
Eel text        #4B4B4B
Wolf secondary  #777777
Hare border     #E5E5E5
Snow bg         #FFFFFF / Polar #F7F7F7
```

Signature treatments to reproduce (**OBSERVED**):
- **3-D buttons**: solid fill, 4 px darker bottom edge, press translates down 4 px.
- **Rounded pills**: 16 px radius on tiles/buttons, 50% on nodes.
- **Node states**: completed = yellow + check; active = green + outer pulsing ring + `START` tab; locked = `#E5E5E5` + lock glyph.
- **Segmented lesson progress**: one rounded segment per exercise, green fill.
- **Feedback bar**: full-width, slides up from the bottom, green (`#D7FFB8`) for correct, red (`#FFDFE0`) for wrong, with the expected answer and a large continue button.
- Type: a rounded geometric sans (Nunito is the closest freely available match) at heavy weights for headings.

---

## 6. Build order

| Step | Deliverable | Done when |
|---|---|---|
| 1 | Vite + React + TS + Tailwind scaffold, design tokens, app shell | dev server renders a mobile-width shell |
| 2 | Content model + seed curriculum (Spanish, 3 units / 9 levels) | path renders from seeded rows |
| 3 | Path screen (unit headers, node states, bottom nav) | nodes lock/unlock from real progress |
| 4 | Lesson player shell (segments, hearts, feedback bar, grading loop) | can finish a lesson end-to-end |
| 5 | Exercise components ×5 | each type grades correctly, including distractors |
| 6 | Supabase schema + RLS + RPCs | a second account cannot read the first's data |
| 7 | Stats: XP, streak, gems, hearts regen | rules verified by direct DB inspection |
| 8 | Polish: animations, wrong-answer queue, summary screen | feels responsive, no layout shift |

Seeding is deterministic (authored vocab + sentence templates), so the app has
real content without reproducing copyrighted Duolingo course text.

---

## 7. Fidelity vs. original

**Reproduce**: path layout, node states, colour language, 3-D buttons, segment
progress, feedback bar behaviour, exercise mechanics, hearts/XP/streak.
**Do not reproduce**: Duolingo name/logo, Duo the owl, character art, audio,
actual course content, exact copy strings. This is a study clone, not a
redistribution.
