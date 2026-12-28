import React, { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ProductList } from '@/components/ProductList';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Loading } from '@/components/Loading';
import { PageButton } from '@/components/PageButton';
import { getFavorites, toggleFavorite } from '@/services/productFavoriteService';
import { getSkincareProducts } from '@/services/productService';
import { addToCart } from '@/utils/cart';
import { pageStyles } from '@/styles';
import type { SkincareProduct } from '@/types';

export default function FavoritesScreen() {
  const router = useRouter();
  const [items, setItems] = useState<SkincareProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([getFavorites(), getSkincareProducts()]).then(([saved, catalog]) => {
      const current = new Map(catalog.map((product) => [product.id, product]));
      setItems(saved.flatMap((product) => current.has(product.id) ? [current.get(product.id)!] : []));
    }).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Favorit gagal dimuat.'))
      .finally(() => setLoading(false));
  }, []);
  useFocusEffect(load);
  const updateFavorite = async (product: SkincareProduct) => {
    await toggleFavorite(product);
    load();
  };
  return <ScrollView style={pageStyles.container} contentContainerStyle={pageStyles.content}>
    <Text style={pageStyles.title}>Favoritmu</Text>
    <Text style={pageStyles.subtitle}>Produk yang kamu simpan untuk nanti</Text>
    {loading ? <Loading message="Memuat favorit..." /> : error ? <ErrorMessage message={error} onRetry={load} /> : items.length ? <ProductList products={items} onAddToCart={(name) => { const product = items.find((item) => item.name === name); if (product) addToCart(product); }} onProductPress={(product) => router.push({ pathname: '/product/[id]', params: { id: product.id } })} favoriteIds={items.map((item) => item.id)} onToggleFavorite={updateFavorite} /> : <View style={[pageStyles.card, { marginTop: 20 }]}>
      <Text style={pageStyles.sectionTitle}>Belum ada produk tersimpan</Text><Text style={pageStyles.bodyText}>Ketuk ikon hati pada produk untuk menambahkannya ke favorit.</Text>
      <View style={{ marginTop: 14 }}><PageButton title="Jelajahi produk" onPress={() => router.replace('/')} /></View>
    </View>}
  </ScrollView>;
}
