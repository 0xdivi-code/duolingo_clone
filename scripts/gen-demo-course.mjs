// Generates app/src/lib/demoCourse.ts from the same plan that seeds Supabase.
//
// The offline demo must show exactly the exercises the backend has, otherwise
// demo progress and real progress disagree. Importing the plan keeps one source
// of truth (scripts/gen-seed.mjs) instead of a hand-copied duplicate.
//
//   node scripts/gen-demo-course.mjs

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { plan } from './gen-seed.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'app', 'src', 'lib', 'demoCourse.ts');

const UNITS = [
  { position: 1, title: 'Unit 1', goal: 'Use basic phrases, greet people', color: '#58CC02' },
  { position: 2, title: 'Unit 2', goal: 'Talk about food and drinks', color: '#1CB0F6' },
  { position: 3, title: 'Unit 3', goal: 'Describe people and places', color: '#CE82FF' },
];

const slug = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Levels are ordered by unit then position, matching the seeded `levels`
// table. `xp_reward` mirrors the generator: 10 + position * 2.
const levels = plan.map((lv, index) => ({
  id: `demo-l${index}`,
  unitPosition: lv.u,
  position: lv.p,
  title: lv.title,
  xpReward: 10 + lv.p * 2,
  exercises: lv.ex.map((e, i) => ({
    id: `demo-l${index}-e${i + 1}`,
    position: i + 1,
    type: e.type,
    prompt: e.prompt,
    payload: e.payload,
  })),
}));

const units = UNITS.map((u) => ({
  ...u,
  levels: levels
    .filter((l) => l.unitPosition === u.position)
    .sort((a, b) => a.position - b.position),
}));

const body = `// GENERATED FILE — do not edit by hand.
// Source: scripts/gen-seed.mjs (the same plan that seeds Supabase).
// Regenerate with: node scripts/gen-demo-course.mjs
import type { ExerciseType } from './types'

export interface DemoExercise {
  id: string
  position: number
  type: ExerciseType
  prompt: string
  payload: unknown
}

export interface DemoLevel {
  id: string
  position: number
  title: string
  xpReward: number
  exercises: DemoExercise[]
}

export interface DemoUnit {
  id: string
  position: number
  title: string
  goal: string
  color: string
  levels: DemoLevel[]
}

export const DEMO_COURSE_META = {
  code: 'es-en',
  name: 'Spanish',
  nativeName: 'Español',
  flagEmoji: '\\u{1F1EA}\\u{1F1F8}',
  fromLanguage: 'en',
  toLanguage: 'es',
} as const

export const DEMO_UNITS: DemoUnit[] = ${JSON.stringify(
  units.map((u) => ({
    id: `demo-u${u.position}`,
    position: u.position,
    title: u.title,
    goal: u.goal,
    color: u.color,
    levels: u.levels.map((l) => ({
      id: l.id,
      position: l.position,
      title: l.title,
      xpReward: l.xpReward,
      exercises: l.exercises,
    })),
  })),
  null,
  2,
)}
`;

writeFileSync(out, body, 'utf8');

const n = units.reduce((a, u) => a + u.levels.reduce((b, l) => b + l.exercises.length, 0), 0);
console.log(`wrote ${out}`);
console.log(`${units.length} units, ${levels.length} levels, ${n} exercises`);

// sanity: the generator must not emit duplicate exercise ids
const ids = new Set();
for (const u of units) for (const l of u.levels) for (const e of l.exercises) {
  if (ids.has(e.id)) throw new Error(`duplicate exercise id ${e.id}`);
  ids.add(e.id);
}
