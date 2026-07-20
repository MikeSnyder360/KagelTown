import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import ReminderCard from '../components/ReminderCard';
import { Button, Card, Label, Pill, ProgressBar, Row, Screen } from '../components/ui';
import {
  LEVELS,
  LEVEL_ORDER,
  PRESCRIBED_LEVEL,
  blocksFor,
  estimateMinutes,
  isFloorWork,
  plannedUnits,
} from '../data/program';
import { tension } from '../format';
import { colors, radius, space, type } from '../theme';

export default function HomeScreen({
  settings,
  history,
  todayCount,
  streak,
  onChangeLevel,
  onToggleSound,
  onToggleHaptics,
  onUpdateSettings,
  reminderPermissionDenied,
  onStartRoutine,
  onStartQuick,
  onStartRelease,
  onOpenHistory,
}) {
  const level = LEVELS[settings.level];
  const blocks = blocksFor(settings.level, 'routine');
  const releaseBlocks = blocksFor(settings.level, 'release');
  const target = level.dailyTarget;
  const done = Math.min(todayCount, target);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Row style={styles.topRow}>
          <View>
            <Label>KagelTown</Label>
            <Text style={styles.heading}>
              {todayCount >= target ? "Today's done" : 'Today'}
            </Text>
          </View>
          <Pressable onPress={onOpenHistory} hitSlop={12} accessibilityRole="button">
            <Text style={styles.historyLink}>
              History{history.length ? ` (${history.length})` : ''}
            </Text>
          </Pressable>
        </Row>

        <Card style={styles.todayCard}>
          <Row style={styles.todayTop}>
            <Label color={todayCount >= target ? colors.release : colors.accent}>
              {done} of {target} session{target === 1 ? '' : 's'}
            </Label>
            {streak > 0 && <Pill color={colors.accent}>{streak} day streak</Pill>}
          </Row>

          <View style={styles.todayBar}>
            <ProgressBar
              value={target === 0 ? 0 : todayCount / target}
              color={todayCount >= target ? colors.release : colors.accent}
            />
          </View>

          <Text style={styles.blurb}>{level.blurb}</Text>

          <Text style={styles.estimate}>
            {blocks.length} blocks · {plannedUnits(settings.level)} reps · about{' '}
            {estimateMinutes(settings.level)} min
          </Text>
          <Button
            title="Start daily routine"
            onPress={onStartRoutine}
            tone="primary"
            style={styles.cta}
          />
          <Button
            title={`Quick set · about ${estimateMinutes(settings.level, 'quick')} min`}
            onPress={onStartQuick}
            tone="neutral"
            style={styles.ctaSecondary}
          />
          <Text style={styles.stopIfPain}>
            Stop the strength work if it hurts, and use Release instead.
          </Text>
        </Card>

        {/* Deliberately its own card, above the level picker and never gated by
            it. If you're in pain, this is the thing you need, and it shouldn't
            be reachable only by scrolling past the work that's hurting you. */}
        <Card style={styles.releaseCard}>
          <Row style={styles.releaseTop}>
            <Label color={colors.release}>Release &amp; stretch</Label>
            <Pill color={colors.release}>For pain</Pill>
          </Row>
          <Text style={styles.releaseBlurb}>
            Belly breathing and three gravity-assisted stretches — 4 seconds in, 4 seconds out. No
            squeezing at all. Do this now if you have pain or spasms.
          </Text>
          <Text style={styles.estimate}>
            {releaseBlocks.length} moves · about {estimateMinutes(settings.level, 'release')} min
          </Text>
          <Button title="Start release" onPress={onStartRelease} tone="rest" style={styles.cta} />
        </Card>

        <Label style={styles.sectionLabel}>Level</Label>
        <View style={styles.levels}>
          {LEVEL_ORDER.map((key) => {
            const option = LEVELS[key];
            const selected = key === settings.level;
            return (
              <Pressable
                key={key}
                onPress={() => onChangeLevel(key)}
                style={[styles.levelChip, selected && styles.levelChipSelected]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <Row style={styles.levelHead}>
                  <Text style={[styles.levelLabel, selected && styles.levelLabelSelected]}>
                    {option.label}
                  </Text>
                  {/* Worth calling out which one is the program as written —
                      Strong deliberately goes past it. */}
                  {key === PRESCRIBED_LEVEL && <Pill color={colors.release}>Prescribed</Pill>}
                </Row>
                <Text style={[styles.levelSub, selected && styles.levelSubSelected]}>
                  {option.sub} · {plannedUnits(key)} reps · {option.dailyTarget}×/day
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.levelHint}>
          Move up when the same level has been rating 4 or below for a week — not before. Rushing
          this trains the wrong muscles.
        </Text>

        <Label style={styles.sectionLabel}>Routine at this level</Label>
        <Card>
          {blocks.map((block, i) => (
            <View
              key={block.exercise.order}
              style={[styles.blockRow, i < blocks.length - 1 && styles.blockRowDivider]}
            >
              <Text style={styles.blockOrder}>{i + 1}</Text>
              <View style={styles.blockMain}>
                <Text style={styles.blockName}>{block.exercise.name}</Text>
                <Text style={styles.blockDetail}>
                  {block.exercise.detail}
                  {/* Flagged so the one move that didn't come from the program
                      sheet isn't silently indistinguishable from the ones that
                      did. */}
                  {block.exercise.fromSheet === false ? ' · added' : ''}
                </Text>
              </View>
              <View style={styles.blockTargets}>
                <Text style={styles.blockReps}>{block.reps} reps</Text>
                <Text style={styles.blockTiming}>
                  {block.holdSec}s / {block.relaxSec}s
                </Text>
              </View>
            </View>
          ))}
          <View style={styles.blockSummary}>
            <Text style={styles.blockSummaryText}>
              hold / release · {level.blockRestSec}s between blocks ·{' '}
              {/* Must match what the runner counts, which is pelvic floor
                  contraction only — the bridge's holds are excluded here too. */}
              {tension(
                blocks.reduce(
                  (sum, b) => (isFloorWork(b.exercise) ? sum + b.reps * b.holdSec : sum),
                  0
                ) * 1000
              )}{' '}
              under tension
            </Text>
          </View>
        </Card>

        <Label style={styles.sectionLabel}>Cues</Label>
        <Card>
          <Toggle
            label="Haptics"
            hint="Buzz on every squeeze and release — works with the screen off."
            value={settings.hapticsEnabled}
            onToggle={onToggleHaptics}
          />
          <View style={styles.toggleDivider} />
          <Toggle
            label="Sound"
            hint="Turn this off if you're somewhere you'd rather not be overheard."
            value={settings.soundEnabled}
            onToggle={onToggleSound}
          />
        </Card>

        <Label style={styles.sectionLabel}>Reminders</Label>
        <ReminderCard
          settings={settings}
          onChange={onUpdateSettings}
          permissionDenied={reminderPermissionDenied}
        />

        <Text style={styles.footnote}>
          Everything stays on this device. Nothing is uploaded, and there's no account.
        </Text>
      </ScrollView>
    </Screen>
  );
}

function Toggle({ label, hint, value, onToggle }) {
  return (
    <Pressable
      onPress={onToggle}
      style={styles.toggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <View style={styles.toggleMain}>
        <Text style={styles.toggleLabel}>{label}</Text>
        <Text style={styles.toggleHint}>{hint}</Text>
      </View>
      <View style={[styles.switch, value && styles.switchOn]}>
        <Text style={[styles.switchText, value && styles.switchTextOn]}>{value ? 'On' : 'Off'}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: space(3), paddingBottom: space(6) },
  topRow: { justifyContent: 'space-between', alignItems: 'flex-start' },
  heading: { ...type.title, color: colors.text, marginTop: space(0.5) },
  historyLink: { ...type.body, color: colors.accent, fontWeight: '700' },
  todayCard: { marginTop: space(2.5), padding: space(2.5) },
  todayTop: { justifyContent: 'space-between' },
  todayBar: { marginTop: space(1.5) },
  blurb: { ...type.body, color: colors.textDim, marginTop: space(2), lineHeight: 23 },
  estimate: { ...type.body, color: colors.textFaint, marginTop: space(2) },
  cta: { marginTop: space(2) },
  ctaSecondary: { marginTop: space(1), minHeight: 54 },
  stopIfPain: {
    fontSize: 13,
    color: colors.squeeze,
    marginTop: space(1.5),
    lineHeight: 18,
  },
  releaseCard: {
    marginTop: space(2),
    padding: space(2.5),
    borderColor: colors.release,
  },
  releaseTop: { justifyContent: 'space-between' },
  releaseBlurb: { ...type.body, color: colors.textDim, marginTop: space(1.5), lineHeight: 23 },
  sectionLabel: { marginTop: space(4), marginBottom: space(1.5) },
  levels: { gap: space(1) },
  levelChip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: space(1.5),
    paddingHorizontal: space(2),
  },
  levelChipSelected: { borderColor: colors.release, backgroundColor: colors.surfaceHigh },
  levelHead: { justifyContent: 'space-between' },
  levelLabel: { ...type.body, color: colors.textDim, fontWeight: '700' },
  levelLabelSelected: { color: colors.text },
  levelSub: { fontSize: 13, color: colors.textFaint, marginTop: 2 },
  levelSubSelected: { color: colors.textDim },
  levelHint: { ...type.body, fontSize: 14, color: colors.textFaint, marginTop: space(1.5), lineHeight: 21 },
  blockRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: space(1.25) },
  blockRowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  blockOrder: { ...type.mono, color: colors.textFaint, width: 26 },
  blockMain: { flex: 1 },
  blockName: { ...type.body, color: colors.text, fontWeight: '600' },
  blockDetail: { fontSize: 13, color: colors.textFaint, marginTop: 1 },
  blockTargets: { alignItems: 'flex-end' },
  blockReps: { ...type.mono, color: colors.release },
  blockTiming: { fontSize: 13, color: colors.textFaint, marginTop: 1 },
  blockSummary: {
    marginTop: space(1.5),
    paddingTop: space(1.5),
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  blockSummaryText: { fontSize: 13, color: colors.textFaint, lineHeight: 18 },
  toggle: { flexDirection: 'row', alignItems: 'center', paddingVertical: space(0.5) },
  toggleDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: space(1.5),
  },
  toggleMain: { flex: 1, paddingRight: space(2) },
  toggleLabel: { ...type.body, color: colors.text, fontWeight: '700' },
  toggleHint: { fontSize: 13, color: colors.textFaint, marginTop: 2, lineHeight: 18 },
  switch: {
    paddingHorizontal: space(2),
    paddingVertical: space(0.75),
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchOn: { backgroundColor: colors.release, borderColor: colors.release },
  switchText: { fontSize: 14, fontWeight: '800', color: colors.textDim },
  switchTextOn: { color: colors.bg },
  footnote: {
    fontSize: 13,
    color: colors.textFaint,
    marginTop: space(4),
    lineHeight: 19,
  },
});
