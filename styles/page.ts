import { StyleSheet } from 'react-native';
import { colors, radius, shadow } from './theme';

// External styling (Modul 2): style layar-layar baru dipisah dari file screen.
// Warna mengikuti palet GlowSpa Care (lihat styles/theme.ts).
export const pageStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.rose50,
  },
  content: {
    padding: 18,
    paddingBottom: 32,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  subtitle: {
    fontSize: 12,
    color: colors.primaryDeep,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: 22,
    marginBottom: 10,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.soft,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 21,
    color: colors.text,
  },
  mutedText: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
  },
});
