// Kegels are a daily habit, not a weekly program — so where the HIIT app had a
// schedule of which day does what, this has "have you done today's yet" and a
// streak. Both are derived from history; nothing extra is stored.

/** Local YYYY-MM-DD. Deliberately not UTC — a 11pm session belongs to that day. */
export function dayStamp(iso) {
  const d = iso ? new Date(iso) : new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function countToday(history, today = dayStamp()) {
  return history.filter((s) => dayStamp(s.startedAt) === today).length;
}

/**
 * Consecutive days with at least one session, counting back from today. A gap of
 * one day is forgiving in one direction only: if you haven't trained yet today
 * the streak still stands on yesterday's session, and only breaks once a whole
 * day passes empty.
 */
export function streakDays(history) {
  if (history.length === 0) return 0;

  const days = new Set(history.map((s) => dayStamp(s.startedAt)));
  const cursor = new Date();

  // Today not done yet doesn't break it — start counting from yesterday instead.
  if (!days.has(dayStamp(cursor.toISOString()))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(dayStamp(cursor.toISOString()))) return 0;
  }

  let streak = 0;
  while (days.has(dayStamp(cursor.toISOString()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Total contraction time across every saved session. */
export function lifetimeTensionMs(history) {
  return history.reduce((sum, s) => sum + (s.tensionMs ?? 0), 0);
}
