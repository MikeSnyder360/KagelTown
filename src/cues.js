import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';

// Four cues, fanned out over two channels. Haptics matter more here than in a
// gym app: this is a workout you do at a desk or on a train, and the point is
// being able to run a whole session with the phone face-down and silent.
//
//   squeeze — a rep starts
//   release — let go
//   inhale  — breathe in  (release track)
//   exhale  — breathe out (release track)
//   tick    — 3/2/1 into the end of a long hold
//   done    — block finished / session finished
const SOURCES = {
  squeeze: require('../assets/go.wav'),
  release: require('../assets/tick.wav'),
  inhale: require('../assets/go.wav'),
  exhale: require('../assets/tick.wav'),
  tick: require('../assets/tick.wav'),
  done: require('../assets/done.wav'),
};

// Heavy for the squeeze, light for the release — you should be able to tell the
// two apart through a pocket without looking.
//
// The breath cues are deliberately the two *softest* styles available. The
// release track is down-training: a sharp buzz every four seconds would keep
// you braced, which is the exact thing these moves are meant to undo.
const HAPTICS = {
  squeeze: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
  release: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  inhale: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft),
  exhale: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft),
  tick: () => Haptics.selectionAsync(),
  done: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

let players = null;

export async function initCues() {
  if (players) return;
  try {
    await setAudioModeAsync({
      // Cues still fire with the ringer off — the silent switch is exactly how
      // someone doing this in public will have the phone set.
      playsInSilentMode: true,
      interruptionMode: 'duckOthers',
      shouldPlayInBackground: false,
    });
  } catch (err) {
    // Audio mode is a nicety; never let it block a session starting.
    console.warn('[cues] could not set audio mode', err);
  }

  try {
    players = Object.fromEntries(
      Object.entries(SOURCES).map(([name, src]) => [name, createAudioPlayer(src)])
    );
  } catch (err) {
    console.warn('[cues] could not create players', err);
    players = null;
  }
}

export function cue(name, { sound = true, haptics = true } = {}) {
  if (haptics) {
    // Fire and forget — a device with no Taptic Engine rejects, and that's fine.
    HAPTICS[name]?.().catch(() => {});
  }

  if (!sound) return;
  const player = players?.[name];
  if (!player) return;
  // seekTo resolves async; firing play() straight after is what makes rapid
  // re-triggers (flick, flick, flick) restart rather than no-op.
  player.seekTo(0).then(
    () => player.play(),
    () => {}
  );
}

export function releaseCues() {
  if (!players) return;
  for (const player of Object.values(players)) {
    try {
      player.remove();
    } catch {
      // already gone
    }
  }
  players = null;
}
