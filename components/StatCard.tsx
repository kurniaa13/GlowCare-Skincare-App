import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadow } from '@/styles';

interface StatCardProps {
  label: string;
  value: string | number;
}

// Kartu kecil untuk menampilkan satu angka ringkasan.
export const StatCard: React.FC<StatCardProps> = ({ label, value }) => (
  <View style={styles.card}>
    <Text style={styles.value}>{value}</Text>
    <Text style={styles.label}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.rose200,
    ...shadow.soft,
  },
  value: { fontSize: 18, fontWeight: '800', color: colors.primaryDark },
  label: { fontSize: 10, color: colors.primaryDark, marginTop: 2, textAlign: 'center' },
});
