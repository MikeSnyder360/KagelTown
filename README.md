# KagelTown

A guided pelvic floor trainer. Expo / React Native, running on iOS, Android and
web from one codebase.

Built on the same bones as the HIIT app in the sibling directory — same phase
runner, same wall-clock timing, same rating-and-history loop — but the workout
itself is a different shape, and so are the constraints around it.

## Two tracks

The program has two halves that pull in opposite directions, and the app keeps
them apart:

**Strength** (moves 1–3) is up-training — squeeze/release reps for leaks, urges
and coordination. Every one of these is marked *stop if you have pain*.

**Release** (moves 4–7) is down-training — a 4s in / 4s out belly breath, on its
own and then inside three gravity-assisted stretches. No contraction anywhere in
it. This is the *do this now* track for pain and spasms.

**Release is never gated behind a level or a streak.** Someone in pain needs it
immediately, and making them earn access to pain relief by grinding through the
contraction work would be exactly backwards. It sits in its own card on the home
screen, above the level picker.

## The moves

| # | Move | Track | In app as |
|---|---|---|---|
| 1 | The Quick Brace | Strength | 1s on / 1s off reps |
| 2 | The Long Anchor | Strength | 5s hold / 5s release |
| 3 | The Zipper Close | Strength | roll back→front, lift, unzip |
| — | Glute Bridge † | Strength | hip lift / lower, own phase kinds |
| 4 | Reverse Kegel | Release | the belly breath on its own, 5–10 min |
| 5 | Happy Baby Pose | Release | breath held in pose, 30–60s |
| 6 | Wide Child's Pose | Release | breath held in pose, 1–2 min |
| 7 | Supported Deep Squat | Release | breath held in pose, 30–45s |

Moves 4–7 are all the same mechanism — the pacing breath — differing only in
what the body is doing while you breathe. That's why they're one block type in
[`program.js`](src/data/program.js) rather than four.

† **The glute bridge did not come from the program sheet.** It was added on
request, and its dose (10 × 5s/5s at Building) mirrors The Long Anchor because
that's the closest move on the sheet — it's a choice, not a prescription. The
app flags it as *added* in the routine list so it isn't silently
indistinguishable from the prescribed moves, and `fromSheet: false` marks it in
the data.

Two consequences worth knowing:

- It runs on its own phase kinds (`lift` / `lower`, in amber) rather than
  `squeeze` / `release`. A hip lift is not a sphincter contraction, and letting
  it borrow the squeeze phase would have made the word "squeeze" mean two
  different things.
- **Its holds are excluded from time under tension.** That metric means pelvic
  floor contraction and nothing else; counting glute work in it would inflate
  the one number the whole progression is judged on. The bridge still shows its
  own working time on its summary row.

## The three levels

Levels scale **dose, not access**. Both tracks exist at every level.

| | Foundation | Building | Strong |
|---|---|---|---|
| | Ramping up | **Prescribed dose** | Beyond target |
| Quick Brace | 6 | **10** | 15 |
| Long Anchor | 6 × 3s | **10 × 5s** | 12 × 7s |
| Zipper Close | 3 | **5** | 8 |
| Glute Bridge † | 6 × 3s | 10 × 5s | 12 × 7s |
| Strength reps | 21 | **35** | 47 |
| Reverse Kegel | 5 min | 7 min | 10 min |
| Sessions/day | 2 | 2 | 2 |

**Building matches the sheet exactly** for moves 1–3 — 10 / 10 / 5, twice daily —
and the app labels it *Prescribed* in the level picker. That label covers the
prescribed blocks, not the added bridge on the end. Foundation ramps up to it.
Strong deliberately goes past it, which is worth knowing before you pick it.

Release durations use the sheet's own ranges: short end at Foundation, long end
at Strong.

## Design notes

**Every phase is timed.** In the HIIT circuit you press a button when you've hit
your reps. A pelvic floor rep is *defined* by its duration, so here the app
drives all of it and nothing waits on input.

**The circle is the pacer.** It expands on a squeeze *and* on an inhale — in both
cases it follows the instruction, and on the release track the instruction is to
open, not to tighten. Breath phases ramp across the full four seconds, so
matching your lungs to the circle gives you the Golden Rule for free.

**Haptics are the primary cue, sound defaults off.** This gets done at a desk or
on a train. Heavy buzz to squeeze, light to release — and the two *softest*
styles for the breath, because a sharp buzz every four seconds keeps you braced,
which is the thing the release track exists to undo.

**Reminders fire every day.** Where the HIIT app skips its programmed rest days,
this has none — it's a daily habit. What varies is how many fire per day, which
comes from the level's daily target (currently two at every level, because the
program says twice daily). You set the first time; the second is eight hours
later. The alert text is deliberately vague, since the lock screen is the one
part of this app other people read over your shoulder.

**Ratings use two different scales.** Strength sessions are rated on effort — the
number you want falling. Release sessions are rated on what tension is *left*,
because grading a relaxation session on effort would reward trying hard at it.
They're tracked separately and never averaged together.

## Layout

```
src/data/program.js   levels + both exercise tables — progression is a data change here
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

This is a training timer, not medical advice, and it can't tell whether you're
recruiting the right muscle. Pelvic floor problems — pain, incontinence,
prolapse, post-surgical recovery — warrant a physiotherapist. If the strength
work hurts, stop it and use the release track.
