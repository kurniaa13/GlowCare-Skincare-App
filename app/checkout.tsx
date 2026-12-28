import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PageButton } from '@/components/PageButton';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { notify } from '@/lib/notify';
import { inRange, rule, validText } from '@/lib/validation';
import { getSkincareProducts } from '@/services/productService';
import { listDeliveryAddresses } from '@/services/deliveryAddressService';
import { pageStyles, colors, radius } from '@/styles';
import { getCart, saveCart, type CartLine } from '@/utils/cart';

const methods = ['QRIS', 'Transfer Bank', 'E-Wallet', 'COD'];
const SHIPPING = 15000;
const rp = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;
const input = { borderWidth: 1, borderColor: colors.rose200, borderRadius: radius.md, backgroundColor: colors.white, color: colors.text, padding: 12, marginBottom: 10 };

export default function Checkout() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ deliveryAddress?: string; deliveryRecipient?: string; deliveryPhone?: string }>();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [buyer, setBuyer] = useState(String(params.deliveryRecipient ?? user?.user_metadata?.callsign ?? user?.user_metadata?.name ?? ''));
  const [phone, setPhone] = useState(String(params.deliveryPhone ?? user?.user_metadata?.phone ?? ''));
  const [address, setAddress] = useState(String(params.deliveryAddress ?? ''));
  const [addressSource, setAddressSource] = useState('');
  const [addressWarning, setAddressWarning] = useState('');
  const [payment, setPayment] = useState(methods[0]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (params.deliveryAddress) {
      setAddress(params.deliveryAddress); setAddressSource('Alamat ini hanya berlaku untuk pesanan saat ini.');
      if (params.deliveryRecipient) setBuyer(params.deliveryRecipient);
      if (params.deliveryPhone) setPhone(params.deliveryPhone);
    }
  }, [params.deliveryAddress, params.deliveryRecipient, params.deliveryPhone]);

  const loadCheckout = useCallback(async () => {
    setLoading(true); setLoadError(''); setLines([]); setAddressWarning('');
    try {
      const [cart, catalog] = await Promise.all([getCart(), getSkincareProducts()]);
      const skipped = cart.filter((line) => { const p = catalog.find((item) => item.id === line.product.id); return !p?.isReady || line.qty > (p.stock ?? Infinity); });
      if (skipped.length) notify('Sebagian produk dilewati', `Stok tidak cukup atau belum aktif: ${skipped.map((line) => line.product.name).join(', ')}`);
      setLines(cart.flatMap((line) => {
        const product = catalog.find((item) => item.id === line.product.id);
        return product?.isReady && line.qty <= (product.stock ?? Infinity) ? [{ product, qty: line.qty }] : [];
      }));
      if (!params.deliveryAddress) {
        try {
          const saved = await listDeliveryAddresses();
          const main = saved.find((item) => item.is_default);
          if (main) { setAddress(main.address); setBuyer(main.recipient); setPhone(main.phone); setAddressSource('Alamat utama dari akun Supabase.'); }
          else setAddressSource(saved.length ? 'Belum ada alamat utama. Pilih alamat tersimpan atau isi alamat untuk pesanan ini.' : 'Belum ada alamat tersimpan. Isi alamat untuk pesanan ini atau tambahkan melalui Alamat Saya.');
        } catch (reason) {
          setAddressWarning(reason instanceof Error ? reason.message : 'Alamat tersimpan tidak dapat dimuat.');
          setAddressSource('Masukkan alamat manual untuk pesanan ini.');
        }
      }
    } catch (reason) { const message = reason instanceof Error ? reason.message : 'Data checkout gagal dimuat.'; setLoadError(message); notify('Gagal memuat checkout', message); }
    finally { setLoading(false); }
  }, [params.deliveryAddress]);
  useEffect(() => { void loadCheckout(); }, [loadCheckout]);
  const subtotal = lines.reduce((total, line) => total + line.product.price * line.qty, 0);

  const order = async () => {
    if (busy) return;
    if (!user) return notify('Sesi berakhir', 'Masuk kembali sebelum membuat pesanan.');
    if (!validText('buyer', buyer) || !/^0\d+$/.test(phone) || !inRange('phone', phone.length) || !validText('address', address)) {
      return notify('Periksa data', [rule('buyer', 'Nama'), rule('phone', 'Digit HP (diawali 0)'), rule('address', 'Karakter alamat')].join('\n'));
    }
    setBusy(true);
    try {
      const { error } = await supabase.from('orders').insert({
        buyer: buyer.trim(), phone: phone.trim(), address: address.trim(), payment,
        items: lines.map((line) => ({ id: line.product.id, stock: line.product.stock, name: line.product.name, price: line.product.price, qty: line.qty })),
        total: subtotal + SHIPPING,
        status: payment === 'COD' ? 'diproses' : 'menunggu_pembayaran',
      });
      if (error) throw error;
      const ordered = lines.map((line) => line.product.id);
      await saveCart((await getCart()).filter((line) => !ordered.includes(line.product.id)));
      router.replace('/orders' as any);
    } catch (error) { notify('Pesanan gagal', error instanceof Error ? error.message : 'Coba lagi beberapa saat.'); }
    finally { setBusy(false); }
  };

  return <ScrollView style={pageStyles.container} contentContainerStyle={[pageStyles.content, { paddingBottom: 160 }]} keyboardShouldPersistTaps="handled">
    <Text style={pageStyles.sectionTitle}>Alamat pengiriman</Text>
    <View style={pageStyles.card}>
      {!!addressSource && <Text style={pageStyles.mutedText}>{addressSource}</Text>}
      <TextInput style={input} placeholder="Nama penerima" value={buyer} onChangeText={setBuyer} />
      <TextInput style={input} placeholder="Nomor HP" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <TextInput style={[input, { minHeight: 92, textAlignVertical: 'top' }]} placeholder="Alamat lengkap untuk pesanan ini" multiline value={address} onChangeText={(value) => { setAddress(value); setAddressSource('Perubahan ini hanya berlaku untuk pesanan saat ini.'); }} />
      <PageButton title="Pilih atau kelola alamat tersimpan" variant="outline" onPress={() => router.push({ pathname: '/addresses', params: { mode: 'select' } })} />
      {!!addressWarning && <Text style={{ color: colors.dangerText, fontSize: 11, lineHeight: 16, marginTop: 8 }}>{addressWarning}</Text>}
    </View>
    <Text style={pageStyles.sectionTitle}>Metode pembayaran</Text>
    <View style={pageStyles.card}><Text style={pageStyles.mutedText}>Pilihan metode hanya dicatat pada pesanan. Pembayaran QRIS, transfer, dan e-wallet belum diproses di aplikasi.</Text></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{methods.map((method) => <PageButton key={method} title={method} variant={payment === method ? 'solid' : 'outline'} onPress={() => setPayment(method)} />)}</View>
    <Text style={pageStyles.sectionTitle}>Ringkasan</Text>
    <View style={pageStyles.card}>{lines.map((line) => <Text key={line.product.id} style={pageStyles.bodyText}>{line.qty}x {line.product.name}: {rp(line.product.price * line.qty)}</Text>)}<Text style={pageStyles.mutedText}>Ongkir: {rp(SHIPPING)}</Text><Text style={pageStyles.title}>Total {rp(subtotal + SHIPPING)}</Text></View>
    {loading && <Text style={pageStyles.mutedText}>Memeriksa stok produk...</Text>}
    {!!loadError && <Text style={{ color: colors.dangerText, marginBottom: 10 }}>{loadError}</Text>}
    {!!loadError && <PageButton title="Coba muat ulang" variant="outline" onPress={() => { void loadCheckout(); }} />}
    {!loading && lines.length === 0 && <Text style={pageStyles.mutedText}>Tidak ada produk tersedia untuk checkout. Kembali ke keranjang dan periksa stoknya.</Text>}
    <PageButton title={busy ? 'Membuat pesanan...' : 'Konfirmasi pesanan'} disabled={busy || loading || lines.length === 0} onPress={() => { void order(); }} />
  </ScrollView>;
}
