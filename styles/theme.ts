// Design token GlowSpa Care: warna, radius, dan bayangan dipakai bersama semua layar.
export const colors = {
  primary: '#BE123C',
  primaryDark: '#881337',
  primaryDeep: '#9F1239',
  rose50: '#FFF1F2',
  rose100: '#FFE4E6',
  rose200: '#FECDD3',
  rose300: '#FDA4AF',
  cream: '#FFFBF7',
  gold: '#C9A24D',
  goldSoft: '#FBF3DC',
  white: '#FFFFFF',
  text: '#1F2937',
  muted: '#6B7280',
  line: '#F3E8EA',
  successBg: '#DCFCE7',
  successText: '#15803D',
  dangerBg: '#FEE2E2',
  dangerText: '#B91C1C',
} as const;

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

export const shadow = {
  soft: { boxShadow: '0 4px 14px rgba(190, 18, 60, 0.08)' },
  card: { boxShadow: '0 6px 20px rgba(136, 19, 55, 0.10)' },
} as const;
