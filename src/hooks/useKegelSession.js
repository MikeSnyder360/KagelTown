import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { cue } from '../cues';
import { BREATH, LEVELS, PREP_SEC, blocksFor, isFloorWork, trackFor } from '../data/program';

/**
 * The whole session is expanded into a flat list of phases up front. Advancing is
 * then just an index bump, which keeps "what comes next" out of the render path
 * and makes the sequence trivial to reason about (and to test).
 *
 *   strength: prep
 *             block 1: squeeze → release → squeeze → release → … → block rest
 *             block N: … → release → done   (no trailing block rest)
 *
 *   release:  block 1: setup → inhale → exhale → inhale → exhale → …
 *             block N: setup → … → exhale → done
 *
 * Unlike the HIIT circuit this came from, *every* phase is timed — there is no
 * "press when you've hit your reps". A pelvic floor rep is defined by its
 * duration, so the app drives the whole thing and the user never has to look at
 * the screen. That's the point: the session should be runnable face-down.
 */
function buildPhases(levelKey, mode) {
  return trackFor(mode) === 'release'
    ? buildReleasePhases(levelKey, mode)
    : buildStrengthPhases(levelKey, mode);
}

/**
 * Down-training. Every block is the same 4s/4s belly breath — the only thing
 * that changes is what your body is doing while you breathe, so a block is just
 * "get into position, then breathe N times".
 */
function buildReleasePhases(levelKey, mode) {
  const blocks = blocksFor(levelKey, mode);
  const phases = [];

  blocks.forEach((block, blockIndex) => {
    // Setup doubles as the rest between blocks — no separate rest phase.
    phases.push({
      kind: 'setup',
      blockIndex,
      block,
      durationMs: block.setupSec * 1000,
    });

    for (let cycle = 0; cycle < block.cycles; cycle += 1) {
      phases.push({
        kind: 'inhale',
        blockIndex,
        block,
        rep: cycle,
        durationMs: BREATH.inhaleSec * 1000,
      });
      phases.push({
        kind: 'exhale',
        blockIndex,
        block,
        rep: cycle,
        durationMs: BREATH.exhaleSec * 1000,
      });
    }
  });

  return phases;
}

function buildStrengthPhases(levelKey, mode) {
  const level = LEVELS[levelKey];
  const blocks = blocksFor(levelKey, mode);
  const phases = [];

  phases.push({
    kind: 'prep',
    blockIndex: 0,
    block: blocks[0],
    durationMs: PREP_SEC * 1000,
  });

  blocks.forEach((block, blockIndex) => {
    // The bridge is a hip lift, not a pelvic floor contraction, so it gets its
    // own pair of phase kinds rather than borrowing squeeze/release.
    const floor = isFloorWork(block.exercise);
    const workKind = floor ? 'squeeze' : 'lift';
    const restKind = floor ? 'release' : 'lower';

    for (let rep = 0; rep < block.reps; rep += 1) {
      phases.push({
        kind: workKind,
        blockIndex,
        block,
        rep,
        durationMs: block.holdSec * 1000,
      });

      // A zero-length relax would render as a phase that's already over.
      if (block.relaxSec > 0) {
        phases.push({
          kind: restKind,
          blockIndex,
          block,
          rep,
          durationMs: block.relaxSec * 1000,
        });
      }
    }

    if (blockIndex < blocks.length - 1) {
      phases.push({
        kind: 'blockRest',
        blockIndex,
        block,
        nextBlock: blocks[blockIndex + 1],
        durationMs: level.blockRestSec * 1000,
      });
    }
  });

  return phases;
}

// Below this, a 3-2-1 countdown is more noise than help — quick flicks would
// tick continuously.
const TICK_THRESHOLD_MS = 4000;

