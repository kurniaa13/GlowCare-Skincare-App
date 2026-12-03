// Route /modul4-cloud: Codelab 2 Modul 4 (Cloud Bridge & Supabase Health Check).
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase, testCloudBridge } from '@/lib/supabase';
import { colors, radius, shadow } from '@/styles';

interface CloudStatus {
  loading: boolean;
  message: string | null;
  success: boolean | null;
}

export default function CloudHealthScreen() {
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>({ loading: false, message: null, success: null });

  const checkConnection = async () => {
    setCloudStatus({ loading: true, message: null, success: null });
    const result = await testCloudBridge();
    setCloudStatus({
      loading: false,
      message: result
        ? 'Terhubung ke database PostgreSQL Supabase!'
        : 'Gagal terhubung ke Supabase. Periksa URL di file .env.',
      success: result,
    });
  };

  useEffect(() => {
    checkConnection();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.cardWrapper}>
          <View style={styles.cloudCard}>
            <Text style={styles.icon}>☁️</Text>
            <Text style={styles.sectionHeader}>CODELAB 2 · CLOUD BRIDGE</Text>
            <Text style={styles.cardTitle}>Cek Koneksi Supabase</Text>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>TARGET URL</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {(supabase as any)?.supabaseUrl || 'Missing .env configuration'}
              </Text>
            </View>

            <TouchableOpacity style={styles.checkBtn} onPress={checkConnection} disabled={cloudStatus.loading} activeOpacity={0.85}>
              {cloudStatus.loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.checkBtnText}>Tes Koneksi Cloud</Text>
              )}
            </TouchableOpacity>

            {cloudStatus.message && (
              <View style={[styles.statusBox, cloudStatus.success ? styles.statusSuccess : styles.statusError]}>
                <Text style={[styles.statusText, cloudStatus.success ? styles.textSuccess : styles.textError]}>
                  {cloudStatus.success ? '✅ ' : '⚠️ '}
                  {cloudStatus.message}
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.rose50 },
  scrollContent: { padding: 20, justifyContent: 'center', flexGrow: 1 },
  cardWrapper: { maxWidth: 480, width: '100%', alignSelf: 'center' },
  icon: { fontSize: 38, textAlign: 'center' },
  sectionHeader: { color: colors.primaryDeep, fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginTop: 6, marginBottom: 6, textAlign: 'center' },
  cloudCard: { padding: 22, backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, ...shadow.card },
  cardTitle: { color: colors.primaryDark, fontSize: 21, fontWeight: '800', marginBottom: 16, textAlign: 'center' },
  infoRow: { backgroundColor: colors.rose50, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.rose200, marginBottom: 14 },
  infoLabel: { color: colors.primaryDeep, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 4 },
  infoValue: { color: colors.text, fontSize: 13, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  checkBtn: { backgroundColor: colors.primary, paddingVertical: 14, borderRadius: radius.pill, alignItems: 'center' },
  checkBtnText: { color: colors.white, fontWeight: '800', fontSize: 14 },
  statusBox: { marginTop: 14, padding: 14, borderRadius: radius.md, borderWidth: 1 },
  statusSuccess: { backgroundColor: colors.successBg, borderColor: '#86EFAC' },
  statusError: { backgroundColor: colors.dangerBg, borderColor: '#FCA5A5' },
  statusText: { fontSize: 13, fontWeight: '700', textAlign: 'center', lineHeight: 18 },
  textSuccess: { color: colors.successText },
  textError: { color: colors.dangerText },
});
