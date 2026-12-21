// ============================================================================
// Route /local - Modul 6: Notifikasi Lokal & Terjadwal (GlowSpa Care)
// 1.1 IMPORT SECTION
// 1.2 EXPORT DEFAULT FUNCTION
//     2.1 State  (lastScheduledId, maskSessionId, dailyHour/Minute, scheduled list)
//     2.2 Handler (instan, 5 detik, Codelab 1 harian, Codelab 2 batal misi, hapus semua)
//     2.3 Render
// 1.3 STYLESHEET SECTION
// ============================================================================

// 1.1 IMPORT SECTION
import React, { useCallback, useState } from 'react';
import { ScrollView, View, Text, TextInput, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { PageButton } from '@/components/PageButton';
import { notify } from '@/lib/notify';
import {
  clearAllReminders,
  completeMissionAndCancelAlert,
  isNotificationSupported,
  scheduleDailySkincareReminder,
  scheduleFiveSecondNotification,
  scheduleMaskSessionReminder,
  sendInstantNotification,
} from '@/lib/notificationService';
import { colors, radius, shadow } from '@/styles';

type ScheduledItem = { id: string; title: string; trigger: string };

function describeTrigger(trigger: Notifications.NotificationTrigger | null): string {
  const t = trigger as any;
  if (!t) return 'Langsung';
  if (t.type === 'daily') return `Harian ${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`;
  if (t.type === 'timeInterval') return `Setiap/sekali ${t.seconds} detik${t.repeats ? ' (berulang)' : ''}`;
  return String(t.type ?? 'Terjadwal');
}

// 1.2 EXPORT DEFAULT FUNCTION
export default function LocalNotificationScreen() {
  // 2.1 STATE
  const [lastScheduledId, setLastScheduledId] = useState<string | null>(null);
  const [maskSessionId, setMaskSessionId] = useState<string | null>(null); // Codelab 2: simpan ID!
  const [dailyHour, setDailyHour] = useState('21');
  const [dailyMinute, setDailyMinute] = useState('00');
  const [scheduled, setScheduled] = useState<ScheduledItem[]>([]);

  const refreshScheduled = useCallback(async () => {
    if (!isNotificationSupported) return;
    const list = await Notifications.getAllScheduledNotificationsAsync();
    setScheduled(
      list.map((n) => ({
        id: n.identifier,
        title: n.content.title ?? '(tanpa judul)',
        trigger: describeTrigger(n.trigger),
      }))
    );
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshScheduled();
    }, [refreshScheduled])
  );

  // 2.2 HANDLERS
  const handleInstant = async () => {
    const id = await sendInstantNotification();
    if (id) setLastScheduledId(id);
  };

  const handleFiveSeconds = async () => {
    const id = await scheduleFiveSecondNotification();
    if (id) {
      setLastScheduledId(id);
      refreshScheduled();
    }
  };

  // CODELAB 1: alarm harian pada jam tertentu
  const handleDaily = async () => {
    const hour = Number(dailyHour);
    const minute = Number(dailyMinute);
    if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
      notify('Jam tidak valid', 'Isi jam 0-23 dan menit 0-59.');
      return;
    }
    const id = await scheduleDailySkincareReminder(hour, minute);
    if (id) {
      setLastScheduledId(id);
      notify(
        'Pengingat harian aktif 🌙',
        `Night routine akan diingatkan setiap hari pukul ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}.`
      );
      refreshScheduled();
    }
  };

  // CODELAB 2: jadwalkan sesi masker -> simpan ID -> batalkan bila selesai lebih awal
  const handleStartMask = async (minutes: number) => {
    if (maskSessionId) {
      notify('Sesi masih berjalan', 'Selesaikan atau batalkan sesi masker yang aktif dulu.');
      return;
    }
    const id = await scheduleMaskSessionReminder(minutes);
    if (id) {
      setMaskSessionId(id);
      setLastScheduledId(id);
      notify('Sesi masker dimulai 🧖‍♀️', `Pengingat akan berbunyi dalam ${minutes} menit.`);
      refreshScheduled();
    }
  };

  const handleFinishEarly = async () => {
    const cancelled = await completeMissionAndCancelAlert(maskSessionId);
    if (cancelled) {
      setMaskSessionId(null);
      refreshScheduled();
    }
  };

  const handleClearAll = async () => {
    if (!isNotificationSupported) return;
    await clearAllReminders();
    setMaskSessionId(null);
    setLastScheduledId(null);
    refreshScheduled();
  };

  // 2.3 RENDER
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Pengingat Skincare ⏰</Text>
      <Text style={styles.subtitle}>
        Notifikasi lokal dipicu oleh perangkat sendiri dan tetap berjalan meski offline.
      </Text>

      {!isNotificationSupported && (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>Notifikasi tidak tersedia di web. Buka lewat Expo Go / Android / iOS.</Text>
        </View>
      )}

      {/* Instan & tertunda */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Instan & Tertunda</Text>
        <Text style={styles.cardDesc}>trigger: null → langsung. TIME_INTERVAL 5 detik → tertunda.</Text>
        <PageButton title="✨ Kirim Notifikasi Instan" onPress={handleInstant} />
        <PageButton title="💧 Ingatkan dalam 5 Detik" variant="outline" onPress={handleFiveSeconds} />
        <Text style={styles.idText}>ID terakhir: {lastScheduledId ?? '-'}</Text>
      </View>

      {/* Codelab 1 */}
      <View style={styles.card}>
        <Text style={styles.badge}>CODELAB 1</Text>
        <Text style={styles.cardTitle}>Night Routine Harian</Text>
        <Text style={styles.cardDesc}>Trigger DAILY berulang otomatis setiap hari pada jam yang dipilih.</Text>
        <View style={styles.timeRow}>
          <TextInput
            style={styles.timeInput}
            keyboardType="number-pad"
            maxLength={2}
            value={dailyHour}
            onChangeText={setDailyHour}
            placeholder="JJ"
          />
          <Text style={styles.colon}>:</Text>
          <TextInput
            style={styles.timeInput}
            keyboardType="number-pad"
            maxLength={2}
            value={dailyMinute}
            onChangeText={setDailyMinute}
            placeholder="MM"
          />
        </View>
        <PageButton title="🌙 Aktifkan Pengingat Harian" onPress={handleDaily} />
      </View>

      {/* Codelab 2 */}
      <View style={styles.card}>
        <Text style={styles.badge}>CODELAB 2</Text>
        <Text style={styles.cardTitle}>Sesi Masker Wajah</Text>
        <Text style={styles.cardDesc}>
          Mulai sesi, lalu tekan "Selesai Lebih Awal" untuk membatalkan pengingatnya saja (berdasarkan notificationId).
        </Text>
        <View style={styles.row}>
          <View style={styles.flex}>
            <PageButton title="Masker 1 menit" variant="outline" onPress={() => handleStartMask(1)} />
          </View>
          <View style={styles.flex}>
            <PageButton title="Masker 30 menit" variant="outline" onPress={() => handleStartMask(30)} />
          </View>
        </View>
        <PageButton title="✅ Selesai Lebih Awal" onPress={handleFinishEarly} disabled={!maskSessionId} />
        <Text style={styles.idText}>notificationId sesi: {maskSessionId ?? 'belum ada'}</Text>
      </View>

      {/* Daftar jadwal */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Jadwal Aktif ({scheduled.length})</Text>
        {scheduled.length === 0 ? (
          <Text style={styles.cardDesc}>Belum ada notifikasi terjadwal.</Text>
        ) : (
          scheduled.map((item) => (
            <View key={item.id} style={styles.scheduleItem}>
              <Text style={styles.scheduleTitle}>{item.title}</Text>
              <Text style={styles.scheduleMeta}>{item.trigger}</Text>
              <Text style={styles.scheduleMeta} numberOfLines={1}>ID: {item.id}</Text>
            </View>
          ))
        )}
        <View style={styles.row}>
          <View style={styles.flex}>
            <PageButton title="Muat Ulang" variant="outline" onPress={refreshScheduled} />
          </View>
          <View style={styles.flex}>
            <PageButton title="Hapus Semua" variant="outline" onPress={handleClearAll} />
          </View>
        </View>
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
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.goldSoft,
    color: '#7A5C14',
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.primaryDark },
  cardDesc: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  idText: { fontSize: 11, color: colors.primaryDeep, fontFamily: 'monospace' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeInput: {
    width: 64,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.rose200,
    borderRadius: radius.md,
    paddingVertical: 8,
    backgroundColor: colors.rose50,
  },
  colon: { fontSize: 22, fontWeight: '800', color: colors.primaryDark },
  row: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
  scheduleItem: {
    backgroundColor: colors.rose50,
    borderRadius: radius.md,
    padding: 10,
    gap: 2,
  },
  scheduleTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  scheduleMeta: { fontSize: 11, color: colors.muted },
});
