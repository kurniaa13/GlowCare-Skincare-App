import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Loading } from '@/components/Loading';
import { PageButton } from '@/components/PageButton';
import { ProductList } from '@/components/ProductList';
import { getFavorites, toggleFavorite } from '@/services/productFavoriteService';
import { getSkincareProducts } from '@/services/productService';
import { colors, pageStyles, radius } from '@/styles';
import type { ProductCategory, SkincareProduct } from '@/types';
import { addToCart } from '@/utils/cart';

type Filter = 'Semua' | ProductCategory;
const groups = ['Semua', 'Skincare', 'Make Up'] as const;
type Group = (typeof groups)[number];
const skincare = ['Serum', 'Moisturizer', 'Sunscreen', 'Cleanser', 'Treatment'];
const subFilters: Record<Group, string[]> = { Semua: [], Skincare: ['Serum', 'Moisturizer', 'Sunscreen', 'Cleanser'], 'Make Up': ['Makeup', 'Nails', 'Fragrance', 'Beauty'] };
const inGroup = (category: string, group: Group) => group === 'Semua' || (group === 'Skincare') === skincare.includes(category);

export default function CatalogScreen() {
  const router = useRouter();
  const [items, setItems] = useState<SkincareProduct[]>([]);
  const [favorites, setFavorites] = useState<SkincareProduct[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('Semua');
  const params = useLocalSearchParams<{ group?: string }>();
  const [group, setGroup] = useState<Group>(params.group === 'Skincare' ? 'Skincare' : 'Semua');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setLoading(true); setError('');
    Promise.all([getSkincareProducts(), getFavorites()]).then(([products, saved]) => { setItems(products); setFavorites(saved); })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Produk gagal dimuat.'))
      .finally(() => setLoading(false));
  }, []);
  useFocusEffect(load);
  const visible = items.filter((item) => inGroup(item.category, group) && (filter === 'Semua' || item.category === filter) && item.name.toLowerCase().includes(query.trim().toLowerCase()));
  const favoriteToggle = async (product: SkincareProduct) => setFavorites(await toggleFavorite(product));
  return <ScrollView style={pageStyles.container} contentContainerStyle={[pageStyles.content, { paddingBottom: 28 }]} keyboardShouldPersistTaps="handled">
    <Text style={pageStyles.title}>Katalog beauty</Text><Text style={pageStyles.subtitle}>Cari produk beauty dan skincare dari katalog GlowSpa Care</Text>
    <TextInput style={s.search} value={query} onChangeText={setQuery} placeholder="Cari nama produk" placeholderTextColor={colors.muted} returnKeyType="search" />
    <PageButton title={`Jenis: ${group}  ${open ? '▲' : '▼'}`} variant="outline" onPress={() => setOpen(!open)} />
    {open && <View style={s.dropdown}>{groups.map((item) => <PageButton key={item} title={item} variant={group === item ? 'solid' : 'outline'} onPress={() => { setGroup(item); setFilter('Semua'); setOpen(false); }} />)}</View>}
    {group !== 'Semua' && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
      {['Semua', ...subFilters[group]].map((item) => <PageButton key={item} title={item} variant={filter === item ? 'solid' : 'outline'} onPress={() => setFilter(item as Filter)} />)}
    </ScrollView>}
    {loading ? <Loading message="Memuat katalog..." /> : error ? <ErrorMessage message={error} onRetry={load} /> : visible.length ? <ProductList products={visible} onAddToCart={(name) => { const product = visible.find((item) => item.name === name); if (product) addToCart(product); }} onProductPress={(product) => router.push({ pathname: '/product/[id]', params: { id: product.id } })} favoriteIds={favorites.map((item) => item.id)} onToggleFavorite={favoriteToggle} /> : <View style={[pageStyles.card, s.empty]}><Text style={pageStyles.sectionTitle}>Produk tidak ditemukan</Text><Text style={pageStyles.mutedText}>Coba kata kunci atau kategori lain.</Text></View>}
  </ScrollView>;
}

const s = StyleSheet.create({
  search: { marginTop: 16, marginBottom: 12, paddingHorizontal: 15, paddingVertical: 12, color: colors.text, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.rose200, borderRadius: radius.pill },
  dropdown: { gap: 6, padding: 8, marginTop: 6, backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.rose200 },
  filters: { gap: 8, paddingTop: 10, paddingBottom: 14 }, empty: { marginTop: 14 },
});
