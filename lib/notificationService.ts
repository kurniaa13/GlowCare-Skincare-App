// Modul 6 - Push Notification (GlowSpa Care)
// Semua logika notifikasi dikumpulkan di satu berkas bantu supaya layar tetap rapi:
//   1. Handler foreground (setNotificationHandler)
//   2. Notifikasi lokal & terjadwal (Codelab 1 & 2)
//   3. Registrasi push: cek perangkat fisik -> channel Android -> izin -> ExponentPushToken
//   4. Routing payload notifikasi ke layar (Codelab 3: routeToMissionScreen)

// 1.1 IMPORT SECTION
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import type { useRouter } from 'expo-router';
import { notify } from '@/lib/notify';

export const ANDROID_CHANNEL_ID = 'default';
export const isNotificationSupported = Platform.OS !== 'web';

// 1.0 NOTIFICATION HANDLER CONFIG
// Memberi tahu OS apa yang harus dilakukan saat notifikasi tiba ketika aplikasi sedang
// dibuka (foreground). Tanpa ini banner tidak muncul saat aplikasi aktif.
// Catatan SDK 58: `shouldShowAlert` sudah deprecated -> diganti shouldShowBanner + shouldShowList.
if (isNotificationSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// ---------------------------------------------------------------------------
// 2. SALURAN ANDROID & IZIN (dipakai notifikasi lokal maupun push)
// ---------------------------------------------------------------------------

/** Membuat saluran notifikasi Android 8.0+ (wajib, kalau tidak notifikasi diblokir). */
export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Pengingat GlowSpa',
    importance: Notifications.AndroidImportance.MAX, // heads-up banner + suara + getar
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#BE123C',
    sound: 'default',
  });
}

/** Cek izin yang ada; minta izin hanya jika belum diberikan. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (!isNotificationSupported) {
    notify('Tidak didukung', 'Notifikasi hanya tersedia di aplikasi Android/iOS, bukan di web.');
    return false;
  }
  await ensureAndroidChannel();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    notify('Izin ditolak', 'Kamu tidak akan menerima pengingat perawatan dari GlowSpa Care.');
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// 3. NOTIFIKASI LOKAL & TERJADWAL
// ---------------------------------------------------------------------------

/** Notifikasi instan: trigger null = langsung tampil. */
export async function sendInstantNotification(): Promise<string | null> {
  if (!(await ensureNotificationPermission())) return null;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Glow Check ✨',
      body: 'Sudah pakai sunscreen hari ini? Kulitmu butuh perlindungan UV!',
      sound: true,
      data: { screen: '/local' },
    },
    trigger: null,
  });
}

/** Notifikasi tertunda 5 detik (TIME_INTERVAL, sekali jalan). */
export async function scheduleFiveSecondNotification(): Promise<string | null> {
  if (!(await ensureNotificationPermission())) return null;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Waktunya Toner 💧',
      body: '5 detik berlalu! Tepuk-tepuk toner ke wajah sebelum serum.',
      sound: true,
      data: { screen: '/local' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: ANDROID_CHANNEL_ID,
    },
  });
}

// CODELAB 1: REPEATING DAILY ALARM
// Trigger DAILY otomatis berulang setiap hari pada hour:minute yang ditentukan.
// Catatan SDK 58: DailyTriggerInput TIDAK memiliki properti `repeats` (berbeda dengan
// kerangka di modul) — pengulangan sudah melekat pada tipe DAILY. Jika ditambahkan
// `repeats`, TypeScript akan menolaknya.
export async function scheduleDailySkincareReminder(hour = 21, minute = 0): Promise<string | null> {
  if (!(await ensureNotificationPermission())) return null;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Night Routine Time! 🌙',
      body: 'Double cleansing, serum, lalu moisturizer. Kulit sehat dimulai dari rutinitas malam.',
      sound: true,
      data: { screen: '/modul4-missions', promoCode: 'GLOWNIGHT20' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: ANDROID_CHANNEL_ID,
    },
  });
}

// CODELAB 2: MISI DIBATALKAN!
/** Menjadwalkan pengingat sesi masker; ID yang dikembalikan WAJIB disimpan pemanggil. */
export async function scheduleMaskSessionReminder(minutes = 30): Promise<string | null> {
  if (!(await ensureNotificationPermission())) return null;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Sesi Masker Selesai 🧖‍♀️',
      body: `Sudah ${minutes} menit! Lepas sheet mask dan tepuk sisa essence ke wajah.`,
      sound: true,
      data: { screen: '/local' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: minutes * 60,
      channelId: ANDROID_CHANNEL_ID,
    },
  });
}

/** Membatalkan SATU notifikasi terjadwal berdasarkan ID-nya. */
export async function cancelSpecificReminder(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

/**
 * Codelab 2: pengguna selesai lebih awal -> batalkan HANYA pengingat miliknya.
 * Tidak memakai cancelAllScheduledNotificationsAsync agar pengingat harian tetap aman.
 */
export async function completeMissionAndCancelAlert(notificationId: string | null): Promise<boolean> {
  if (!notificationId) {
    notify('Tidak ada sesi aktif', 'Jadwalkan sesi masker terlebih dahulu.');
    return false;
  }
  await cancelSpecificReminder(notificationId);
  notify('Misi Selesai Lebih Awal 🎉', 'Pengingat sesi masker sudah dibatalkan dan tidak akan berbunyi.');
  return true;
}

/** Menghapus semua jadwal + membersihkan notifikasi yang ada di baki. */
export async function clearAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  notify('Baki Dibersihkan', 'Semua pengingat sudah dihapus.');
}

