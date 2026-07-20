# KagelTown

A guided pelvic floor (Kegel) trainer. Expo / React Native, running on iOS,
Android and web from one codebase.

Built on the same bones as the HIIT app in the sibling directory — same phase
runner, same wall-clock timing, same rating-and-history loop — but the workout
itself is a different shape, and so are the constraints around it.

## What's different from a gym app

**Every phase is timed.** In the HIIT circuit you press a button when you've hit
your reps. A pelvic floor rep is *defined* by its duration, so here the app
drives all of it and you never have to touch the screen mid-session. Nothing
waits on input.

**Haptics are the primary cue channel, and sound is off by default.** This is a
workout done at a desk, on a train, in a queue. A heavy buzz means squeeze, a
light one means release — distinguishable through a pocket, with the screen off.
Sound exists, but you have to turn it on.

**It's a daily habit, not a weekly program.** Where HIIT had a Mon–Sun schedule
of what each day does, this has "have you done today's yet", a daily target that
rises with the level, and a streak. Both are derived from history; nothing extra
is stored.

## The three levels

Levels differ structurally, not just numerically — a level that omits an
exercise sets it to `null` in the table, which is why Foundation has three
blocks and Strong has five, with no per-level branching in the runner.

| | Foundation | Building | Strong |
|---|---|---|---|
| Blocks | 3 | 4 | 5 |
| Reps | 23 | 35 | 47 |
| Longest hold | 5s | 9s | 30s |
| Sessions/day | 1 | 2 | 3 |
| Rough length | ~4 min | ~7 min | ~10 min |

Foundation runs long releases against short holds — at that level the muscle
fatigues well before you think it has, and a rushed release is what turns a set
into a strain. Building adds the elevator ramp (control, once there's strength
to control). Strong adds the endurance finisher.

Each level also has a **quick set** — a ~90-second version of the first couple of
blocks for when you've only got a moment.

## Progression

The difficulty rating after each session is the signal, not the clock. Because
every phase is on a timer, total session time barely moves between sessions —
so the summary tracks **time under tension** and what percentage of the planned
hold you actually held, which is the only thing that varies when you let go
early. Move up a level after about a week of ratings at 4 or below.

## Layout

```
src/data/program.js    levels + exercise table — progression is a data change here
src/hooks/            useKegelSession: expands a session into a flat phase list
src/cues.js           audio + haptics, fanned out from one call
src/stats.js          today's count, streak, lifetime tension — all derived
src/screens/          home · session · rating · summary · history
```

## Running it

```sh
npm install
npm run web      # or: npm run ios / npm run android
```

Everything is stored locally via AsyncStorage. No account, no network, no
uploads.

## Note

This is a training timer, not medical advice. Pelvic floor problems — pain,
incontinence, prolapse, post-surgical recovery — warrant a physiotherapist, who
can confirm you're recruiting the right muscle in the first place. Doing these
wrong, or doing them hard when the floor is already overactive, makes things
worse rather than better.
