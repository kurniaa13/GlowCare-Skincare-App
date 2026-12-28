import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import type { SkincareProduct } from '@/types';

// Akan dibahas lebih lanjut di Modul 4 (local storage).
// Yang disimpan satu objek produk utuh supaya halaman favorit tidak perlu memanggil API lagi.
// Favorit dipisah per akun, sama seperti keranjang.
async function favoritesKey() {
  const { data } = await supabase.auth.getSession();
  return `glowcare:favorites:${data.session?.user.id ?? 'guest'}`;
}

export async function getFavorites(): Promise<SkincareProduct[]> {
  try {
    const raw = await AsyncStorage.getItem(await favoritesKey());
    return raw ? (JSON.parse(raw) as SkincareProduct[]) : [];
  } catch {
    return [];
  }
}

export async function isFavorite(id: string): Promise<boolean> {
  const favorites = await getFavorites();
  return favorites.some((p) => p.id === id);
}

// Tambah/hapus produk dari favorit, lalu kembalikan daftar terbaru.
export async function toggleFavorite(product: SkincareProduct): Promise<SkincareProduct[]> {
  const favorites = await getFavorites();
  const exists = favorites.some((p) => p.id === product.id);
  const updated = exists ? favorites.filter((p) => p.id !== product.id) : [...favorites, product];
  await AsyncStorage.setItem(await favoritesKey(), JSON.stringify(updated));
  return updated;
}
