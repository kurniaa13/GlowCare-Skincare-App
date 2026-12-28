import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { isAdmin } from '@/lib/role';
import { notify } from '@/lib/notify';
import type { SkincareProduct } from '@/types';

export type CartLine = { product: SkincareProduct; qty: number };

// Keranjang disimpan per akun, supaya tidak tercampur antar user di HP yang sama.
async function cartKey() {
  const { data } = await supabase.auth.getSession();
  return `glowcare:cart:${data.session?.user.id ?? 'guest'}`;
}

export async function getCart(): Promise<CartLine[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(await cartKey())) ?? '[]');
  } catch {
    return [];
  }
}

export const saveCart = async (lines: CartLine[]) => AsyncStorage.setItem(await cartKey(), JSON.stringify(lines));
export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);

// Dipakai bersama oleh halaman Home dan Detail Produk.
export async function addToCart(product: SkincareProduct): Promise<CartLine[]> {
  const { data } = await supabase.auth.getSession();
  if (isAdmin(data.session?.user ?? null)) {
    notify('Keranjang', `${product.name} telah ditambahkan ke keranjang!`);
    return [];
  }
  if (!product.inventoryManaged || !product.isReady || product.stock === undefined) {
    notify('Produk belum aktif', 'Admin belum menetapkan harga transaksi dan stok untuk produk ini.');
    return getCart();
  }
  const lines = await getCart();
  const line = lines.find((l) => l.product.id === product.id);
  if (line && line.qty >= (product.stock ?? Infinity)) {
    notify('Stok tidak cukup', `Stok ${product.name} hanya ${product.stock}.`);
    return lines;
  }
  const next = line
    ? lines.map((l) => (l === line ? { product, qty: l.qty + 1 } : l))
    : [...lines, { product, qty: 1 }];
  await saveCart(next);
  const message = `${product.name} telah ditambahkan ke keranjang!`;
  if (Platform.OS === 'web') notify('Keranjang', message);
  else
    Alert.alert('Keranjang', message, [
      { text: 'Lanjut Belanja', style: 'cancel' },
      { text: 'Lihat Keranjang', onPress: () => router.push('/cart' as any) },
    ]);
  return next;
}
