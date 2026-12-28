// 1.1 IMPORT SECTION
import React, { useEffect, useRef, useState } from 'react';
import { Stack, usePathname, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { isAdmin } from '@/lib/role';
import { stackScreenOptions } from '@/styles';
import { BottomNav } from '@/components/BottomNav';
// Modul 6: import ini juga menjalankan setNotificationHandler (handler foreground) di tingkat atas.
import {
  ensureAndroidChannel,
  isNotificationSupported,
  routeToMissionScreen,
  type NotificationPayload,
} from '@/lib/notificationService';

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const pathname = usePathname();
  const customer = !!session && !isAdmin(session.user);
  const mainCustomerRoutes = ['/', '/catalog', '/cart', '/favorites', '/orders', '/account'];

  // 1.2 THE NAVIGATION GATEKEEPER / ROUTE GUARD
  useEffect(() => {
    if (isLoading) return; // Rule 1: jangan redirect saat masih loading

    const inAuthGroup = (segments[0] as string) === '(auth)';

    if (!session && !inAuthGroup) {
      // Belum login tapi mencoba masuk ke halaman aplikasi -> ke Login
      router.replace('/(auth)/login' as any);
    } else if (session && inAuthGroup) {
      // Sudah login tapi masih di halaman login -> ke Home
      router.replace('/');
    } else if (['modul4-vault', 'modul4-cloud', 'admin-products', 'push', 'document', 'character-explorer', 'codelab-1'].includes(segments[0] as string) && !isAdmin(session?.user ?? null)) {
      // Halaman sistem khusus admin
      router.replace('/');
    }
  }, [session, isLoading, segments, router]);

  // 1.2b MODUL 6: NOTIFICATION LISTENERS (foreground, background, cold start)
  // Payload disimpan dulu di pendingPayload, lalu baru di-route setelah sesi siap.
  // Tujuannya: saat cold start, Supabase masih memuat sesi (isLoading) dan route guard
  // bisa melempar ke /login; payload tidak boleh hilang karena itu.
  const pendingPayload = useRef<NotificationPayload | null>(null);
  const [pendingTick, setPendingTick] = useState(0);

  useEffect(() => {
    if (!isNotificationSupported) return;
    ensureAndroidChannel();

    const queueRoute = (data: NotificationPayload | undefined) => {
      pendingPayload.current = data ?? {};
      setPendingTick((t) => t + 1);
    };

    // (1) COLD START: aplikasi dibuka dari keadaan mati dengan mengetuk notifikasi
    const launchResponse = Notifications.getLastNotificationResponse();
    if (launchResponse) {
      const data = launchResponse.notification.request.content.data as NotificationPayload;
      console.log('App launched from killed state by notification:', data);
      queueRoute(data);
      Notifications.clearLastNotificationResponse(); // cegah diproses ulang saat remount
    }

    // (2) FOREGROUND: notifikasi tiba saat aplikasi sedang dibuka (banner dari handler)
    const notificationListener = Notifications.addNotificationReceivedListener((notification) => {
      console.log('Foreground notification received:', notification.request.content);
    });

    // (3) TAP: pengguna mengetuk notifikasi (latar depan / latar belakang)
    const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as NotificationPayload;
      console.log('Notification tapped with payload:', data);
      queueRoute(data);
      Notifications.clearLastNotificationResponse();
    });

    // (4) CLEANUP: hindari listener "zombie" & memory leak
    return () => {
      notificationListener.remove();
      responseListener.remove();
    };
  }, []);

  // Codelab 3: jalankan dispatcher setelah sesi siap
  useEffect(() => {
    if (isLoading || !session || !pendingPayload.current) return;
    const data = pendingPayload.current;
    pendingPayload.current = null;
    const target = routeToMissionScreen(router, data);
    console.log('Notification routed to:', target);
  }, [pendingTick, session, isLoading, router]);

  // 1.3 INITIAL LOADING SPLASH STATE
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#C65F83" />
      </View>
    );
  }

  // 1.4 NAVIGATION STACK (semua screen Modul 1-3 GlowSpa Care tetap dipertahankan)
  return (
    <View style={styles.appShell}>
      <StatusBar style="dark" />
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ title: 'Home', headerShown: false }} />
        <Stack.Screen name="catalog" options={{ title: 'Produk' }} />
        <Stack.Screen name="favorites" options={{ title: 'Favorit' }} />
        <Stack.Screen name="account" options={{ title: 'Akun' }} />
        <Stack.Screen name="addresses" options={{ title: 'Alamat Saya' }} />
        <Stack.Screen name="security" options={{ title: 'Pengaturan Akun' }} />
        <Stack.Screen name="product/[id]" options={{ title: 'Detail Produk' }} />
        {/* docs punya Stack sendiri (nested Stack, lihat app/docs/_layout.tsx) */}
        <Stack.Screen name="docs" options={{ title: 'Bantuan GlowSpa', headerShown: false }} />
        <Stack.Screen name="codelab-1" options={{ title: 'Pengaturan tampilan' }} />
        {/* Modul 3: Codelab Character Explorer (nested Stack sendiri) */}
        <Stack.Screen name="character-explorer" options={{ title: 'Character Explorer', headerShown: false }} />
        {/* Modul 4: Database & Autentikasi */}
        <Stack.Screen name="modul4-vault" options={{ title: 'Brankas Token' }} />
        <Stack.Screen name="modul4-cloud" options={{ title: 'Cek Koneksi Cloud' }} />
        <Stack.Screen name="modul4-missions" options={{ title: 'Rutinitas Harian' }} />
        <Stack.Screen name="admin-products" options={{ title: 'Kelola Produk' }} />
        <Stack.Screen name="treatments" options={{ title: 'Treatment' }} />
        <Stack.Screen name="cart" options={{ title: 'Keranjang' }} />
        <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
        <Stack.Screen name="orders" options={{ title: 'Pesanan' }} />
        {/* Modul 5: Device Access (expo-location) */}
        <Stack.Screen name="location" options={{ title: 'Outlet Terdekat' }} />
        {/* Modul 6: Push Notification */}
        <Stack.Screen name="local" options={{ title: 'Pengingat Skincare' }} />
        <Stack.Screen name="push" options={{ title: 'Push Notification' }} />
      </Stack>
      {customer && mainCustomerRoutes.includes(pathname) && <BottomNav />}
    </View>
  );
}

// 1.5 ROOT APP WRAPPER WITH AUTH PROVIDER
export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  appShell: { flex: 1, backgroundColor: '#FFF0F4' },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#FFF0F4',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
