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

// === BAGIAN 3: LOKAL & TERJADWAL (diisi Anggota 2) ===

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

// === BAGIAN 5: ROUTING CODELAB 3 (diisi Anggota 3) ===
