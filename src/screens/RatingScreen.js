import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Label, Screen } from '../components/ui';
import { colors, radius, space, type } from '../theme';

const SCALE = Array.from({ length: 10 }, (_, i) => i + 1);

const SCALES = {
  effort: {
    prompt:
      "Rate the effort 1 to 10. This is the number worth watching — the same routine getting easier is the whole point, and it's the only signal for when to move up a level.",
    descriptions: {
      1: 'Barely registered',
      2: 'Very easy',
      3: 'Easy',
      4: 'Comfortable',
      5: 'Moderate',
      6: 'Working',
      7: 'Hard — holds slipping',
      8: 'Very hard',
      9: 'Could not hold the last reps',
      10: 'Everything I had',
    },
  },
  // Down-training is graded on what's left, not on what it cost. Rating a
  // relaxation session for "effort" would reward trying hard at it, which is
  // precisely the habit these moves exist to break.
  tension: {
    prompt:
      'Rate what you can still feel, 1 to 10. Tracked separately from the strength work — this one you want going down.',
    descriptions: {
      1: 'Completely settled',
      2: 'Very loose',
      3: 'Loose',
      4: 'Mostly eased',
      5: 'Some tension left',
      6: 'Still tight',
      7: 'Tight',
      8: 'Very tight',
      9: 'Painful',
      10: 'No relief at all',
    },
  },
};

export default function RatingScreen({
  onSubmit,
  title = 'How hard was that?',
  scale = 'effort',
}) {
  const [rating, setRating] = useState(null);
  const { prompt, descriptions } = SCALES[scale] ?? SCALES.effort;

  return (
    <Screen>
      <View style={styles.content}>
        <Label color={colors.release}>Session complete</Label>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{prompt}</Text>

        <View style={styles.grid}>
          {SCALE.map((n) => {
            const selected = rating === n;
            return (
              <Pressable
                key={n}
                onPress={() => setRating(n)}
                style={[styles.cell, selected && styles.cellSelected]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${n} — ${descriptions[n]}`}
              >
                <Text style={[styles.cellText, selected && styles.cellTextSelected]}>{n}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.description}>
          {rating ? descriptions[rating] : 'Pick a number to continue'}
        </Text>
      </View>

      <View style={styles.footer}>
        <Button
          title="Save session"
          onPress={() => onSubmit(rating)}
          disabled={rating === null}
          tone="primary"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: space(3) },
  title: { ...type.title, color: colors.text, marginTop: space(1) },
  subtitle: {
    ...type.body,
    color: colors.textDim,
    marginTop: space(1.5),
    lineHeight: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space(1),
    marginTop: space(4),
  },
  cell: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellSelected: { backgroundColor: colors.release, borderColor: colors.release },
  cellText: { fontSize: 22, fontWeight: '800', color: colors.textDim },
  cellTextSelected: { color: '#04211E' },
  description: {
    ...type.heading,
    color: colors.text,
    marginTop: space(3),
    minHeight: 28,
  },
  footer: { paddingHorizontal: space(3), paddingBottom: space(3) },
});
