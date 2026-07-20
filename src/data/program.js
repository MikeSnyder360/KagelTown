// Single source of truth for the program.
//
// Two tracks, deliberately separate:
//   STRENGTH (moves 1–3) — up-training. Squeeze/release reps. Stop if it hurts.
//   RELEASE  (moves 4–7) — down-training. Belly breathing, 4s in / 4s out.
//
// The release track is never gated behind a level. Someone in pain needs moves
// 4–7 *now*, and making them earn access to pain relief by grinding through
// contraction work would be exactly backwards.
//
// Levels scale dose, not access. Progressing is a data change here, never a
// code change.

export const LEVELS = {
  foundation: {
    key: 'foundation',
    label: 'Foundation',
    sub: 'Ramping up',
    blockRestSec: 30,
    dailyTarget: 2,
    blurb: 'Working up to the prescribed dose. Shorter holds, longer releases.',
  },
  building: {
    key: 'building',
    label: 'Building',
    sub: 'Prescribed dose',
    blockRestSec: 25,
    dailyTarget: 2,
    // The sheet's doses exactly: 10 / 10 / 5, twice daily. The glute bridge on
    // the end is an addition, so "prescribed" describes the first three blocks
    // and the blurb has to say so rather than let the label cover all four.
    blurb:
      'The sheet as prescribed — 10 braces, 10 anchors, 5 zippers, twice daily — plus the added bridge.',
  },
  strong: {
    key: 'strong',
    label: 'Strong',
    sub: 'Beyond target',
    blockRestSec: 20,
    blurb: 'Past the prescribed dose. Only worth it once Building rates easy.',
    dailyTarget: 2,
  },
};

export const LEVEL_ORDER = ['foundation', 'building', 'strong'];

/** The prescribed level — the one that matches the program sheet as written. */
export const PRESCRIBED_LEVEL = 'building';

/**
 * Up-training. Each block is `reps` × (squeeze holdSec → release relaxSec).
 * Building holds the doses exactly as prescribed; Foundation ramps up to them
 * and Strong goes past them.
 */
export const STRENGTH = [
  {
    order: 1,
    name: 'The Quick Brace',
    detail: 'Fast on, fast off',
    purpose: 'Stops sudden leaks from coughing or sneezing.',
    cue: 'Squeeze front and back hard and fast — then let go completely.',
    levels: {
      foundation: { reps: 6, holdSec: 1, relaxSec: 2 },
      building: { reps: 10, holdSec: 1, relaxSec: 1 },
      strong: { reps: 15, holdSec: 1, relaxSec: 1 },
    },
  },
  {
    order: 2,
    name: 'The Long Anchor',
    detail: 'Squeeze, wrap, lift',
    purpose: 'Builds stamina for walking and managing urges.',
    cue: 'Squeeze the back passage, wrap forward to the front, lift inward. Keep breathing.',
    levels: {
      foundation: { reps: 6, holdSec: 3, relaxSec: 6 },
      building: { reps: 10, holdSec: 5, relaxSec: 5 },
      strong: { reps: 12, holdSec: 7, relaxSec: 5 },
    },
  },
  {
    order: 3,
    name: 'The Zipper Close',
    detail: 'Back to front, then unzip',
    purpose: 'Improves front and back muscle coordination.',
    cue: 'Anus first, roll the squeeze forward to the front, lift — then release front to back.',
    levels: {
      foundation: { reps: 3, holdSec: 4, relaxSec: 8 },
      building: { reps: 5, holdSec: 5, relaxSec: 6 },
      strong: { reps: 8, holdSec: 6, relaxSec: 6 },
    },
  },
  // Last, so moves 1–3 keep the order the program sheet gives them.
  {
    order: 8,
    name: 'Glute Bridge',
    detail: 'Hip lift and hold',
    purpose: 'Strengthens the glutes and hips that support the pelvic floor.',
    cue: 'Knees bent, feet flat and hip-width. Press through your heels to lift your hips, then lower under control.',
    // NOT from the program sheet — added on request, and dosed to mirror The
    // Long Anchor because that's the closest move there. These numbers are a
    // choice, not a prescription; re-check them against a source.
    fromSheet: false,
    // A glute bridge is a *hip* movement, not a sphincter contraction. It gets
    // its own phase kinds so "squeeze" keeps meaning exactly one thing, and so
    // its hold time never lands in the pelvic-floor tension total.
    motion: 'bridge',
    levels: {
      foundation: { reps: 6, holdSec: 3, relaxSec: 6 },
      building: { reps: 10, holdSec: 5, relaxSec: 5 },
      strong: { reps: 12, holdSec: 7, relaxSec: 5 },
    },
  },
];

/** True for the pelvic floor contraction moves — everything except the bridge. */
export function isFloorWork(exercise) {
  return exercise.motion !== 'bridge';
}

// The Golden Rule, in numbers. Every release phase is one of these two.
export const BREATH = { inhaleSec: 4, exhaleSec: 4 };
export const BREATH_CYCLE_SEC = BREATH.inhaleSec + BREATH.exhaleSec;

export const GOLDEN_RULE =
  'Never hold your breath or squeeze while stretching. Inhale to push the pelvic floor open, exhale to let it soften.';

