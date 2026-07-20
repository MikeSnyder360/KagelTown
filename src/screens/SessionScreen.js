import { useEffect, useRef } from 'react';
import { Alert, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';

import { Button, Label, ProgressBar, Screen } from '../components/ui';
import { GOLDEN_RULE, LEVELS, MODES, trackFor } from '../data/program';
import { countdown, tension } from '../format';
import { useKegelSession } from '../hooks/useKegelSession';
import { colors, space, type } from '../theme';

const TONE = {
  prep: { color: colors.accent, word: 'Get ready' },
  squeeze: { color: colors.squeeze, word: 'Squeeze' },
  release: { color: colors.release, word: 'Release' },
  blockRest: { color: colors.rest, word: 'Rest' },
  setup: { color: colors.accent, word: 'Get into position' },
  inhale: { color: colors.release, word: 'Breathe in' },
  exhale: { color: colors.rest, word: 'Breathe out' },
  lift: { color: colors.lift, word: 'Lift' },
  lower: { color: colors.release, word: 'Lower' },
};

// The circle grows on a squeeze, an inhale and a hip lift — in each case the
// visual follows the instruction, and on the release track the instruction is
// to open rather than to tighten.
const EXPANDING = new Set(['squeeze', 'inhale', 'lift']);

// The circle sits at this fraction of full size when relaxed, so "let go" is a
// visible collapse rather than a subtle nudge.
const RELAXED_SCALE = 0.42;
// Ramp time is capped so a 30-second hold doesn't grow imperceptibly for 30
// seconds — it expands, then simply stays expanded.
const RAMP_MS = 900;

// A countdown on a one-second flick is unreadable; show the rep number instead.
const COUNTDOWN_FLOOR_MS = 3000;

export default function SessionScreen({ levelKey, mode, settings, onFinish, onQuit }) {
  // Without this the phone locks mid-hold and you lose the cue.
  useKeepAwake();

  const session = useKegelSession(levelKey, mode, {
    soundEnabled: settings.soundEnabled,
    hapticsEnabled: settings.hapticsEnabled,
  });
  const {
    phase,
    phaseIndex,
    totalPhases,
    totalBlocks,
    remainingMs,
    repsDone,
    reps,
    tensionMs,
    isPaused,
    wasBackgrounded,
    isFinished,
    advance,
    pause,
    resume,
    buildSession,
  } = session;

  useEffect(() => {
    if (isFinished) onFinish(buildSession);
  }, [buildSession, isFinished, onFinish]);

  const confirmQuit = () => {
    Alert.alert('Stop this session?', 'Nothing is saved — a partial session is discarded.', [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Stop & discard', style: 'destructive', onPress: onQuit },
    ]);
  };

  if (!phase) return <Screen />;

  const tone = TONE[phase.kind];
  const level = LEVELS[levelKey];
  const isSqueeze = phase.kind === 'squeeze';
  const isLift = phase.kind === 'lift';
  const isRep = isSqueeze || isLift || phase.kind === 'release' || phase.kind === 'lower';
  const isBreath = phase.kind === 'inhale' || phase.kind === 'exhale';
  const isRelease = trackFor(mode) === 'release';

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={confirmQuit} hitSlop={16} accessibilityRole="button">
          <Text style={styles.quit}>Stop</Text>
        </Pressable>
        <Text style={styles.headerMeta}>
          {MODES[mode].label} · {level.sub}
        </Text>
        <Pressable onPress={pause} hitSlop={16} accessibilityRole="button">
          <Text style={styles.pause}>Pause</Text>
        </Pressable>
      </View>

      <View style={styles.progress}>
        <ProgressBar value={phaseIndex / totalPhases} color={tone.color} />
      </View>

      <View style={styles.body}>
        <Text style={[styles.word, { color: tone.color }]}>{tone.word}</Text>

        <Pulse phase={phase} color={tone.color}>
          {phase.durationMs >= COUNTDOWN_FLOOR_MS ? (
            <Text style={[styles.inner, { color: tone.color }]}>{countdown(remainingMs)}</Text>
          ) : (
            <Text style={[styles.inner, { color: tone.color }]}>{phase.rep + 1}</Text>
          )}
        </Pulse>

        {phase.kind === 'prep' && (
          <>
            <Text style={styles.blockName}>{phase.block.exercise.name} first</Text>
            <Text style={styles.cue}>{phase.block.exercise.cue}</Text>
          </>
        )}

        {isRep && (
          <>
            <Text style={styles.blockName}>{phase.block.exercise.name}</Text>
            <Text style={styles.repCount}>
              Rep {phase.rep + 1} of {phase.block.reps} · block {phase.blockIndex + 1} of{' '}
              {totalBlocks}
            </Text>
            {/* The bridge is the one strength move that isn't a contraction, so
                it keeps its technique cue on screen rather than assuming you
                remember what the app is asking for. */}
            {phase.block.exercise.motion === 'bridge' && (
              <Text style={styles.cue}>{phase.block.exercise.cue}</Text>
            )}
          </>
        )}

        {phase.kind === 'blockRest' && (
          <>
            <Text style={styles.blockName}>Next: {phase.nextBlock.exercise.name}</Text>
            <Text style={styles.cue}>{phase.nextBlock.exercise.cue}</Text>
          </>
        )}

        {phase.kind === 'setup' && (
          <>
            <Text style={styles.blockName}>{phase.block.exercise.name}</Text>
            <Text style={styles.cue}>{phase.block.exercise.cue}</Text>
            {phase.block.exercise.warning ? (
              <Text style={styles.warning}>{phase.block.exercise.warning}</Text>
            ) : null}
          </>
        )}

        {isBreath && (
          <>
            <Text style={styles.blockName}>{phase.block.exercise.name}</Text>
            <Text style={styles.repCount}>
              Breath {phase.rep + 1} of {phase.block.cycles} · block {phase.blockIndex + 1} of{' '}
              {totalBlocks}
            </Text>
            {phase.block.exercise.warning ? (
              <Text style={styles.warning}>{phase.block.exercise.warning}</Text>
            ) : null}
          </>
        )}
      </View>

      <View style={styles.footer}>
        {isRelease ? (
          <Text style={styles.goldenRule}>{GOLDEN_RULE}</Text>
        ) : (
          <View style={styles.tally}>
            <Text style={styles.tallyText}>
              {repsDone} / {reps} reps
            </Text>
            <Text style={styles.tallyText}>{tension(tensionMs)} under tension</Text>
          </View>
        )}
        {(phase.kind === 'prep' || phase.kind === 'blockRest' || phase.kind === 'setup') && (
          <Button title="Skip ahead" onPress={advance} tone="rest" />
        )}
        {isSqueeze && phase.durationMs >= COUNTDOWN_FLOOR_MS && (
          <Button title="Let go early" onPress={advance} tone="squeeze" />
        )}
        {isLift && phase.durationMs >= COUNTDOWN_FLOOR_MS && (
          <Button title="Lower early" onPress={advance} tone="neutral" />
        )}
      </View>

      {isPaused && <PausedOverlay onResume={resume} wasBackgrounded={wasBackgrounded} />}
    </Screen>
  );
}

