import { OrderReview } from '@/components/OrderReview';
import React, { useCallback, useState } from 'react';
import { ScrollView, Text, View, Alert, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { PageButton } from '@/components/PageButton';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { isAdmin } from '@/lib/role';
import { notify } from '@/lib/notify';
import { pageStyles } from '@/styles';

type Order = { id: string; buyer: string; phone: string; address: string; payment: string; total: number; status: string; user_id: string; created_at?: string; items: { id: string; name: string; qty: number }[] };
type Action = [label: string, next: string];
type OrderFilter = 'Semua' | 'Aktif' | 'Selesai';

const statusLabels: Record<string, string> = {
  menunggu_pembayaran: 'Menunggu pembayaran',
  menunggu_verifikasi: 'Menunggu verifikasi',
  diproses: 'Diproses',
  dikirim: 'Dikirim',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
};

function actions(status: string, admin: boolean): Action[] {
  if (admin) {
    const step: Record<string, Action> = {
      menunggu_verifikasi: ['Verifikasi Pembayaran', 'diproses'],
      diproses: ['Kirim Pesanan', 'dikirim'],
    };
    const open = !['selesai', 'dibatalkan', 'dikirim'].includes(status);
    return [...(step[status] ? [step[status]] : []), ...(open ? [['Batalkan', 'dibatalkan'] as Action] : [])];
  }
  if (status === 'menunggu_pembayaran') return [['Saya Sudah Bayar', 'menunggu_verifikasi'], ['Batalkan', 'dibatalkan']];
  return status === 'dikirim' ? [['Pesanan Diterima', 'selesai']] : [];
}

function inFilter(order: Order, filter: OrderFilter) {
  return filter === 'Semua' || (filter === 'Selesai' ? order.status === 'selesai' : !['selesai', 'dibatalkan'].includes(order.status));
}

export default function Orders() {
  const admin = isAdmin(useAuth().user);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<OrderFilter>('Semua');

  const load = useCallback(async () => {
    const res = await supabase.from('orders').select('*').order('created_at', { ascending: false });
    setError(res.error?.message ?? '');
    if (!res.error) setOrders(res.data as Order[]);
  }, []);

  // Segarkan tiap 5 detik supaya HP admin dan HP user tetap sinkron.
  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 5000);
      return () => clearInterval(timer);
    }, [load])
  );

  const move = async (id: string, status: string) => {
    const { data, error } = await supabase.from('orders').update({ status }).eq('id', id).select('id');
    if (error || !data?.length) notify('Gagal', error?.message ?? 'Status tidak berubah. Periksa hak akses lalu muat ulang.');
    else if (status === 'selesai') notify('Pesanan selesai', 'Kamu bisa memberi ulasan di pesanan ini.');
    load();
  };
  const confirmCancel = (id: string) => {
    if (Platform.OS === 'web') { if (window.confirm('Batalkan pesanan ini?')) move(id, 'dibatalkan'); return; }
    Alert.alert('Batalkan pesanan?', 'Status tidak bisa dikembalikan.', [{ text: 'Tidak', style: 'cancel' }, { text: 'Batalkan pesanan', style: 'destructive', onPress: () => move(id, 'dibatalkan') }]);
  };
  const visibleOrders = (orders ?? []).filter((order) => inFilter(order, filter));

  return (
    <ScrollView style={pageStyles.container} contentContainerStyle={[pageStyles.content, { paddingBottom: 40 }]}>
      <Text style={pageStyles.title}>{admin ? 'Pesanan masuk' : 'Pesanan saya'}</Text>
      <Text style={pageStyles.subtitle}>{admin ? 'Pantau dan perbarui status pesanan pelanggan.' : 'Lihat perkembangan pesananmu di sini.'}</Text>
      {<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16, marginBottom: 8 }}>
        {(['Semua', 'Aktif', 'Selesai'] as OrderFilter[]).map((item) => <PageButton key={item} title={`${item} (${(orders ?? []).filter((order) => inFilter(order, item)).length})`} variant={filter === item ? 'solid' : 'outline'} onPress={() => setFilter(item)} />)}
      </View>}
      {!!error && <Text style={pageStyles.bodyText}>Gagal memuat: {error}</Text>}
      {orders?.length === 0 && <View style={[pageStyles.card, { marginTop: 16 }]}><Text style={pageStyles.sectionTitle}>Belum ada pesanan</Text><Text style={pageStyles.mutedText}>Pesanan yang dibuat akan muncul di sini.</Text></View>}
      {orders && orders.length > 0 && visibleOrders.length === 0 && <Text style={[pageStyles.mutedText, { marginTop: 16 }]}>Belum ada pesanan pada kategori ini.</Text>}
      {!orders && !error && <Text style={pageStyles.mutedText}>Memuat pesanan...</Text>}
      {visibleOrders.map((o) => (
        <View key={o.id} style={pageStyles.card}>
          <Text style={pageStyles.subtitle}>#{o.id.slice(0, 8).toUpperCase()} · {statusLabels[o.status] ?? o.status}</Text>
          {o.created_at && <Text style={pageStyles.mutedText}>{new Date(o.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>}
          {o.items.map((i) => <View key={`${o.id}-${i.id}`}>
            <Text style={pageStyles.bodyText}>{i.qty}x {i.name}</Text>
            {o.status === 'selesai' && <OrderReview productId={i.id} userId={o.user_id} name={o.buyer} readOnly={admin} />}
          </View>)}
          <Text style={pageStyles.sectionTitle}>Rp {o.total.toLocaleString('id-ID')} ({o.payment})</Text>
          {admin && <Text style={pageStyles.mutedText}>{o.buyer}, {o.phone}{'\n'}{o.address}</Text>}
          {!admin && o.status === 'menunggu_pembayaran' && (
            <Text style={pageStyles.mutedText}>Pembayaran belum diproses di aplikasi. Tunggu konfirmasi admin sebelum melakukan pembayaran.</Text>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {actions(o.status, admin).map(([label, next]) => (
              <PageButton key={next} title={label} variant={next === 'dibatalkan' ? 'outline' : 'solid'} onPress={() => next === 'dibatalkan' ? confirmCancel(o.id) : move(o.id, next)} />
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