/**
 * Down-training. All four are the same mechanism — a 4s/4s belly breath — and
 * differ only in what your body is doing while you breathe. Move 4 is the
 * breath on its own; 5–7 are the breath inside a stretch.
 *
 * `setupSec` is time to get into position before the breathing starts, which is
 * also what separates one block from the next (no rest phase needed).
 * Durations use the ranges from the program sheet: short end at Foundation,
 * long end at Strong.
 */
export const RELEASE = [
  {
    order: 4,
    name: 'Reverse Kegel',
    detail: 'Belly breathing',
    purpose: 'Relieves muscle spasms and pain-induced leaking.',
    cue: 'Breathe into your belly and let it expand. Let the front and back drop and open.',
    // Worth its own line — pushing is how people injure themselves here.
    warning: 'Let it open. Do not push.',
    setupSec: 10,
    seconds: { foundation: 300, building: 420, strong: 600 }, // 5 / 7 / 10 min
  },
  {
    order: 5,
    name: 'Happy Baby Pose',
    detail: 'Opens the inner groin',
    purpose: 'Widens the pelvic floor and opens the inner groin.',
    cue: 'On your back, hold the outside edges of your feet. Pull your knees down outside your armpits, and flatten your lower back.',
    setupSec: 20,
    seconds: { foundation: 30, building: 45, strong: 60 },
  },
  {
    order: 6,
    name: "Wide Child's Pose",
    detail: 'Let gravity do it',
    purpose: 'Relaxes the glutes and lets gravity open the sphincters.',
    cue: 'Kneel with your toes touching and knees wide. Sit back on your heels, arms forward, and let your belly sink.',
    setupSec: 20,
    seconds: { foundation: 60, building: 90, strong: 120 },
  },
  {
    order: 7,
    name: 'Supported Deep Squat',
    detail: 'Gravity-assisted',
    purpose: 'The deepest gravity-assisted pelvic floor stretch.',
    cue: 'Feet wide, toes out, sitting on a block or stool. Press your elbows into your inner knees.',
    setupSec: 20,
    seconds: { foundation: 30, building: 38, strong: 45 },
  },
];

/**
 * The 90-second version of the strength work — for a queue, a desk, a red
 * light. Hold and relax still come from the level; only the rep count is
 * trimmed.
 */
export const QUICK_SET = {
  foundation: [
    { order: 1, reps: 6 },
    { order: 2, reps: 4 },
  ],
  building: [
    { order: 1, reps: 10 },
    { order: 2, reps: 5 },
  ],
  strong: [
    { order: 1, reps: 15 },
    { order: 2, reps: 6 },
  ],
};

/** Seconds of "get settled" before the first squeeze. */
export const PREP_SEC = 5;

export const MODES = {
  routine: { key: 'routine', label: 'Daily routine', track: 'strength' },
  quick: { key: 'quick', label: 'Quick set', track: 'strength' },
  release: { key: 'release', label: 'Release & stretch', track: 'release' },
};

export function trackFor(mode) {
  return MODES[mode]?.track ?? 'strength';
}

export function strengthByOrder(order) {
  return STRENGTH.find((e) => e.order === order);
}

/**
 * Ordered blocks for a level and mode, resolved to concrete numbers. Everything
 * downstream — the runner, the home screen preview, the estimate — reads this
 * and nothing else.
 */
export function blocksFor(levelKey, mode = 'routine') {
  if (trackFor(mode) === 'release') {
    return RELEASE.map((exercise) => {
      const seconds = exercise.seconds[levelKey];
      return {
        exercise,
        setupSec: exercise.setupSec,
        seconds,
        // A part-cycle would leave you holding a breath at the end, so round.
        cycles: Math.max(1, Math.round(seconds / BREATH_CYCLE_SEC)),
      };
    });
  }

  if (mode === 'quick') {
    return QUICK_SET[levelKey].map(({ order, reps }) => {
      const exercise = strengthByOrder(order);
      const spec = exercise.levels[levelKey];
      return { exercise, reps, holdSec: spec.holdSec, relaxSec: spec.relaxSec };
    });
  }

  return STRENGTH.filter((e) => e.levels[levelKey]).map((exercise) => ({
    exercise,
    ...exercise.levels[levelKey],
  }));
}

/** Reps for the strength track, breath cycles for the release track. */
export function plannedUnits(levelKey, mode = 'routine') {
  return blocksFor(levelKey, mode).reduce((sum, b) => sum + (b.reps ?? b.cycles), 0);
}

/** Rough session length in minutes, for the "about X min" hint on the home screen. */
export function estimateMinutes(levelKey, mode = 'routine') {
  const blocks = blocksFor(levelKey, mode);

  if (trackFor(mode) === 'release') {
    const total = blocks.reduce((sum, b) => sum + b.setupSec + b.cycles * BREATH_CYCLE_SEC, 0);
    return Math.max(1, Math.round(total / 60));
  }

  const work = blocks.reduce((sum, b) => sum + b.reps * (b.holdSec + b.relaxSec), 0);
  const rests = LEVELS[levelKey].blockRestSec * Math.max(0, blocks.length - 1);
  return Math.max(1, Math.round((PREP_SEC + work + rests) / 60));
}
