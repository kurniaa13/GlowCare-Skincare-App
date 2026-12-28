import React, { useCallback, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { PageButton } from '@/components/PageButton';
import { useAuth } from '@/context/AuthContext';
import { isAdmin } from '@/lib/role';
import { supabase } from '@/lib/supabase';
import * as Notifications from 'expo-notifications';
import { ANDROID_CHANNEL_ID, ensureAndroidChannel, ensureNotificationPermission, isNotificationSupported } from '@/lib/notificationService';
import { notify } from '@/lib/notify';
import { pageStyles } from '@/styles';

const treatments = [
  { name: 'Facial Hydrating', price: 'Rp150.000', minutes: 60, desc: 'Membersihkan dan melembapkan wajah.', image: require('@/assets/images/facial.jpg') },
  { name: 'Gentle Peeling', price: 'Rp200.000', minutes: 45, desc: 'Mengangkat sel kulit mati secara lembut.', image: require('@/assets/images/peeling.jpg') },
  { name: 'Glow Treatment', price: 'Rp250.000', minutes: 75, desc: 'Masker dan serum agar kulit tampak segar.', image: require('@/assets/images/glow.jpg') },
];
const times = ['10:00', '13:00', '15:00', '17:00'];
type Booking = { id: string; customer_name: string; treatment: string; booking_date: string; booking_time: string; status: string };

const reminderTime = (b: Booking) => new Date(new Date(`${b.booking_date}T${b.booking_time}:00`).getTime() - 60 * 60 * 1000);

// Jadwalkan pengingat untuk booking aktif, batalkan untuk yang sudah selesai atau dibatalkan.
async function syncReminders(list: Booking[]) {
  if (!isNotificationSupported) return;
  const active = list.filter((b) => (b.status === 'menunggu' || b.status === 'dikonfirmasi') && reminderTime(b).getTime() > Date.now());
  for (const b of list) await Notifications.cancelScheduledNotificationAsync(`booking-${b.id}`);
  if (!active.length) return;
  await ensureAndroidChannel();
  if (!(await ensureNotificationPermission())) return;
  for (const b of active) {
    await Notifications.scheduleNotificationAsync({
      identifier: `booking-${b.id}`,
      content: { title: 'Treatment 1 jam lagi', body: `${b.treatment} jam ${b.booking_time}. Sampai jumpa di outlet!`, data: { screen: '/treatments' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminderTime(b), channelId: ANDROID_CHANNEL_ID },
    });
  }
}

const pad = (n: number) => String(n).padStart(2, '0');
function nextDays() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i + 1);
    return { value: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}` };
  });
}
const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 6 } as const;

export default function Treatments() {
  const { session } = useAuth();
  const admin = isAdmin(session?.user ?? null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selected, setSelected] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('treatment_bookings').select('*').order('booking_date');
    if (error) notify('Jadwal belum bisa dimuat', error.message);
    else {
      const list = (data ?? []) as Booking[];
      setBookings(list);
      // Admin melihat booking orang lain, jadi pengingat hanya untuk customer.
      if (!admin) await syncReminders(list).catch(() => notify('Pengingat gagal diatur', 'Booking tetap tersimpan. Periksa izin notifikasi.'));
    }
  }, [admin]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const book = async () => {
    if (!date || !time) return notify('Belum lengkap', 'Pilih tanggal dan jam dulu.');
    setBusy(true);
    const name = String(session?.user.user_metadata?.full_name || session?.user.email?.split('@')[0] || 'Customer');
    const { error } = await supabase.from('treatment_bookings').insert({ customer_name: name, treatment: selected, booking_date: date, booking_time: time });
    setBusy(false);
    if (error) return notify('Booking gagal', error.code === '23505' ? 'Jadwal itu sudah terisi. Pilih jam lain.' : error.message);
    notify('Booking terkirim', 'Menunggu konfirmasi admin. Pengingat akan muncul 1 jam sebelum jadwal.');
    setSelected(''); setDate(''); setTime(''); void load();
  };
  const update = async (id: string, status: string) => {
    const { error } = await supabase.from('treatment_bookings').update({ status }).eq('id', id);
    if (error) notify('Gagal', error.message);
    void load();
  };

  return <ScrollView style={pageStyles.container} contentContainerStyle={pageStyles.content}>
    {!admin && treatments.map((t) => <View key={t.name} style={pageStyles.card}>
      <Image source={t.image} style={{ width: '100%', height: 160, borderRadius: 14, marginBottom: 10 }} />
      <Text style={pageStyles.title}>{t.name}</Text>
      <Text style={pageStyles.bodyText}>{t.desc}</Text>
      <Text style={pageStyles.mutedText}>{t.minutes} menit · {t.price} · bayar di outlet</Text>
      {selected === t.name ? <View>
        <View style={row}>{nextDays().map((d) => <PageButton key={d.value} title={d.label} variant={date === d.value ? 'solid' : 'outline'} onPress={() => setDate(d.value)} />)}</View>
        <View style={row}>{times.map((h) => <PageButton key={h} title={h} variant={time === h ? 'solid' : 'outline'} onPress={() => setTime(h)} />)}</View>
        <PageButton title={busy ? 'Mengirim...' : 'Konfirmasi booking'} onPress={() => { if (!busy) void book(); }} />
      </View> : <PageButton title="Pilih jadwal" onPress={() => { setSelected(t.name); setDate(''); setTime(''); }} />}
    </View>)}
    <Text style={pageStyles.title}>{admin ? 'Semua booking' : 'Booking saya'}</Text>
    {bookings.length === 0 && <Text style={pageStyles.mutedText}>Belum ada booking.</Text>}
    {bookings.map((b) => <View key={b.id} style={pageStyles.card}>
      <Text style={pageStyles.bodyText}>{b.treatment}{admin ? ` · ${b.customer_name}` : ''}</Text>
      <Text style={pageStyles.mutedText}>{b.booking_date} · {b.booking_time} · {b.status}</Text>
      {!admin && (b.status === 'menunggu' || b.status === 'dikonfirmasi') && reminderTime(b).getTime() > Date.now() && <Text style={pageStyles.mutedText}>Pengingat jam {pad(reminderTime(b).getHours())}:00</Text>}
      <View style={row}>
        {admin && b.status === 'menunggu' && <PageButton title="Konfirmasi" onPress={() => { void update(b.id, 'dikonfirmasi'); }} />}
        {admin && b.status === 'dikonfirmasi' && <PageButton title="Tandai selesai" onPress={() => { void update(b.id, 'selesai'); }} />}
        {(b.status === 'menunggu' || b.status === 'dikonfirmasi') && <PageButton title="Batalkan" variant="outline" onPress={() => { void update(b.id, 'dibatalkan'); }} />}
      </View>
    </View>)}
  </ScrollView>;
}
