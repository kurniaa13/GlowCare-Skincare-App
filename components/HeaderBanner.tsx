import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, shadow } from '@/styles';

export const HeaderBanner: React.FC = () => {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoEmoji}>🌸</Text>
        </View>
        <View style={styles.brandText}>
          <Text style={styles.storeName}>GlowSpa Care</Text>
          <Text style={styles.subTitle}>Skincare & Spa Treatment</Text>
        </View>
      </View>

      <View style={styles.bannerCard}>
        <View style={styles.circleBig} />
        <View style={styles.circleSmall} />
        <View style={styles.bannerTagPill}>
          <Text style={styles.bannerTag}>PROMO SPESIAL</Text>
        </View>
        <Text style={styles.bannerTitle}>Diskon Hingga 30%</Text>
        <Text style={styles.bannerDesc}>Khusus pembelian produk Glowing Serum hari ini!</Text>
      </View>

      <View style={styles.perkRow}>
        {['✨ Skincare', '💆 Spa', '🎁 Promo'].map((perk) => (
          <View key={perk} style={styles.perkChip}>
            <Text style={styles.perkText}>{perk}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  logoCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.rose200,
    ...shadow.soft,
  },
  logoEmoji: { fontSize: 24 },
  brandText: { flex: 1 },
  storeName: { fontSize: 22, fontWeight: '800', color: colors.primaryDark, letterSpacing: 0.3 },
  subTitle: { fontSize: 12, color: colors.primaryDeep, marginTop: 1 },
  bannerCard: {
    backgroundColor: colors.primaryDeep,
    borderRadius: radius.lg,
    padding: 20,
    overflow: 'hidden',
    ...shadow.card,
  },
  circleBig: {
    position: 'absolute',
    right: -30,
    top: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
  },
  circleSmall: {
    position: 'absolute',
    right: 50,
    bottom: -35,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(201, 162, 77, 0.30)',
  },
  bannerTagPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.goldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  bannerTag: { fontSize: 10, fontWeight: '800', color: '#8A6A1F', letterSpacing: 1 },
  bannerTitle: { fontSize: 24, fontWeight: '800', color: colors.white, marginTop: 10 },
  bannerDesc: { fontSize: 12, color: colors.rose100, marginTop: 4, maxWidth: '75%' },
  perkRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  perkChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.rose200,
  },
  perkText: { fontSize: 11, fontWeight: '700', color: colors.primaryDeep },
});
