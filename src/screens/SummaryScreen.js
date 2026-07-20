import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Label, Screen } from '../components/ui';
import { LEVELS, MODES } from '../data/program';
import { clock, delta, tension } from '../format';
import { colors, radius, space, type } from '../theme';

export default function SummaryScreen({ session, previous, todayCount, onDone }) {
  const level = LEVELS[session.level];
  const modeLabel = MODES[session.type]?.label ?? session.type;
  const isRelease = (session.track ?? 'strength') === 'release';

  // Every phase is on a timer, so total time barely moves between sessions. What
  // does move is how much of the planned hold you actually held — letting go
  // early is the only thing that shows up here, and it's the honest metric.
  //
  // Capped at 100: the runner samples on a 100ms interval, so a phase overshoots
  // its target by up to a tick, and a fully-completed session lands a second or
  // two *over* plan. "104% held" is noise, not credit.
  const held = session.plannedTensionMs
    ? Math.min(100, Math.round((session.tensionMs / session.plannedTensionMs) * 100))
    : 100;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Label color={colors.release}>Saved</Label>
        <Text style={styles.title}>{modeLabel} complete</Text>
        <Text style={styles.subtitle}>
          {level.label} · {session.reps} {isRelease ? 'breaths' : 'reps'}
          {/* A release session isn't a rep toward the daily strength target, so
              it doesn't report progress against one. */}
          {isRelease
            ? ''
            : todayCount >= level.dailyTarget
              ? " · that's today's target met"
              : ` · ${todayCount} of ${level.dailyTarget} today`}
        </Text>

        <Card style={styles.ratingCard}>
          <Label>Difficulty</Label>
          <View style={styles.ratingRow}>
            <Text style={styles.ratingValue}>{session.rating}</Text>
            <Text style={styles.ratingOf}>/ 10</Text>
          </View>
          {previous ? (
            <Text style={styles.ratingCompare}>{compareRating(session.rating, previous.rating)}</Text>
          ) : (
            <Text style={styles.ratingCompare}>
              Your first {level.label} {modeLabel.toLowerCase()} — this becomes the baseline.
            </Text>
          )}
        </Card>

        <View style={styles.stats}>
          {isRelease ? (
            <>
              <Stat label="Breaths" value={String(session.reps)} accent={colors.release} />
              <Stat label="Moves" value={String(session.blocks.length)} />
              <Stat label="Total" value={clock(session.totalMs)} />
            </>
          ) : (
            <>
              <Stat label="Under tension" value={tension(session.tensionMs)} />
              <Stat
                label="Held"
                value={`${held}%`}
                accent={held >= 95 ? colors.release : colors.text}
              />
              <Stat label="Total" value={clock(session.totalMs)} />
            </>
          )}
        </View>

        {previous && !isRelease && (
          <Card style={styles.deltaCard}>
            <Label>Against your last {level.label} {modeLabel.toLowerCase()}</Label>
            <View style={styles.deltaRow}>
              <Text style={styles.deltaLabel}>Time under tension</Text>
              <Text
                style={[
                  styles.deltaValue,
                  {
                    color:
                      session.tensionMs >= previous.tensionMs ? colors.release : colors.textDim,
                  },
                ]}
              >
                {delta(session.tensionMs - previous.tensionMs)}
              </Text>
            </View>
            <View style={styles.deltaRow}>
              <Text style={styles.deltaLabel}>Difficulty rating</Text>
              <Text
                style={[
                  styles.deltaValue,
                  {
                    color: session.rating <= previous.rating ? colors.release : colors.textDim,
                  },
                ]}
              >
                {signed(session.rating - previous.rating)}
              </Text>
            </View>
          </Card>
        )}

        <Label style={styles.blocksLabel}>Blocks</Label>
        <Card>
          {session.blocks.map((block, i) => (
            <View
              key={`${block.order}-${i}`}
              style={[styles.blockRow, i < session.blocks.length - 1 && styles.blockDivider]}
            >
              <Text style={styles.blockOrder}>{i + 1}</Text>
              <View style={styles.blockMain}>
                <Text style={styles.blockName}>{block.name}</Text>
                <Text style={styles.blockTarget}>
                  {block.reps} × {block.holdSec}s
                </Text>
              </View>
              <Text style={styles.blockTension}>
                {/* A release block has no contraction to report, so the useful
                    number is how long you were in it. */}
                {isRelease
                  ? tension(block.reps * block.holdSec * 2 * 1000)
                  : tension(block.tensionMs)}
              </Text>
            </View>
          ))}
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <Button title="Done" onPress={onDone} tone="primary" />
      </View>
    </Screen>
  );
}

function Stat({ label, value, accent = colors.text }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: accent }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function signed(diff) {
  if (diff === 0) return 'same';
  return `${diff < 0 ? '−' : '+'}${Math.abs(diff)}`;
}

function compareRating(current, prev) {
  const diff = current - prev;
  if (diff === 0) return `Same effort as last time (${prev}/10).`;
  if (diff < 0) return `Easier than last time — you rated that one ${prev}/10.`;
  return `Harder than last time — you rated that one ${prev}/10.`;
}

const styles = StyleSheet.create({
  // Extra bottom padding clears the fixed footer button, which would otherwise
  // sit on top of the last block row.
  content: { padding: space(3), paddingBottom: space(12) },
  title: { ...type.title, color: colors.text, marginTop: space(1) },
  subtitle: { ...type.body, color: colors.textDim, marginTop: space(0.75) },
  ratingCard: { marginTop: space(3), padding: space(2.5) },
  ratingRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: space(1) },
  ratingValue: { fontSize: 72, fontWeight: '800', color: colors.release, letterSpacing: -3 },
  ratingOf: { ...type.heading, color: colors.textFaint, marginLeft: space(1) },
  ratingCompare: { ...type.body, color: colors.textDim, marginTop: space(1), lineHeight: 23 },
  stats: { flexDirection: 'row', gap: space(1.5), marginTop: space(2) },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: space(2),
    alignItems: 'center',
  },
  statValue: { ...type.heading, fontVariant: ['tabular-nums'] },
  statLabel: {
    fontSize: 11,
    color: colors.textFaint,
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
    textAlign: 'center',
  },
  deltaCard: { marginTop: space(2), padding: space(2.5) },
  deltaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: space(1.5),
  },
  deltaLabel: { ...type.body, color: colors.textDim },
  deltaValue: { ...type.mono, fontSize: 18 },
  blocksLabel: { marginTop: space(3), marginBottom: space(1) },
  blockRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: space(1.25) },
  blockDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  blockOrder: { ...type.mono, color: colors.textFaint, width: 24 },
  blockMain: { flex: 1 },
  blockName: { ...type.body, color: colors.text, fontWeight: '600' },
  blockTarget: { fontSize: 13, color: colors.textFaint, marginTop: 1 },
  blockTension: { ...type.mono, fontSize: 17, color: colors.release },
  footer: { paddingHorizontal: space(3), paddingBottom: space(3), paddingTop: space(1) },
});
