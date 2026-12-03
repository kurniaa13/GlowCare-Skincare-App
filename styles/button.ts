import { StyleSheet } from 'react-native';
import { colors, radius } from './theme';

// External styling (Modul 2): style tombol dipakai bersama oleh PageButton.
export const buttonStyles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primary,
    boxShadow: '0 4px 10px rgba(190, 18, 60, 0.25)',
  },
  buttonOutline: {
    backgroundColor: colors.white,
    borderColor: colors.rose300,
    boxShadow: 'none',
  },
  buttonDisabled: {
    backgroundColor: '#D1D5DB',
    borderColor: '#D1D5DB',
    boxShadow: 'none',
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  text: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  textOutline: {
    color: colors.primary,
  },
});
