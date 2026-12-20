// ============================================================================
// Route /push - Modul 6: Push Jarak Jauh & Layar Token (GlowSpa Care)
// 1.1 IMPORT SECTION
// 1.2 EXPORT DEFAULT FUNCTION
//     2.1 State  (expoPushToken, loading, status, sending)
//     2.2 Handler (daftar token, salin token, kirim tes push via HTTP POST)
//     2.3 Render
// 1.3 STYLESHEET SECTION
// ============================================================================

// 1.1 IMPORT SECTION
import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { PageButton } from '@/components/PageButton';
import { notify } from '@/lib/notify';
import {
  getProjectId,
  isNotificationSupported,
  registerForPushNotificationsAsync,
  sendPushViaExpoApi,
} from '@/lib/notificationService';
import { getSkincareProducts } from '@/services/productService';
import { colors, radius, shadow } from '@/styles';

type Status = 'idle' | 'loading' | 'registered' | 'failed';

const STATUS_LABEL: Record<Status, string> = {
  idle: 'Belum terdaftar',
  loading: 'Mendaftarkan perangkat...',
  registered: 'Terdaftar ✓',
  failed: 'Gagal / izin ditolak',
};

// Skenario uji routing (Codelab 3): payload data.screen berbeda-beda
type TestScenario = { label: string; title: string; body: string; data: Record<string, unknown> };

