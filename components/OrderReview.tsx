import React, { useCallback, useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { PageButton } from '@/components/PageButton';
import { notify } from '@/lib/notify';
import { supabase } from '@/lib/supabase';
import { rule, validText } from '@/lib/validation';
import { colors, pageStyles } from '@/styles';

type Review = { rating: number; body: string };

// Ulasan untuk satu produk di pesanan yang sudah selesai.
export function OrderReview({ productId, userId, name, readOnly }: { productId: string; userId: string; name: string; readOnly: boolean }) {
  const [saved, setSaved] = useState<Review | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('reviews').select('rating,body').eq('product_id', productId).eq('user_id', userId).maybeSingle();
    if (!error) setSaved(data as Review | null);
  }, [productId, userId]);
  useEffect(() => { void load(); }, [load]);

  const send = async () => {
    if (!validText('review', body)) return notify('Periksa ulasan', rule('review', 'Jumlah karakter'));
    setSending(true);
    const { error } = await supabase.from('reviews').upsert({ product_id: productId, user_id: userId, name, rating, body: body.trim() });
    setSending(false);
    if (error) return notify('Gagal mengirim ulasan', error.message);
    setOpen(false);
    void load();
  };

  if (saved === undefined) return null;
  if (saved) return <Text style={pageStyles.mutedText}>{'★'.repeat(saved.rating)} {saved.body}</Text>;
  if (readOnly) return <Text style={pageStyles.mutedText}>Belum ada ulasan.</Text>;
  if (!open) return <PageButton title="Beri ulasan" variant="outline" onPress={() => setOpen(true)} />;
  return <View style={{ gap: 8 }}>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {[1, 2, 3, 4, 5].map((v) => <Text key={v} accessibilityRole="button" accessibilityLabel={`Beri rating ${v}`} onPress={() => setRating(v)} style={{ fontSize: 28, color: v <= rating ? colors.gold : '#D1D5DB' }}>★</Text>)}
    </View>
    <TextInput style={[pageStyles.card, { color: colors.text }]} placeholder="Bagikan pengalamanmu (10 sampai 300 karakter)" multiline maxLength={300} value={body} onChangeText={setBody} />
    <PageButton title={sending ? 'Mengirim...' : 'Kirim ulasan'} disabled={sending} onPress={() => { void send(); }} />
  </View>;
}
