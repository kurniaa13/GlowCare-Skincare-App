import React, { useCallback, useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Loading } from '@/components/Loading';
import { PageButton } from '@/components/PageButton';
import { StatCard } from '@/components/StatCard';
import { getGuidePathForCategory } from '@/data/guides';
import { colors, pageStyles, radius, shadow } from '@/styles';
import { isFavorite, toggleFavorite } from '@/services/productFavoriteService';
import { getProductById, PRODUCT_NOT_FOUND } from '@/services/productService';
import type { SkincareProduct } from '@/types';
import { addToCart } from '@/utils/cart';

// Dynamic route: /product/82, /product/83, dst. (id dari API, detailnya diambil per id)
export default function ProductDetailPage() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [product, setProduct] = useState<SkincareProduct | null>(null);
  const [favorite, setFavorite] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modul 3: getProductById() mengembalikan Promise, dipakai dengan .then() / .catch() / .finally()
  const loadProduct = useCallback(() => {
    setLoading(true);
    setError(null);
    getProductById(String(id))
      .then((data) => {
        setProduct(data);
        return isFavorite(data.id);
      })
      .then((fav) => setFavorite(fav))
      .catch((e: unknown) => {
        // Jika id tidak ditemukan (mis. dibuka lewat link yang salah), kembali ke Home.
        // replace() dipakai agar halaman yang tidak valid tidak tersisa di riwayat navigasi.
        if (e instanceof Error && e.name === PRODUCT_NOT_FOUND) {
          router.replace('/');
          return;
        }
        setError(e instanceof Error ? e.message : 'Terjadi kesalahan.');
      })
      .finally(() => setLoading(false));
  }, [id, router]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleToggleFavorite = async () => {
    if (!product) return;
    const updated = await toggleFavorite(product);
    setFavorite(updated.some((p) => p.id === product.id));
  };

  const handleBack = () => {
    // canGoBack() false jika halaman ini dibuka langsung (deep link), jadi arahkan ke Home.
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={pageStyles.container} edges={['bottom', 'left', 'right']}>
        <Loading message="Memuat detail produk..." />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={pageStyles.container} edges={['bottom', 'left', 'right']}>
        <ScrollView contentContainerStyle={pageStyles.content}>
          <ErrorMessage message={error} onRetry={loadProduct} />
          <PageButton title="Kembali" variant="outline" onPress={handleBack} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!product) return null;

  return (
    <SafeAreaView style={pageStyles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={pageStyles.content}>
        <Image source={{ uri: product.image }} style={styles.image} />

        <View style={styles.categoryRow}>
          <Text style={styles.categoryText}>{product.category}</Text>
          <View
            style={[
              styles.stockBadge,
              { backgroundColor: product.isReady ? '#DCFCE7' : '#FEE2E2' },
            ]}
          >
            <Text style={[styles.stockText, { color: product.isReady ? '#15803D' : '#B91C1C' }]}>
              {product.isReady ? 'Ready' : product.inventoryManaged ? 'Habis' : 'Belum aktif'}
            </Text>
          </View>
        </View>

        <Text style={[pageStyles.title, styles.name]}>{product.name}</Text>
        <Text style={styles.ratingText}>⭐ {product.rating} / 5.0</Text>
        <Text style={styles.priceText}>Rp {product.price.toLocaleString('id-ID')}</Text>
        {!product.inventoryManaged && <Text style={pageStyles.mutedText}>Harga referensi DummyJSON. Admin perlu menetapkan harga transaksi dan stok di Supabase.</Text>}
        <View style={styles.descriptionCard}>
          <Text style={styles.descriptionTitle}>Tentang produk</Text>
          <Text style={styles.description}>{product.description ?? 'Deskripsi produk belum tersedia.'}</Text>
        </View>

        <View style={styles.statsRow}>
          <StatCard label="Rating" value={product.rating} />
          {product.stock !== undefined ? <StatCard label="Stok" value={product.stock} /> : null}
          {product.discountPercentage !== undefined ? (
            <StatCard label="Diskon" value={`${product.discountPercentage.toFixed(0)}%`} />
          ) : null}
        </View>

        <View style={styles.actions}>
          <PageButton
            title={favorite ? '❤️ Hapus dari Favorit' : '🩶 Tambah ke Favorit'}
            variant="outline"
            onPress={handleToggleFavorite}
          />
          <PageButton
            title="+ Beli"
            disabled={!product.isReady}
            onPress={() => addToCart(product)}
          />
          {['Serum', 'Moisturizer', 'Sunscreen', 'Cleanser'].includes(product.category) && <PageButton
            title={`Baca Panduan ${product.category}`}
            variant="outline"
            onPress={() => router.push(`/docs/${getGuidePathForCategory(product.category)}`)}
          />}
          <PageButton title="Kembali" variant="outline" onPress={handleBack} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: 280,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    resizeMode: 'contain',
    ...shadow.card,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDeep,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    backgroundColor: colors.rose100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  stockBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  stockText: {
    fontSize: 10,
    fontWeight: '700',
  },
  name: {
    marginTop: 8,
  },
  ratingText: {
    fontSize: 12,
    color: '#D97706',
    fontWeight: '600',
    marginTop: 6,
  },
  priceText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: 6,
  },
  descriptionCard: { marginTop: 16, padding: 14, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  descriptionTitle: { color: colors.text, fontSize: 14, fontWeight: '800', marginBottom: 5 },
  description: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  actions: {
    gap: 10,
    marginTop: 20,
  },
});