/** Breathing circle — the whole session is legible from this alone. */
function Pulse({ phase, color, children }) {
  const scale = useRef(new Animated.Value(RELAXED_SCALE)).current;

  const isBreath = phase.kind === 'inhale' || phase.kind === 'exhale';

  useEffect(() => {
    Animated.timing(scale, {
      toValue: EXPANDING.has(phase.kind) ? 1 : RELAXED_SCALE,
      // A breath ramps over its whole four seconds — the circle *is* the pacer,
      // so following it with your lungs has to take exactly as long as the
      // phase. Everywhere else the ramp is capped so a 30s hold doesn't grow
      // imperceptibly for 30 seconds.
      duration: isBreath ? phase.durationMs : Math.min(phase.durationMs, RAMP_MS),
      easing: isBreath ? Easing.inOut(Easing.sin) : Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
    // Keyed on the phase index so repeated squeezes each re-run the animation.
  }, [isBreath, phase.kind, phase.blockIndex, phase.rep, phase.durationMs, scale]);

  return (
    <View style={styles.pulseWrap}>
      <Animated.View
        style={[styles.pulse, { borderColor: color, transform: [{ scale }] }]}
        pointerEvents="none"
      />
      <View style={styles.pulseInner}>{children}</View>
    </View>
  );
}

function PausedOverlay({ onResume, wasBackgrounded }) {
  return (
    <View style={styles.overlay}>
      <Label color={colors.textDim}>Paused</Label>
      <Text style={styles.pausedTitle}>
        {wasBackgrounded ? 'You left the app' : 'Session paused'}
      </Text>
      <Text style={styles.pausedBody}>
        The clock stopped, so the time away isn't counted against your session.
      </Text>
      <Button title="Resume" onPress={onResume} tone="primary" style={styles.pausedButton} />
    </View>
  );
}

const PULSE_SIZE = 240;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space(3),
    paddingTop: space(1),
    paddingBottom: space(1.5),
  },
  quit: { ...type.body, color: colors.danger, fontWeight: '700' },
  pause: { ...type.body, color: colors.accent, fontWeight: '700' },
  headerMeta: { ...type.body, fontSize: 14, color: colors.textDim },
  progress: { paddingHorizontal: space(3) },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space(3),
  },
  word: {
    ...type.display,
    textAlign: 'center',
  },
  pulseWrap: {
    width: PULSE_SIZE,
    height: PULSE_SIZE,
    marginVertical: space(3),
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: PULSE_SIZE / 2,
    borderWidth: 4,
    backgroundColor: colors.surface,
  },
  pulseInner: { alignItems: 'center', justifyContent: 'center' },
  inner: {
    fontSize: 76,
    fontWeight: '800',
    letterSpacing: -3,
    fontVariant: ['tabular-nums'],
  },
  blockName: {
    ...type.heading,
    color: colors.text,
    textAlign: 'center',
  },
  repCount: {
    ...type.body,
    color: colors.textFaint,
    marginTop: space(0.75),
    textAlign: 'center',
  },
  cue: {
    ...type.body,
    color: colors.textDim,
    marginTop: space(1),
    textAlign: 'center',
    lineHeight: 23,
  },
  footer: {
    paddingHorizontal: space(3),
    paddingBottom: space(3),
    paddingTop: space(1),
  },
  tally: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: space(1.5),
  },
  tallyText: { ...type.mono, fontSize: 14, color: colors.textFaint },
  goldenRule: {
    fontSize: 13,
    color: colors.textFaint,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: space(1.5),
  },
  warning: {
    ...type.body,
    fontWeight: '700',
    color: colors.squeeze,
    marginTop: space(1.5),
    textAlign: 'center',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,11,20,0.97)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space(4),
  },
  pausedTitle: { ...type.title, color: colors.text, marginTop: space(1.5) },
  pausedBody: {
    ...type.body,
    color: colors.textDim,
    textAlign: 'center',
    marginTop: space(1.5),
    lineHeight: 24,
  },
  pausedButton: { alignSelf: 'stretch', marginTop: space(4) },
});