export function useKegelSession(levelKey, mode, { soundEnabled = false, hapticsEnabled = true } = {}) {
  const phases = useMemo(() => buildPhases(levelKey, mode), [levelKey, mode]);
  const blocks = useMemo(() => blocksFor(levelKey, mode), [levelKey, mode]);

  const [index, setIndex] = useState(0);
  const [bankedMs, setBankedMs] = useState(0); // time in this phase before the current run
  const [runningSince, setRunningSince] = useState(() => Date.now()); // null ⇒ paused
  const [now, setNow] = useState(() => Date.now());
  const [tensionByBlock, setTensionByBlock] = useState(() => blocks.map(() => 0));
  const [releaseMs, setReleaseMs] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [wasBackgrounded, setWasBackgrounded] = useState(false);
  const [startedAtISO] = useState(() => new Date().toISOString());

  const phase = isFinished ? null : phases[index];
  const isPaused = runningSince === null;

  const fire = useCallback(
    (name) => cue(name, { sound: soundEnabled, haptics: hapticsEnabled }),
    [hapticsEnabled, soundEnabled]
  );

  // Elapsed is always derived from wall-clock timestamps rather than counted
  // ticks, so a dropped frame or a slow render can never make the timer drift.
  const elapsedMs = bankedMs + (runningSince === null ? 0 : Math.max(0, now - runningSince));
  const remainingMs = phase?.durationMs == null ? null : Math.max(0, phase.durationMs - elapsedMs);

  useEffect(() => {
    if (isPaused || isFinished) return undefined;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [isPaused, isFinished]);

  const advance = useCallback(() => {
    if (isFinished) return;

    const current = phases[index];
    if (!current) return;

    const spent = bankedMs + (runningSince === null ? 0 : Math.max(0, Date.now() - runningSince));

    if (current.kind === 'squeeze' || current.kind === 'lift') {
      // Per-block working time. Whether it counts toward *pelvic floor* tension
      // is decided below, when the blocks are summed — a bridge hold is working
      // time, but it isn't a contraction.
      setTensionByBlock((prev) => {
        const next = [...prev];
        next[current.blockIndex] += spent;
        return next;
      });
    } else if (current.kind !== 'prep') {
      setReleaseMs((prev) => prev + spent);
    }

    const nextIndex = index + 1;
    if (nextIndex >= phases.length) {
      setIsFinished(true);
      setRunningSince(null);
      fire('done');
      return;
    }

    const next = phases[nextIndex];
    if (next.kind === 'squeeze' || next.kind === 'lift') fire('squeeze');
    else if (next.kind === 'release' || next.kind === 'lower') fire('release');
    else if (next.kind === 'inhale') fire('inhale');
    else if (next.kind === 'exhale') fire('exhale');
    else if (next.kind === 'blockRest') fire('done');

    setIndex(nextIndex);
    setBankedMs(0);
    setRunningSince(Date.now());
    setNow(Date.now());
  }, [bankedMs, fire, index, isFinished, phases, runningSince]);

  // Every phase is timed, so every phase advances itself.
  useEffect(() => {
    if (isFinished || isPaused || !phase) return;
    if (elapsedMs >= phase.durationMs) advance();
  }, [advance, elapsedMs, isFinished, isPaused, phase]);

  // 3-2-1 into the end of the longer holds and rests only.
  const lastTickRef = useRef(null);
  useEffect(() => {
    lastTickRef.current = null;
  }, [index]);
  useEffect(() => {
    if (isFinished || isPaused || !phase) return;
    if (phase.durationMs < TICK_THRESHOLD_MS) return;
    // A breath is exactly at the threshold, but counting down into every inhale
    // and exhale would buzz continuously for ten minutes — the opposite of what
    // the release track is for.
    if (phase.kind === 'inhale' || phase.kind === 'exhale') return;
    const secondsLeft = Math.ceil((phase.durationMs - elapsedMs) / 1000);
    if (secondsLeft <= 3 && secondsLeft >= 1 && lastTickRef.current !== secondsLeft) {
      lastTickRef.current = secondsLeft;
      fire('tick');
    }
  }, [elapsedMs, fire, isFinished, isPaused, phase]);

  // Mirrored into a ref so pause() can read the current value without nesting
  // one setState inside another's updater.
  const runningSinceRef = useRef(runningSince);
  useEffect(() => {
    runningSinceRef.current = runningSince;
  }, [runningSince]);

  // Both updaters here are pure. They have to be: React double-invokes updaters
  // in development to surface exactly this kind of impurity, so banking the
  // elapsed time from *inside* the setRunningSince updater — as this originally
  // did, inherited from the HIIT circuit hook — banked it twice on every pause
  // and silently inflated the session total.
  const pause = useCallback(() => {
    const since = runningSinceRef.current;
    if (since === null) return;
    const spent = Math.max(0, Date.now() - since);
    setBankedMs((banked) => banked + spent);
    setRunningSince(null);
  }, []);

  const resume = useCallback(() => {
    setRunningSince((since) => (since === null ? Date.now() : since));
    setWasBackgrounded(false);
    setNow(Date.now());
  }, []);

  // Backgrounding pauses rather than counting the interruption as session time.
  // We deliberately ignore 'inactive' — on iOS that fires for a notification
  // shade pull or a control-centre swipe, which shouldn't stop your set.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        setWasBackgrounded(true);
        pause();
      }
    });
    return () => sub.remove();
  }, [pause]);

  const isRelease = trackFor(mode) === 'release';

  // "Time under tension" means pelvic floor contraction and nothing else. The
  // glute bridge is real work, but counting its holds here would inflate the
  // one number the whole progression is judged on with glute time.
  const tensionMs = tensionByBlock.reduce(
    (sum, ms, i) => (isFloorWork(blocks[i].exercise) ? sum + ms : sum),
    0
  );
  const plannedTensionMs = isRelease
    ? 0
    : blocks.reduce(
        (sum, b) => (isFloorWork(b.exercise) ? sum + b.reps * b.holdSec * 1000 : sum),
        0
      );

  // Reps on the strength track, breath cycles on the release track — the same
  // "N of M" counter, counting whichever unit the session is made of.
  const reps = blocks.reduce((sum, b) => sum + (b.reps ?? b.cycles), 0);
  const countedKinds = isRelease ? ['inhale'] : ['squeeze', 'lift'];

  const repsDone = useMemo(
    () => phases.slice(0, index).filter((p) => countedKinds.includes(p.kind)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [countedKinds.join(), index, phases]
  );

  const buildSession = useCallback(
    (rating) => ({
      id: `${startedAtISO}-${mode}`,
      startedAt: startedAtISO,
      type: mode,
      level: levelKey,
      rating,
      reps,
      tensionMs,
      plannedTensionMs,
      releaseMs,
      totalMs: tensionMs + releaseMs,
      track: isRelease ? 'release' : 'strength',
      blocks: blocks.map((b, i) => ({
        order: b.exercise.order,
        name: b.exercise.name,
        reps: b.reps ?? b.cycles,
        holdSec: b.holdSec ?? BREATH.inhaleSec,
        tensionMs: tensionByBlock[i],
      })),
    }),
    [
      blocks,
      isRelease,
      levelKey,
      mode,
      plannedTensionMs,
      releaseMs,
      reps,
      startedAtISO,
      tensionByBlock,
      tensionMs,
    ]
  );

  return {
    phase,
    phaseIndex: index,
    totalPhases: phases.length,
    blockIndex: phase?.blockIndex ?? blocks.length - 1,
    totalBlocks: blocks.length,
    elapsedMs,
    remainingMs,
    tensionMs,
    plannedTensionMs,
    reps,
    repsDone,
    isPaused,
    wasBackgrounded,
    isFinished,
    advance,
    pause,
    resume,
    buildSession,
  };
}
