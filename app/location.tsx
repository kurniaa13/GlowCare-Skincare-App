// ============================================================================
// TABLE OF CONTENTS
// 1.1 IMPORT SECTION
// 1.2 EXPORT DEFAULT FUNCTION
//     2.1 State Declaration        (location, loading)
//     2.2 Function Declaration     (getLocation)
//     2.3 Main Render Section
//         3.1 Main View Component
//             4.1 Title
//             4.2 Button "Ambil Lokasi"
//             4.3 Informasi Lokasi (latitude, longitude, accuracy) + outlet terdekat
// 1.3 STYLESHEET SECTION
// ============================================================================

// 1.1 IMPORT SECTION
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import * as Location from 'expo-location';
import { notify } from '@/lib/notify';
import { sortOutletsByDistance } from '@/utils/geo';
import { colors, radius, shadow } from '@/styles';

// 1.2 EXPORT DEFAULT FUNCTION
export default function LocationScreen() {
  // 2.1 STATE DECLARATION
  // Awalnya null: lokasi baru ada setelah tombol ditekan dan izin diberikan.
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [loading, setLoading] = useState(false);

  // 2.2 FUNCTION DECLARATION
  const getLocation = async () => {
    if (loading) return; // cegah tekan berulang saat proses berjalan
    setLoading(true);
    try {
      // (1) Minta izin lokasi saat aplikasi digunakan (foreground).
      //     Promise<LocationPermissionResponse> -> kita ambil property "status" (object destructuring).
      const { status } = await Location.requestForegroundPermissionsAsync();

      // (2) Periksa status izin (PermissionStatus: 'granted' | 'denied' | 'undetermined').
      if (status !== 'granted') {
        notify('Izin ditolak', 'Aplikasi memerlukan izin lokasi untuk mencari outlet GlowSpa terdekat.');
        return;
      }

      // (3) Izin diberikan -> ambil posisi saat ini, simpan ke state.
      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);
    } catch (error: any) {
      // Misalnya GPS/Location Services dimatikan di perangkat.
      notify('Gagal mengambil lokasi', error?.message ?? 'Pastikan GPS aktif lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  // Outlet terdekat dihitung dari coords (hanya jika location sudah ada).
  const ranked = location
    ? sortOutletsByDistance(location.coords.latitude, location.coords.longitude)
    : [];
  const nearest = ranked[0];

  // 2.3 MAIN RENDER SECTION
  return (
    // 3.1 MAIN VIEW COMPONENT
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 4.1 TITLE */}
      <Text style={styles.icon}>📍</Text>
      <Text style={styles.title}>Outlet GlowSpa Terdekat</Text>
      <Text style={styles.subtitle}>
        Ambil lokasimu, lalu kami hitung outlet GlowSpa Care yang paling dekat.
      </Text>

      {/* 4.2 BUTTON */}
      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={getLocation}
        disabled={loading}
        activeOpacity={0.85}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={styles.buttonText}>Ambil Lokasi</Text>
        )}
      </TouchableOpacity>

      {/* 4.3 INFORMASI LOKASI: conditional rendering karena location bisa null */}
      {location && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Lokasimu saat ini</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Latitude</Text>
            <Text style={styles.value}>{location.coords.latitude.toFixed(6)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Longitude</Text>
            <Text style={styles.value}>{location.coords.longitude.toFixed(6)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Accuracy</Text>
            <Text style={styles.value}>
              {location.coords.accuracy != null ? `${location.coords.accuracy.toFixed(1)} m` : '-'}
            </Text>
          </View>
        </View>
      )}

      {nearest && (
        <View style={[styles.card, styles.nearestCard]}>
          <Text style={styles.nearestLabel}>OUTLET TERDEKAT</Text>
          <Text style={styles.nearestName}>{nearest.outlet.name}</Text>
          <Text style={styles.nearestDistance}>± {nearest.km.toFixed(1)} km dari lokasimu</Text>

          <Text style={styles.listTitle}>Semua outlet</Text>
          {ranked.map(({ outlet, km }) => (
            <View key={outlet.id} style={styles.row}>
              <Text style={styles.label}>{outlet.city}</Text>
              <Text style={styles.value}>{km.toFixed(1)} km</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

// 1.3 STYLESHEET SECTION
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.rose50 },
  content: { padding: 20, alignItems: 'center', maxWidth: 480, width: '100%', alignSelf: 'center' },
  icon: { fontSize: 44, marginTop: 6 },
  title: { fontSize: 22, fontWeight: '800', color: colors.primaryDark, marginTop: 6, textAlign: 'center' },
  subtitle: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 4, marginBottom: 18, lineHeight: 19 },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    minWidth: 200,
    boxShadow: '0 6px 14px rgba(190, 18, 60, 0.28)',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: colors.white, fontWeight: '800', fontSize: 14 },
  card: {
    width: '100%',
    marginTop: 18,
    padding: 16,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
    ...shadow.card,
  },
  cardTitle: { fontSize: 13, fontWeight: '800', color: colors.primaryDeep, marginBottom: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  label: { fontSize: 13, color: colors.muted },
  value: { fontSize: 13, fontWeight: '700', color: colors.text },
  nearestCard: { backgroundColor: colors.goldSoft, borderColor: '#F1E2B5' },
  nearestLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1, color: '#7A5C14' },
  nearestName: { fontSize: 18, fontWeight: '800', color: colors.primaryDark },
  nearestDistance: { fontSize: 13, color: colors.text, marginBottom: 6 },
  listTitle: { fontSize: 12, fontWeight: '800', color: '#7A5C14', marginTop: 6 },
});
