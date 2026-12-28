import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { PageButton } from '@/components/PageButton';
import { ErrorMessage } from '@/components/ErrorMessage';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { notify } from '@/lib/notify';
import { rule, validText } from '@/lib/validation';
import { hasCompletedPurchaseForProduct } from '@/services/reviewEligibility';
import { pageStyles, colors } from '@/styles';

type Review = { user_id: string; name: string; rating: number; body: string };

export function Reviews({ productId }: { productId: string }) {
  const { user } = useAuth();
  const [list, setList] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [eligibilityError, setEligibilityError] = useState('');
  const [canReview, setCanReview] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    setEligibilityError('');
    setCanReview(false);
    try {
      const [reviewsResult, ordersResult] = await Promise.all([
        supabase.from('reviews').select('*').eq('product_id', productId),
        user
          ? supabase.from('orders').select('user_id,status,items').eq('user_id', user.id).eq('status', 'selesai')
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (reviewsResult.error) throw reviewsResult.error;
      setList((reviewsResult.data as Review[] | null) ?? []);
      if (ordersResult.error) {
        setEligibilityError(`Status pembelian tidak dapat diverifikasi: ${ordersResult.error.message}`);
      } else {
        setCanReview(!!user && hasCompletedPurchaseForProduct(ordersResult.data ?? [], user.id, productId));
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Review tidak dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [productId, user]);
  useEffect(() => { void load(); }, [load]);

  const send = async () => {
    if (!user) return notify('Login diperlukan', 'Masuk untuk mengirim review.');
    if (!canReview) return notify('Belum memenuhi syarat', 'Review tersedia setelah pembelian produk selesai.');
    if (!validText('review', body)) return notify('Periksa ulasan', rule('review', 'Jumlah karakter'));
    if (sending) return;
    setSending(true);
    try {
      const { error } = await supabase.from('reviews').upsert({
        product_id: productId,
        user_id: user.id,
        name: user.user_metadata?.callsign ?? 'Sahabat Glow',
        rating,
        body: body.trim(),
      });
      if (error) throw error;
      setBody('');
      notify('Review tersimpan', 'Terima kasih sudah berbagi pengalaman.');
      await load();
    } catch (error) {
      notify('Gagal mengirim review', error instanceof Error ? error.message : 'Coba lagi beberapa saat.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View>
      <Text style={pageStyles.sectionTitle}>Review ({list.length})</Text>
      {loading && <ActivityIndicator color={colors.primaryDark} />}
      {!!errorMessage && <ErrorMessage message={errorMessage} onRetry={() => { void load(); }} />}
      {list.map((review) => (
        <View key={review.user_id} style={pageStyles.card}>
          <Text style={pageStyles.subtitle}>{review.name} {'★'.repeat(review.rating)}</Text>
          <Text style={pageStyles.bodyText}>{review.body}</Text>
        </View>
      ))}
      {!loading && !canReview && !eligibilityError && <Text style={pageStyles.mutedText}>Review dapat diberikan setelah pesanan produk ini selesai.</Text>}
      {!!eligibilityError && <ErrorMessage message={eligibilityError} onRetry={() => { void load(); }} />}
      {!loading && canReview && <>
        <Text style={pageStyles.subtitle}>Tulis Review</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[1, 2, 3, 4, 5].map((value) => (
            <Pressable key={value} accessibilityRole="button" accessibilityLabel={`Beri rating ${value}`} accessibilityState={{ selected: rating === value }} onPress={() => setRating(value)} hitSlop={8}>
              <Text style={{ fontSize: 28, color: value <= rating ? colors.gold : '#D1D5DB' }}>★</Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          style={[pageStyles.card, { color: colors.text }]}
          placeholder="Bagikan pengalamanmu (10 sampai 300 karakter)"
          multiline
          maxLength={300}
          value={body}
          onChangeText={setBody}
        />
        <PageButton title={sending ? 'Mengirim...' : 'Kirim Review'} disabled={sending} onPress={send} />
      </>}
    </View>
  );
}
