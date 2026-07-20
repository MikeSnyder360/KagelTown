/** mm:ss — the default for anything the user reads mid-session. */
export function clock(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Ceiling seconds — a countdown should show "1" for the whole final second. */
export function countdown(ms) {
  return String(Math.max(0, Math.ceil(ms / 1000)));
}

/** Time under tension, the metric worth watching. "1:24" or "48s". */
export function tension(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  if (total < 60) return `${total}s`;
  return clock(ms);
}

/** Signed delta against a previous session, e.g. "−12s" / "+8s". */
export function delta(ms) {
  const sign = ms < 0 ? '−' : '+';
  return `${sign}${Math.round(Math.abs(ms) / 1000)}s`;
}

export function shortDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function weekdayName(iso) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'long' });
}

export function timeOfDay(iso) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
