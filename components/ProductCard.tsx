import React from 'react';
import { View, Text, StyleSheet, Image, Pressable } from 'react-native';
import { SkincareProduct } from '../types';
import { colors, radius, shadow } from '@/styles';

interface ProductCardProps {
  item: SkincareProduct;
  onAddToCart: (name: string) => void;
  /** Opsional: dipanggil saat kartu ditekan (dipakai untuk membuka halaman detail). */
  onPress?: (item: SkincareProduct) => void;
  /** Opsional (Modul 3): status favorit + handler tombol hati. */
  isFavorite?: boolean;
  onToggleFavorite?: (item: SkincareProduct) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  item,
  onAddToCart,
  onPress,
  isFavorite = false,
  onToggleFavorite,
}) => {
  return (
    <Pressable
      style={styles.card}
      onPress={onPress ? () => onPress(item) : undefined}
      // Kartu tidak dijadikan satu elemen aksesibilitas, supaya tombol "+ Beli"
      // di dalamnya tetap bisa dijangkau screen reader seperti sebelumnya.
      accessible={false}
    >
      <Image source={{ uri: item.image }} style={styles.productImage} />

      <View style={styles.details}>
        <View style={styles.categoryRow}>
          <Text style={styles.categoryText}>{item.category}</Text>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.stockBadge,
                { backgroundColor: item.isReady ? '#DCFCE7' : '#FEE2E2' },
              ]}
            >
              <Text
                style={[
                  styles.stockText,
                  { color: item.isReady ? '#15803D' : '#B91C1C' },
                ]}
              >
                {item.isReady ? `Stok ${item.stock}` : item.inventoryManaged ? 'Habis' : 'Belum aktif'}
              </Text>
            </View>
            {onToggleFavorite ? (
              <Pressable onPress={(event) => { event.stopPropagation(); onToggleFavorite(item); }} hitSlop={10}>
                <Text style={styles.heart}>{isFavorite ? '❤️' : '🩶'}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>

        <Text style={styles.ratingText}>⭐ {item.rating} / 5.0</Text>

        <View style={styles.bottomRow}>
          <Text style={styles.priceText}>
            Rp {item.price.toLocaleString('id-ID')}
          </Text>

          <Pressable
            style={[
              styles.buyButton,
              { backgroundColor: item.isReady ? colors.primaryDark : colors.muted },
            ]}
            disabled={!item.isReady}
            onPress={(event) => { event.stopPropagation(); onAddToCart(item.name); }}
          >
            <Text style={styles.buyButtonText}>+ Beli</Text>
          </Pressable>
        </View>
        {!item.inventoryManaged ? <Text style={styles.referenceText}>Harga referensi · tunggu aktivasi Admin</Text> : null}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 14,
    width: '48.5%',
    minHeight: 300,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.card,
  },
  productImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.md,
    backgroundColor: colors.rose50,
    resizeMode: 'contain',
  },
  details: {
    flex: 1,
    marginTop: 8,
    justifyContent: 'space-between',
  },
  categoryRow: {
    flexWrap: 'wrap',
    gap: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primaryDeep,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    backgroundColor: colors.rose100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  heart: {
    fontSize: 18,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stockBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  stockText: {
    fontSize: 9,
    fontWeight: '800',
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 6,
  },
  ratingText: {
    fontSize: 11,
    color: '#B45309',
    fontWeight: '700',
    marginTop: 2,
  },
  bottomRow: {
    flexWrap: 'wrap',
    gap: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  referenceText: { fontSize: 10, color: colors.muted, marginTop: 4 },
  buyButton: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  buyButtonText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
});
