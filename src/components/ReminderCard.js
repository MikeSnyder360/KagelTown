import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatTime, isSupported, reminderTimes } from '../notifications';
import { colors, radius, space, type } from '../theme';
import { Card, Label } from './ui';

const MINUTE_STEP = 5;

/**
 * A plain stepper rather than the native date-time picker: this is set once and
 * rarely touched, and a stepper avoids a native dependency plus the imperative
 * Android / declarative iOS split the community picker has.
 */
export default function ReminderCard({ settings, onChange, permissionDenied }) {
  const { reminderEnabled, reminderHour, reminderMinute } = settings;
  const times = reminderTimes(settings);

  const shift = (patch) => onChange(patch);

  const stepHour = (delta) => shift({ reminderHour: (reminderHour + delta + 24) % 24 });

  const stepMinute = (delta) => {
    const total = reminderHour * 60 + reminderMinute + delta * MINUTE_STEP;
    const wrapped = (total + 24 * 60) % (24 * 60);
    shift({
      reminderHour: Math.floor(wrapped / 60),
      reminderMinute: wrapped % 60,
    });
  };

  return (
    <Card style={styles.card}>
      <View style={styles.headRow}>
        <View style={styles.headText}>
          <Label>Session reminder</Label>
          <Text style={styles.days}>
            Every day · {times.map((t) => formatTime(t.hour, t.minute)).join(' and ')}
          </Text>
        </View>
        <Pressable
          onPress={() => shift({ reminderEnabled: !reminderEnabled })}
          style={[styles.switch, reminderEnabled && styles.switchOn]}
          accessibilityRole="switch"
          accessibilityState={{ checked: reminderEnabled }}
          accessibilityLabel="Session reminder"
        >
          <Text style={[styles.switchText, reminderEnabled && styles.switchTextOn]}>
            {reminderEnabled ? 'On' : 'Off'}
          </Text>
        </Pressable>
      </View>

      <View style={[styles.timeRow, !reminderEnabled && styles.dimmed]}>
        <Stepper
          label="Hour"
          onUp={() => stepHour(1)}
          onDown={() => stepHour(-1)}
          disabled={!reminderEnabled}
        />
        <Text style={styles.time}>{formatTime(reminderHour, reminderMinute)}</Text>
        <Stepper
          label="Minute"
          onUp={() => stepMinute(1)}
          onDown={() => stepMinute(-1)}
          disabled={!reminderEnabled}
        />
      </View>

      {/* The schedule is shown even where it can't be delivered — it's the
          setting's actual value, and hiding it would make the control look
          broken rather than unavailable. */}
      <Text style={styles.footnote}>
        {!isSupported()
          ? "Reminders need the iOS or Android app — nothing will fire in the browser preview, but this is the schedule that would."
          : permissionDenied
            ? 'Notifications are blocked for this app — enable them in system settings.'
            : `Your level asks for ${times.length} a day, so that many fire${
                times.length > 1 ? ', spaced eight hours apart' : ''
              }. The alert itself says nothing specific.`}
      </Text>
    </Card>
  );
}

function Stepper({ label, onUp, onDown, disabled }) {
  return (
    <View style={styles.stepper}>
      <Pressable
        onPress={onUp}
        disabled={disabled}
        style={({ pressed }) => [styles.stepBtn, pressed && styles.stepPressed]}
        accessibilityRole="button"
        accessibilityLabel={`${label} up`}
      >
        <Text style={styles.stepText}>+</Text>
      </Pressable>
      <Text style={styles.stepLabel}>{label}</Text>
      <Pressable
        onPress={onDown}
        disabled={disabled}
        style={({ pressed }) => [styles.stepBtn, pressed && styles.stepPressed]}
        accessibilityRole="button"
        accessibilityLabel={`${label} down`}
      >
        <Text style={styles.stepText}>−</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: space(2), padding: space(2.5) },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headText: { flex: 1, paddingRight: space(1.5) },
  days: { ...type.body, color: colors.textDim, marginTop: space(0.75) },
  unsupported: { ...type.body, color: colors.textFaint, marginTop: space(1), lineHeight: 22 },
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
  switchTextOn: { color: '#04211E' },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space(2),
  },
  dimmed: { opacity: 0.4 },
  time: {
    fontSize: 38,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  stepper: { alignItems: 'center' },
  stepBtn: {
    width: 52,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPressed: { opacity: 0.6 },
  stepText: { fontSize: 22, fontWeight: '800', color: colors.text, lineHeight: 26 },
  stepLabel: {
    fontSize: 11,
    color: colors.textFaint,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginVertical: 5,
  },
  footnote: { fontSize: 13, color: colors.textFaint, marginTop: space(2), lineHeight: 19 },
});
