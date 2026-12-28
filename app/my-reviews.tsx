import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { getSkincareProducts } from '@/services/productService';
import type { SkincareProduct } from '@/types';
import { colors, pageStyles, radius } from '@/styles';

type ReviewRow = { product_id: string; rating: number; body: string; name?: string };
export default function MyReviewsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [products, setProducts] = useState<SkincareProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError('');
    try {
      const [result, catalog] = await Promise.all([
        supabase.from('reviews').select('product_id,rating,body,name').eq('user_id', user.id),
        getSkincareProducts(),
      ]);
      if (result.error) throw result.error;
      setReviews((result.data ?? []) as ReviewRow[]); setProducts(catalog);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Ulasan gagal dimuat.'); }
    finally { setLoading(false); }
  }, [user]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  return <ScrollView style={pageStyles.container} contentContainerStyle={pageStyles.content}>
    <Text style={pageStyles.title}>Ulasan saya</Text><Text style={pageStyles.subtitle}>Ulasan yang dikirim dari akun ini</Text>
    {loading ? <View style={s.card}><Text style={pageStyles.mutedText}>Memuat ulasan...</Text></View> : error ? <View style={s.card}><Text style={s.error}>{error}</Text><Pressable onPress={() => { void load(); }}><Text style={s.link}>Coba lagi</Text></Pressable></View> : reviews.length === 0 ? <View style={s.card}><Text style={pageStyles.sectionTitle}>Belum ada ulasan</Text><Text style={pageStyles.mutedText}>Ulasan produk yang kamu kirim akan tampil di sini.</Text></View> : reviews.map((review, index) => {
      const product = products.find((item) => item.id === review.product_id);
      return <Pressable key={`${review.product_id}-${index}`} style={s.card} onPress={() => { if (product) router.push({ pathname: '/product/[id]', params: { id: product.id } }); }}>
        <Text style={s.name}>{product?.name ?? 'Produk tidak tersedia'}</Text><Text style={s.stars}>{'★'.repeat(Math.max(0, Math.min(5, review.rating)))}{'☆'.repeat(5 - Math.max(0, Math.min(5, review.rating)))}</Text><Text style={s.body}>{review.body}</Text>{!!product && <Text style={s.link}>Lihat produk ›</Text>}
      </Pressable>;
    })}
  </ScrollView>;
}
const s = StyleSheet.create({ card: { backgroundColor: colors.white, borderColor: colors.line, borderWidth: 1, borderRadius: radius.md, padding: 14, marginTop: 12 }, name: { color: colors.text, fontSize: 14, fontWeight: '800' }, stars: { color: colors.primaryDark, fontSize: 15, marginTop: 5 }, body: { color: colors.text, fontSize: 13, lineHeight: 19, marginTop: 5 }, link: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', marginTop: 10 }, error: { color: colors.dangerText, fontSize: 12 } });
