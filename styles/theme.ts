// Design token GlowSpa Care: warna, radius, dan bayangan dipakai bersama semua layar.
export const colors = {
  primary: '#E88DAA',
  primaryDark: '#C65F83',
  primaryDeep: '#C65F83',
  rose50: '#FFF0F4',
  rose100: '#FCE4EC',
  rose200: '#F1DCE4',
  rose300: '#F8D5E0',
  cream: '#FFF0F4',
  gold: '#D9A0B2',
  goldSoft: '#FCEAF0',
  white: '#FFFFFF',
  text: '#49343D',
  muted: '#927985',
  line: '#F1DCE4',
  successBg: '#E7F3ED',
  successText: '#5C9878',
  dangerBg: '#FBE9EC',
  dangerText: '#CB6475',
} as const;

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

export const shadow = {
  soft: { boxShadow: '0 4px 14px rgba(198, 95, 131, 0.08)' },
  card: { boxShadow: '0 6px 20px rgba(198, 95, 131, 0.10)' },
} as const;
