
# Modul 6 — Push Notification (GlowSpa Care)

## Dependensi baru

```bash
npx expo install expo-notifications expo-device expo-constants expo-clipboard
```

`app.json` → plugin `["expo-notifications", { "color": "#BE123C" }]`.

## Struktur yang ditambahkan / diubah

```
lib/notificationService.ts   Semua logika notifikasi (handler, lokal, push, routing)
app/local.tsx                Layar "Pengingat Skincare" (notifikasi lokal + Codelab 1 & 2)
app/push.tsx                 Layar "Push Notification" (token, salin, uji kirim HTTP POST)
app/_layout.tsx              Listener notifikasi + dispatcher (Codelab 3) + Stack.Screen baru
app/index.tsx                Kartu "Pengingat & Notifikasi" di Home
```

## Pemetaan ke kriteria penilaian

| Kriteria | Implementasi |
|---|---|
| Pemberitahuan Lokal & Terjadwal | `/local`: notifikasi instan (`trigger: null`), tertunda 5 detik (`TIME_INTERVAL`), pengingat harian (`DAILY`), daftar jadwal aktif (`getAllScheduledNotificationsAsync`), hapus semua |
| Pendaftaran Token Push | `/push`: `Device.isDevice` → channel Android (`AndroidImportance.MAX`) → `getPermissionsAsync`/`requestPermissionsAsync` → `getExpoPushTokenAsync({ projectId })`, tombol salin (`expo-clipboard`) |
| Pengujian Push Jarak Jauh | Uji manual di https://expo.dev/notifications, atau tombol uji di `/push` yang mengirim HTTP POST ke `https://exp.host/--/api/v2/push/send` (simulasi backend, bagian 3.5) |
| Penerima & Perutean Dalam Aplikasi | `_layout.tsx`: `getLastNotificationResponse` (cold start), `addNotificationReceivedListener` (foreground), `addNotificationResponseReceivedListener` (tap), `.remove()` saat cleanup, lalu `routeToMissionScreen` |

## Codelab

- **Codelab 1** — `scheduleDailySkincareReminder(hour, minute)`: trigger `SchedulableTriggerInputTypes.DAILY` + `hour` + `minute` + `channelId`.
  Catatan SDK 58: `DailyTriggerInput` **tidak punya** properti `repeats` (kerangka modul menulis `repeats: ___`). Tipe DAILY sudah otomatis berulang setiap hari; menambahkan `repeats` justru membuat TypeScript error. Kalau ingin berulang per interval, gunakan `TIME_INTERVAL` + `repeats: true` (minimal 60 detik di iOS).
- **Codelab 2** — `completeMissionAndCancelAlert(notificationId)`: ID dari `scheduleNotificationAsync` disimpan di state `maskSessionId`, lalu dibatalkan dengan `cancelScheduledNotificationAsync(id)`. **Tidak** memakai `cancelAllScheduledNotificationsAsync`, jadi pengingat harian tetap aman.
- **Codelab 3** — `routeToMissionScreen(router, data)`:
  1. `screen: "/product/[id]"` + `productId` (atau `screen: "/product/3"`) → detail produk.
  2. `screen` yang ada di allowlist (`/`, `/local`, `/push`, `/location`, `/modul4-missions`, `/modul4-vault`, `/modul4-cloud`, `/docs/...`) → layar tersebut.
  3. `screen` kosong / tidak dikenal → kembali ke Home (`/`).
  Payload disimpan dulu lalu baru di-route setelah sesi Supabase selesai dimuat, supaya saat cold start tidak "kalah" oleh route guard login.

## Cara menguji

1. `npx expo start` → buka di HP.
2. **Lokal**: Home → *Pengingat Skincare* → coba semua tombol. Untuk Codelab 2: *Masker 1 menit* → *Selesai Lebih Awal* → tunggu 1 menit → notifikasi tidak muncul.
3. **Push**:
   - Butuh `projectId` EAS: `npx eas-cli@latest init` (akan menulis `extra.eas.projectId` ke app.json).
   - Android: Expo Go **tidak lagi mendukung push jarak jauh** sejak SDK 53 → pakai development build (`npx expo run:android` atau `npx eas-cli@latest build --profile development`) dan unggah kredensial FCM v1 (bagian 3.1). Notifikasi lokal tetap jalan di Expo Go.
   - iOS: Expo Go di perangkat fisik bisa mengambil token.
   - Home → *Token Push* → *Daftarkan Perangkat* → *Salin Token* → tempel di https://expo.dev/notifications, atau pakai tombol uji di layar.
4. **Routing**: kirim skenario uji, lalu ketuk notifikasinya dalam 3 kondisi: aplikasi terbuka, diminimalkan, dan ditutup penuh. Skenario *Tujuan tidak dikenal* harus kembali ke Home.

Contoh payload backend:

```json
{
  "to": "ExponentPushToken[xxxxxxxx]",
  "title": "Flash Sale Serum 50%! 🔥",
  "body": "Produk favoritmu sedang diskon.",
  "sound": "default",
  "data": { "screen": "/product/[id]", "productId": "<id produk>" }
}
```

## Vibe Coding Reflection (draf — sesuaikan dengan pengalaman kalian sendiri)

1. **Strategi** — Membaca modul dan dokumentasi expo-notifications versi SDK yang terpasang lebih dulu, lalu meminta AI menyelesaikan per fungsi (bukan seluruh codelab sekaligus), kemudian mengaudit hasilnya dengan `npx tsc --noEmit` dan uji di perangkat.
2. **Prompt** — "Lengkapi `routeToMissionScreen` agar membaca `data.screen` dari payload notifikasi, mengarahkan ke layar yang terdaftar, mendukung detail produk dengan `productId`, dan kembali ke Home jika tujuan tidak dikenal. Jangan ubah listener dan UI."
3. **Evaluasi** — Mencocokkan API dengan tipe TypeScript di `node_modules/expo-notifications` (SDK 58), typecheck, lalu uji tiga kondisi lifecycle (foreground, background, cold start).
4. **Debugging** — Kerangka modul memakai `repeats` pada trigger DAILY dan `shouldShowAlert`; di SDK 58 `repeats` tidak ada pada DAILY dan `shouldShowAlert` sudah deprecated (diganti `shouldShowBanner`/`shouldShowList`). `getLastNotificationResponseAsync` juga deprecated → `getLastNotificationResponse`. Juga ditemukan masalah cold start: route guard login bisa menimpa navigasi, jadi payload ditunda sampai sesi siap.
5. **Pemahaman** — `routeToMissionScreen` menerima `data` dari `response.notification.request.content.data`. Ia mengambil `screen` (dan `productId`), mengecek apakah tujuan itu detail produk atau layar yang ada di allowlist, lalu memanggil `router.push`. Kalau `screen` kosong atau tidak dikenal, pengguna diarahkan ke Home agar tidak masuk ke halaman yang tidak ada. Fungsi yang sama dipakai oleh ketiga jalur: tap saat foreground/background (`addNotificationResponseReceivedListener`) dan cold start (`getLastNotificationResponse`).
