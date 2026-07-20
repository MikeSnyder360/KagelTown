// Single source of truth for the pelvic floor program.
//
// Two source tables drive everything:
//   1. the levels (how often you train, how long you rest between blocks)
//   2. the exercise table (each block, and its shape at each level)
//
// Progressing is a data change here, never a code change. A level that omits an
// exercise sets it to `null` — that's how Foundation ends up with three blocks
// and Strong with five, without any per-level branching in the runner.

export const LEVELS = {
  foundation: {
    key: 'foundation',
    label: 'Foundation',
    sub: 'Beginner',
    // Generous relax phases: at this level the muscle fatigues long before you
    // think it has, and a rushed release is what turns a set into a strain.
    blockRestSec: 30,
    dailyTarget: 1,
    blurb: 'Learn the movement. Long releases, short holds, nothing near failure.',
  },
  building: {
    key: 'building',
    label: 'Building',
    sub: 'Intermediate',
    blockRestSec: 25,
    dailyTarget: 2,
    blurb: 'Holds get longer and the release shortens. Adds the elevator ramp.',
  },
  strong: {
    key: 'strong',
    label: 'Strong',
    sub: 'Advanced',
    blockRestSec: 20,
    dailyTarget: 3,
    blurb: 'Full five blocks, ten-second holds, and an endurance finisher.',
  },
};

export const LEVEL_ORDER = ['foundation', 'building', 'strong'];

/**
 * Each block is `reps` × (squeeze holdSec → release relaxSec).
 * A `null` at a level means that block isn't in that level's routine.
 */
export const EXERCISES = [
  {
    order: 1,
    name: 'Quick Flicks',
    detail: 'Fast on, fast off',
    cue: 'Snap the squeeze on, then let go completely. Speed, not strength.',
    levels: {
      foundation: { reps: 10, holdSec: 1, relaxSec: 2 },
      building: { reps: 15, holdSec: 1, relaxSec: 1 },
      strong: { reps: 20, holdSec: 1, relaxSec: 1 },
    },
  },
  {
    order: 2,
    name: 'Short Holds',
    detail: 'Squeeze and keep it',
    cue: 'Lift and hold steady. Keep breathing — do not brace your stomach.',
    levels: {
      foundation: { reps: 8, holdSec: 3, relaxSec: 6 },
      building: { reps: 10, holdSec: 5, relaxSec: 5 },
      strong: { reps: 12, holdSec: 6, relaxSec: 4 },
    },
  },
  {
    order: 3,
    name: 'Long Holds',
    detail: 'Build the endurance',
    cue: 'Hold at about 80%, not maximum. A shaky hold is too hard.',
    levels: {
      foundation: { reps: 5, holdSec: 5, relaxSec: 10 },
      building: { reps: 6, holdSec: 8, relaxSec: 10 },
      strong: { reps: 8, holdSec: 10, relaxSec: 10 },
    },
  },
  {
    order: 4,
    name: 'The Elevator',
    detail: 'Ramp up, ramp down',
    cue: 'Climb in three steps, hold at the top, then lower in three steps.',
    levels: {
      foundation: null, // control comes after strength — this arrives at Building
      building: { reps: 4, holdSec: 9, relaxSec: 12 },
      strong: { reps: 5, holdSec: 12, relaxSec: 12 },
    },
  },
  {
    order: 5,
    name: 'Endurance Hold',
    detail: 'One long finisher',
    cue: 'Hold as steady as you can. Losing it early is information, not failure.',
    levels: {
      foundation: null,
      building: null,
      strong: { reps: 2, holdSec: 30, relaxSec: 20 },
    },
  },
];

/**
 * The 90-second version — for a queue, a desk, a red light. Referenced by
 * exercise `order`; hold and relax still come from the level, only the rep
 * count is trimmed.
 */
export const QUICK_SET = {
  foundation: [
    { order: 1, reps: 8 },
    { order: 2, reps: 5 },
  ],
  building: [
    { order: 1, reps: 12 },
    { order: 2, reps: 6 },
  ],
  strong: [
    { order: 1, reps: 15 },
    { order: 3, reps: 5 },
  ],
};

/** Seconds of "get settled" before the first squeeze. */
export const PREP_SEC = 5;

export function exerciseByOrder(order) {
  return EXERCISES.find((e) => e.order === order);
}

/**
 * The ordered blocks for a level and mode, each already resolved to a concrete
 * { exercise, reps, holdSec, relaxSec }. Everything downstream — the runner, the
 * home screen preview, the time estimate — reads this and nothing else.
 */
export function blocksFor(levelKey, mode = 'routine') {
  if (mode === 'quick') {
    return QUICK_SET[levelKey]
      .map(({ order, reps }) => {
        const exercise = exerciseByOrder(order);
        const spec = exercise.levels[levelKey] ?? exercise.levels.strong;
        return { exercise, reps, holdSec: spec.holdSec, relaxSec: spec.relaxSec };
      })
      .filter(Boolean);
  }

  return EXERCISES.filter((e) => e.levels[levelKey]).map((exercise) => ({
    exercise,
    ...exercise.levels[levelKey],
  }));
}

export function plannedReps(levelKey, mode = 'routine') {
  return blocksFor(levelKey, mode).reduce((sum, b) => sum + b.reps, 0);
}

/** Total seconds of contraction if you complete every rep — the headline metric. */
export function plannedTensionSec(levelKey, mode = 'routine') {
  return blocksFor(levelKey, mode).reduce((sum, b) => sum + b.reps * b.holdSec, 0);
}

/** Rough session length in minutes, for the "about X min" hint on the home screen. */
export function estimateMinutes(levelKey, mode = 'routine') {
  const blocks = blocksFor(levelKey, mode);
  const work = blocks.reduce((sum, b) => sum + b.reps * (b.holdSec + b.relaxSec), 0);
  const rests = LEVELS[levelKey].blockRestSec * Math.max(0, blocks.length - 1);
  return Math.max(1, Math.round((PREP_SEC + work + rests) / 60));
}

export const MODES = {
  routine: { key: 'routine', label: 'Daily routine' },
  quick: { key: 'quick', label: 'Quick set' },
};
