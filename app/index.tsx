import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, StyleSheet, Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { ErrorMessage } from '@/components/ErrorMessage';
import { RoleHome } from '@/components/RoleHome';
import { isAdmin } from '@/lib/role';
import { Loading } from '@/components/Loading';
import { ProductList } from '@/components/ProductList';
import { useAuth } from '@/context/AuthContext';
import { colors, radius } from '@/styles';
import { getFavorites, toggleFavorite } from '@/services/productFavoriteService';
import { getSkincareProducts, searchProducts } from '@/services/productService';
import type { SkincareProduct } from '@/types';
import { addToCart, cartCount, getCart } from '@/utils/cart';

export default function HomePage() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const admin = isAdmin(user);
  const [products, setProducts] = useState<SkincareProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<SkincareProduct[]>([]);
  const [inCart, setInCart] = useState(0);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SkincareProduct[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const searchRequest = useRef(0);

  const loadProducts = useCallback(async () => {
    try { setLoading(true); setError(null); setProducts(await getSkincareProducts()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Produk gagal dimuat.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadProducts(); }, [loadProducts]);

  useFocusEffect(useCallback(() => {
    void Promise.all([getFavorites(), getCart(), getSkincareProducts()]).then(([saved, lines, catalog]) => {
      const current = new Map(catalog.map((product) => [product.id, product]));
      setFavorites(saved.flatMap((product) => current.has(product.id) ? [current.get(product.id)!] : []));
      setInCart(cartCount(lines)); setProducts(catalog);
    }).catch(() => {});
  }, []));

  const handleToggleFavorite = async (product: SkincareProduct) => {
    const updated = await toggleFavorite(product);
    const current = new Map(products.map((item) => [item.id, item]));
    setFavorites(updated.flatMap((item) => current.has(item.id) ? [current.get(item.id)!] : []));
  };
  const runSearch = useCallback(async (term: string) => {
    const requestId = ++searchRequest.current; setSearching(true); setSearchError(null);
    try { const data = await searchProducts(term); if (requestId === searchRequest.current) setSearchResults(data); }
    catch (reason) { if (requestId === searchRequest.current) setSearchError(reason instanceof Error ? reason.message : 'Pencarian gagal.'); }
    finally { if (requestId === searchRequest.current) setSearching(false); }
  }, []);
  useEffect(() => {
    const term = query.trim(); const requestId = ++searchRequest.current;
    if (!term) { setSearchResults(null); setSearchError(null); setSearching(false); return; }
    if (term.length < 3) { setSearchResults([]); setSearchError(null); setSearching(false); return; }
    setSearching(true); setSearchError(null);
    const timer = setTimeout(() => { void runSearch(term); }, 300);
    return () => { clearTimeout(timer); if (searchRequest.current === requestId) searchRequest.current += 1; };
  }, [query, runSearch]);
  const visible = query.trim() ? (searchResults ?? []) : products;
  const add = (name: string) => { const product = visible.find((item) => item.name === name); if (product) void addToCart(product).then((lines) => setInCart(cartCount(lines))); };
  const openProduct = (product: SkincareProduct) => router.push({ pathname: '/product/[id]', params: { id: product.id } });

  return <SafeAreaView style={s.container}><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    {!admin && <View style={s.searchRow}>
      <TextInput style={s.input} placeholder="Cari produk beauty" placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} returnKeyType="search" />
      {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Hapus pencarian" hitSlop={8} style={s.clear} onPress={() => setQuery('')}><Text style={s.clearText}>×</Text></Pressable>}
    </View>}
    {(!query.trim() || admin) && <RoleHome user={user} admin={admin} inCart={inCart} onSignOut={signOut} />}
    {!admin && (query.trim() ? <View>
      <Text style={s.title}>Hasil pencarian</Text>
      {query.trim().length < 3 ? <Text style={s.subtitle}>Ketik minimal 3 karakter untuk mencari.</Text> : searching ? <Loading message="Mencari produk..." /> : searchError ? <ErrorMessage message={searchError} onRetry={() => { void runSearch(query.trim()); }} /> : visible.length ? <ProductList products={visible} onAddToCart={add} onProductPress={openProduct} favoriteIds={favorites.map((p) => p.id)} onToggleFavorite={handleToggleFavorite} /> : <View style={s.empty}><Text style={s.title}>Produk tidak ditemukan</Text><Text style={s.subtitle}>Coba nama atau kategori lain.</Text></View>}
    </View> : <View>
      <Text style={s.title}>Pilihan untuk kulitmu</Text><Text style={s.subtitle}>Temukan produk perawatan yang sesuai dengan rutinitasmu.</Text>
      {loading ? <Loading message="Mengambil data produk dari server..." /> : error ? <ErrorMessage message={error} onRetry={loadProducts} /> : <ProductList products={products} onAddToCart={add} onProductPress={openProduct} favoriteIds={favorites.map((p) => p.id)} onToggleFavorite={handleToggleFavorite} />}
    </View>)}
  </ScrollView></SafeAreaView>;
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.rose50 }, content: { padding: 18, paddingBottom: 32 },
  searchRow: { position: 'relative', alignItems: 'center', marginBottom: 14 },
  input: { flex: 1, minWidth: 0, width: '100%', backgroundColor: colors.white, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.rose200, paddingLeft: 16, paddingRight: 48, paddingVertical: 11, fontSize: 13, color: colors.text },
  clear: { position: 'absolute', right: 5, top: 1, width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill }, clearText: { fontSize: 26, lineHeight: 30, color: colors.primaryDark },
  title: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 18 }, subtitle: { fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 3, marginBottom: 12 }, empty: { padding: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.rose200, marginTop: 8 },
});