// 1.2 EXPORT DEFAULT FUNCTION
export default function PushTokenScreen() {
  // 2.1 STATE
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [sending, setSending] = useState<string | null>(null);
  const [sampleProductId, setSampleProductId] = useState<string>('');

  useEffect(() => {
    // Ambil satu id produk skincare asli untuk contoh deep link ke /product/[id]
    getSkincareProducts()
      .then((list) => setSampleProductId(list[0]?.id ?? ''))
      .catch(() => setSampleProductId(''));
  }, []);

  const scenarios: TestScenario[] = [
    {
      label: '📅 Ke Jadwal Perawatan',
      title: 'Treatment hari ini menunggu! 💆',
      body: 'Facial hydrating jam 16.00 — jangan lupa dicentang setelah selesai.',
      data: { screen: '/modul4-missions' },
    },
    {
      label: '🧴 Ke Detail Produk',
      title: 'Flash Sale Serum 50%! 🔥',
      body: 'Produk favoritmu sedang diskon. Ketuk untuk lihat detail.',
      data: { screen: '/product/[id]', productId: sampleProductId, discountCode: 'GLOW50' },
    },
    {
      label: '📍 Ke Outlet Terdekat',
      title: 'Outlet GlowSpa baru dibuka 📍',
      body: 'Cek outlet terdekat dari lokasimu sekarang.',
      data: { screen: '/location' },
    },
    {
      label: '❓ Tujuan tidak dikenal',
      title: 'Pesan dari GlowSpa',
      body: 'Payload ini sengaja tidak valid → harus kembali ke Home.',
      data: { screen: '/halaman-tidak-ada' },
    },
  ];

  // 2.2 HANDLERS
  const handleRegister = async () => {
    setStatus('loading');
    const token = await registerForPushNotificationsAsync();
    if (token) {
      setExpoPushToken(token);
      setStatus('registered');
    } else {
      setStatus('failed');
    }
  };

  const handleCopy = async () => {
    if (!expoPushToken) return;
    await Clipboard.setStringAsync(expoPushToken);
    notify('Token disalin 📋', 'Tempel di https://expo.dev/notifications untuk uji kirim.');
  };

  const handleSendTest = async (scenario: TestScenario) => {
    if (!expoPushToken) {
      notify('Token belum ada', 'Tekan "Daftarkan Perangkat" terlebih dahulu.');
      return;
    }
    setSending(scenario.label);
    try {
      await sendPushViaExpoApi(expoPushToken, scenario.title, scenario.body, scenario.data);
      notify('Terkirim 🚀', 'Minimalkan atau tutup aplikasi, lalu ketuk notifikasinya untuk menguji routing.');
    } catch (error: any) {
      notify('Gagal mengirim', error?.message ?? 'Periksa koneksi internet.');
    } finally {
      setSending(null);
    }
  };

  const projectId = getProjectId();

  // 2.3 RENDER
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Push Notification 🔔</Text>
      <Text style={styles.subtitle}>
        Daftarkan perangkat untuk menerima promo & pengingat treatment langsung dari server GlowSpa.
      </Text>

      {!isNotificationSupported && (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>Push tidak tersedia di web. Jalankan di perangkat fisik.</Text>
        </View>
      )}

      <View style={styles.card}>
        <View style={styles.statusRow}>
          <Text style={styles.cardTitle}>Status</Text>
          <View style={[styles.pill, status === 'registered' ? styles.pillOk : status === 'failed' ? styles.pillFail : null]}>
            <Text style={styles.pillText}>{STATUS_LABEL[status]}</Text>
          </View>
        </View>
        <Text style={styles.meta}>projectId: {projectId ?? 'belum diatur (jalankan eas init)'}</Text>

        <View style={styles.tokenBox}>
          {status === 'loading' ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text selectable style={styles.tokenText}>
              {expoPushToken ?? 'ExponentPushToken[...] akan muncul di sini'}
            </Text>
          )}
        </View>

        <PageButton
          title={expoPushToken ? '🔄 Daftarkan Ulang' : '📲 Daftarkan Perangkat'}
          onPress={handleRegister}
          disabled={status === 'loading'}
        />
        <PageButton title="📋 Salin Token" variant="outline" onPress={handleCopy} disabled={!expoPushToken} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Uji Kirim (HTTP POST ke Expo Push API)</Text>
        <Text style={styles.meta}>
          Mensimulasikan backend: POST https://exp.host/--/api/v2/push/send. Setelah terkirim, coba ketuk notifikasinya saat
          aplikasi di latar depan, latar belakang, dan saat ditutup (cold start).
        </Text>
        {scenarios.map((s) => (
          <PageButton
            key={s.label}
            title={sending === s.label ? 'Mengirim...' : s.label}
            variant="outline"
            onPress={() => handleSendTest(s)}
            disabled={!expoPushToken || sending !== null}
          />
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Uji Manual via expo.dev/notifications</Text>
        <Text style={styles.meta}>Contoh isi form:</Text>
        <Text selectable style={styles.code}>
          {`Judul : Diskon Spesial 99%!
Isi   : Halo! Ini adalah notifikasi jarak jauh pertama yang berhasil dikirim dari cloud.
Data  : {"orderId": "ORD-771", "discount": 99, "screen": "/modul4-missions"}`}
        </Text>
      </View>
    </ScrollView>
  );
}

// 1.3 STYLESHEET SECTION
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.rose50 },
  content: { padding: 18, paddingBottom: 40, gap: 14 },
  title: { fontSize: 22, fontWeight: '800', color: colors.primaryDark },
  subtitle: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  warnBox: { backgroundColor: colors.dangerBg, borderRadius: radius.md, padding: 12 },
  warnText: { color: colors.dangerText, fontSize: 12, fontWeight: '600' },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.rose200,
    padding: 16,
    gap: 10,
    ...shadow.card,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.primaryDark },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pill: { backgroundColor: colors.rose100, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  pillOk: { backgroundColor: colors.successBg },
  pillFail: { backgroundColor: colors.dangerBg },
  pillText: { fontSize: 11, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  tokenBox: {
    minHeight: 56,
    justifyContent: 'center',
    backgroundColor: colors.rose50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.rose300,
    padding: 12,
  },
  tokenText: { fontSize: 12, fontFamily: 'monospace', color: colors.primaryDeep },
  code: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: colors.text,
    backgroundColor: colors.goldSoft,
    borderRadius: radius.md,
    padding: 10,
    lineHeight: 17,
  },
});
