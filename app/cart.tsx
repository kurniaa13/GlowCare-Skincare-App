import React, { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { PageButton } from '@/components/PageButton';
import { getSkincareProducts } from '@/services/productService';
import { pageStyles, radius } from '@/styles';
import { cartCount, getCart, saveCart, type CartLine } from '@/utils/cart';

const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

export default function CartScreen() {
  const router = useRouter();
  const [lines, setLines] = useState<CartLine[]>([]);
  // null = katalog terbaru belum didapat, pakai data yang tersimpan.
  const [catalog, setCatalog] = useState<CartLine['product'][] | null>(null);

  useFocusEffect(
    useCallback(() => {
      getCart().then(setLines);
      getSkincareProducts().then(setCatalog).catch(() => {});
    }, [])
  );

  const update = (id: string, qty: number) => {
    const next = qty < 1 ? lines.filter((l) => l.product.id !== id) : lines.map((l) => (l.product.id === id ? { ...l, qty } : l));
    setLines(next);
    saveCart(next);
  };

  const rows = lines.map((l) => {
    const fresh = catalog ? catalog.find((p) => p.id === l.product.id) : l.product;
    const product = fresh ?? l.product;
    return { ...l, product, available: !!fresh?.isReady && l.qty <= (fresh.stock ?? Infinity) };
  });
  const total = rows.reduce((n, r) => n + (r.available ? r.product.price * r.qty : 0), 0);

  return (
    <ScrollView style={pageStyles.container} contentContainerStyle={pageStyles.content}>
      {rows.length === 0 ? (
        <>
          <Text style={[pageStyles.bodyText, s.gap]}>Keranjangmu masih kosong.</Text>
          <PageButton title="Mulai Belanja" onPress={() => router.replace('/')} />
        </>
      ) : null}
      {rows.map(({ product, qty, available }) => (
        <View key={product.id} style={pageStyles.card}>
          <View style={s.row}>
            <Image source={{ uri: product.image }} style={s.image} />
            <View style={s.flex}>
              <Text style={pageStyles.bodyText}>{product.name}</Text>
              <Text style={pageStyles.mutedText}>{rupiah(product.price)}</Text>
              {!available && <Text style={s.warn}>Stok tidak tersedia (tidak dihitung)</Text>}
            </View>
          </View>
          <View style={s.row}>
            <PageButton title="−" variant="outline" onPress={() => update(product.id, qty - 1)} />
            <Text style={pageStyles.sectionTitle}>{qty}</Text>
            <PageButton title="+" variant="outline" disabled={qty >= (product.stock ?? Infinity)} onPress={() => update(product.id, qty + 1)} />
            <View style={s.flex} />
            <PageButton title="Hapus" variant="outline" onPress={() => update(product.id, 0)} />
          </View>
        </View>
      ))}
      {total > 0 && <PageButton title="Checkout" onPress={() => router.push('/checkout' as any)} />}
      {rows.length > 0 && (
        <Text style={pageStyles.title}>
          Total ({cartCount(lines)} barang): {rupiah(total)}
        </Text>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  gap: { marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  flex: { flex: 1 },
  image: { width: 64, height: 64, borderRadius: radius.sm },
  warn: { fontSize: 12, color: '#B91C1C' },
});
