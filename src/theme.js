// Calm and dark, but with the same oversized type as a gym app — this gets read
// at a desk, on a train, or with the phone face-up on a table, often out of the
// corner of an eye. The two phase colours have to be distinguishable at a glance
// and from across a room.

export const colors = {
  bg: '#0A0B14',
  surface: '#151726',
  surfaceHigh: '#1F2236',
  border: '#2E3350',

  text: '#F3F4FA',
  textDim: '#9AA0BF',
  textFaint: '#626A8C',

  squeeze: '#F2557B', // contract — warm, "do something"
  release: '#4FD1C5', // relax — cool, "let go"
  lift: '#E8A13C', // glute bridge — deliberately not the squeeze colour
  rest: '#6F8BFF', // between blocks
  danger: '#E05A4A', // quit / delete
  accent: '#A78BFA',
};

export const space = (n) => n * 8;

export const radius = {
  sm: 8,
  md: 14,
  lg: 22,
  pill: 999,
};

export const type = {
  display: { fontSize: 56, fontWeight: '800', letterSpacing: -1.5 },
  timer: { fontSize: 82, fontWeight: '700', letterSpacing: -3, fontVariant: ['tabular-nums'] },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -0.5 },
  heading: { fontSize: 21, fontWeight: '700' },
  body: { fontSize: 16, fontWeight: '500' },
  label: { fontSize: 13, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase' },
  mono: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
};