// ---------------------------------------------------------------------------
// 4. PUSH JARAK JAUH: perangkat fisik -> channel -> izin -> token
// ---------------------------------------------------------------------------

/** Langkah 1 & 2: cek perangkat fisik + konfigurasi channel Android. */
export async function setupDeviceAndChannel(): Promise<boolean> {
  if (!Device.isDevice) {
    notify('Perangkat fisik diperlukan', 'Emulator tidak bisa menghasilkan token push yang valid.');
    return false;
  }
  await ensureAndroidChannel();
  return true;
}

/** Mengambil projectId EAS (dibutuhkan getExpoPushTokenAsync). */
export function getProjectId(): string | undefined {
  return Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
}

/** Langkah 3 & 4: izin + ExponentPushToken. */
export async function fetchDevicePushToken(): Promise<string | null> {
  if (!(await ensureNotificationPermission())) return null;

  try {
    const projectId = getProjectId();
    if (!projectId) {
      notify(
        'projectId belum ada',
        'Jalankan "npx eas-cli@latest init" agar extra.eas.projectId tertulis di app.json, lalu coba lagi.'
      );
      return null;
    }
    const pushTokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = pushTokenData.data;
    console.log('Your Device Push Token:', token);
    return token;
  } catch (error: any) {
    console.error('Failed to obtain push token:', error);
    notify('Gagal mengambil token', error?.message ?? 'Coba lagi di perangkat fisik.');
    return null;
  }
}

/** Gabungan keempat langkah, dipanggil oleh layar /push. */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!isNotificationSupported) {
    notify('Tidak didukung', 'Token push hanya bisa diambil di Android/iOS.');
    return null;
  }
  const ready = await setupDeviceAndChannel();
  if (!ready) return null;
  return fetchDevicePushToken();
}

/**
 * 3.5 Contoh pengiriman HTTP POST ke Expo Push API (simulasi backend).
 * Di dunia nyata ini dilakukan server (Node/Supabase Edge Function), bukan aplikasi.
 */
export async function sendPushViaExpoApi(
  to: string,
  title: string,
  body: string,
  data: Record<string, unknown>
): Promise<void> {
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ to, title, body, sound: 'default', data }),
  });
  const json = await res.json();
  const ticket = Array.isArray(json?.data) ? json.data[0] : json?.data;
  if (!res.ok || ticket?.status === 'error' || json?.errors) {
    throw new Error(ticket?.message ?? json?.errors?.[0]?.message ?? `HTTP ${res.status}`);
  }
}

// ---------------------------------------------------------------------------
// 5. CODELAB 3: DISPATCHER TAKTIS (routing payload)
// ---------------------------------------------------------------------------

/** Layar yang boleh dituju dari payload notifikasi (allowlist). */
const ALLOWED_SCREENS = [
  '/',
  '/local',
  '/push',
  '/location',
  '/modul4-missions',
  '/modul4-vault',
  '/modul4-cloud',
  '/docs',
] as const;

export type NotificationPayload = {
  screen?: unknown;
  productId?: unknown;
  [key: string]: unknown;
};

/**
 * Membaca payload `data` notifikasi dan mengarahkan pengguna ke layar yang tepat.
 * Dipakai untuk ketiga kondisi: foreground, background, dan cold start.
 *   - { screen: "/product/[id]", productId: "3" } atau { screen: "/product/3" } -> detail produk
 *   - { screen: "/modul4-missions" } dsb. -> layar yang terdaftar di ALLOWED_SCREENS
 *   - screen kosong / tidak dikenal -> kembali ke Home ("/")
 */
export function routeToMissionScreen(
  router: Pick<ReturnType<typeof useRouter>, 'push'>,
  data: NotificationPayload | null | undefined
): string {
  const screen = typeof data?.screen === 'string' ? data.screen.trim() : '';
  const productId =
    typeof data?.productId === 'string' || typeof data?.productId === 'number'
      ? String(data.productId)
      : '';

  // a) Detail produk: pakai productId, atau path /product/<id>
  const productMatch = screen.match(/^\/product\/([^/?#]+)$/);
  if (screen === '/product/[id]' && productId) {
    router.push({ pathname: '/product/[id]', params: { id: productId } });
    return `/product/${productId}`;
  }
  if (productMatch && productMatch[1] !== '[id]') {
    router.push({ pathname: '/product/[id]', params: { id: productMatch[1] } });
    return screen;
  }

  // b) Layar lain yang dikenal (juga sub-path panduan /docs/...)
  if ((ALLOWED_SCREENS as readonly string[]).includes(screen) || screen.startsWith('/docs/')) {
    router.push(screen as any);
    return screen;
  }

  // c) Fallback: tujuan tidak ditentukan / tidak dikenal -> Home
  if (screen) console.warn('Unknown notification screen, fallback to Home:', screen);
  router.push('/');
  return '/';
}
