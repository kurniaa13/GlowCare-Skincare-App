import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PageButton } from '@/components/PageButton';
import { Loading } from '@/components/Loading';
import { ErrorMessage } from '@/components/ErrorMessage';
import { notify } from '@/lib/notify';
import { inRange, rule, validText } from '@/lib/validation';
import { saveProduct } from '@/services/adminProductService';
import { getSkincareProducts } from '@/services/productService';
import { pageStyles, colors, radius } from '@/styles';
import type { ProductCategory, SkincareProduct } from '@/types';

const categories: ProductCategory[] = ['Serum', 'Moisturizer', 'Sunscreen', 'Cleanser', 'Makeup', 'Nails', 'Fragrance', 'Beauty'];
const empty = { id: '', name: '', category: 'Serum' as ProductCategory, price: '', stock: '', image: '' };

export default function AdminProducts() {
  const [items, setItems] = useState<SkincareProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<typeof empty | null>(null);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('Semua');
  const [limit, setLimit] = useState(20);
  const load = useCallback(() => {
    setError(null);
    return getSkincareProducts()
      .then(setItems)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    if (!form || saving) return;
    const price = Number(form.price);
    const stock = Number(form.stock);
    if (!form.price.trim() || !form.stock.trim() || !validText('productName', form.name) || !inRange('price', price) || !inRange('stock', stock) || !(form.image.startsWith('http') || form.image.startsWith('data:image/'))) {
      return notify('Periksa isian', [rule('productName', 'Karakter nama'), rule('price', 'Harga'), rule('stock', 'Stok'), 'Gambar berupa URL http'].join('\n'));
    }
    const old = items.find((p) => p.id === form.id);
    setSaving(true);
    try {
      await saveProduct({
        ...old,
        id: form.id || `adm-${Date.now()}`,
        name: form.name.trim(),
        category: form.category,
        price,
        stock,
        isReady: stock > 0,
        image: form.image.trim(),
        rating: old?.rating ?? 0,
      });
      setForm(null);
      await load();
    } catch (e) {
      notify('Gagal menyimpan', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = (p: SkincareProduct) => {
    const run = () => saveProduct(p, true).then(load).catch((e: Error) => notify('Gagal menghapus', e.message));
    if (Platform.OS === 'web') {
      if (window.confirm(`Hapus ${p.name}?`)) run();
      return;
    }
    Alert.alert('Hapus produk?', p.name, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: run },
    ]);
  };

  const field = (key: 'name' | 'price' | 'stock' | 'image', label: string, numeric = false) => (
    <View>
      <Text style={pageStyles.mutedText}>{label}</Text>
      <TextInput
        style={s.input}
        value={form![key]}
        onChangeText={(v) => setForm({ ...form!, [key]: v })}
        keyboardType={numeric ? 'number-pad' : 'default'}
        autoCapitalize={key === 'image' ? 'none' : 'sentences'}
      />
    </View>
  );

  const low = (p: SkincareProduct) => !!p.inventoryManaged && (p.stock ?? 0) <= 5;
  const filters: [string, (p: SkincareProduct) => boolean][] = [['Semua', () => true], ['Aktif', (p) => !!p.inventoryManaged], ['Belum aktif', (p) => !p.inventoryManaged], ['Stok menipis', low]];
  const match = filters.find(([name]) => name === status)![1];
  const shown = items.filter((p) => match(p) && p.name.toLowerCase().includes(query.trim().toLowerCase()));
  // Sekali tekan: pakai harga referensi dan stok awal 10 agar produk bisa dibeli.
  const activate = (p: SkincareProduct) => saveProduct({ ...p, stock: 10, inventoryManaged: true }).then(load).catch((e: Error) => notify('Gagal mengaktifkan', e.message));
  if (loading) return <Loading message="Memuat produk..." />;

  return (
    <ScrollView style={pageStyles.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      {form ? (
        <>
          <Text style={pageStyles.title}>{form.id ? 'Ubah Produk' : 'Tambah Produk'}</Text>
          {field('name', 'Nama produk')}
          <View style={s.actions}>
            {categories.map((c) => (
              <PageButton key={c} title={c} variant={form.category === c ? 'solid' : 'outline'} onPress={() => setForm({ ...form, category: c })} />
            ))}
          </View>
          {field('price', 'Harga (Rp)', true)}
          {field('stock', 'Stok', true)}
          {field('image', 'URL gambar')}
          <PageButton title={saving ? 'Menyimpan...' : 'Simpan'} disabled={saving} onPress={submit} />
          <PageButton title="Batal" variant="outline" onPress={() => setForm(null)} />
        </>
      ) : error ? (
        <ErrorMessage message={error} onRetry={load} />
      ) : (
        <>
          <PageButton title="+ Tambah Produk" onPress={() => setForm(empty)} />
          <TextInput style={s.input} value={query} onChangeText={(v) => { setQuery(v); setLimit(20); }} placeholder="Cari nama produk" placeholderTextColor={colors.muted} />
          <View style={s.actions}>
            {filters.map(([name, test]) => <PageButton key={name} title={`${name} (${items.filter(test).length})`} variant={status === name ? 'solid' : 'outline'} onPress={() => { setStatus(name); setLimit(20); }} />)}
          </View>
          {shown.length === 0 && <Text style={pageStyles.mutedText}>Tidak ada produk yang cocok.</Text>}
          {shown.slice(0, limit).map((p) => (
            <View key={p.id} style={pageStyles.card}>
              <View style={s.row}>
                <Image source={{ uri: p.image }} style={s.image} />
                <View style={s.flex}>
                  <Text style={s.name}>{p.name}</Text>
                  <Text style={[s.badge, !p.inventoryManaged ? s.off : low(p) ? s.warn : s.ok]}>{!p.inventoryManaged ? 'Belum aktif' : (p.stock ?? 0) === 0 ? 'Stok habis' : low(p) ? 'Stok menipis' : 'Aktif'}</Text>
                  <Text style={pageStyles.mutedText}>Stok: {p.inventoryManaged ? p.stock ?? 0 : '-'}</Text>
                  {!p.inventoryManaged && p.price > 0 && <PageButton title="Aktifkan (stok 10)" onPress={() => { void activate(p); }} />}
                  <Text style={pageStyles.mutedText}>{p.category} | {p.inventoryManaged ? 'Harga transaksi Supabase' : 'Harga referensi DummyJSON'}</Text>
                  <Text style={pageStyles.mutedText}>Rp {p.price.toLocaleString('id-ID')} | {p.inventoryManaged ? `Stok ${p.stock ?? 0}` : 'Belum diaktifkan untuk transaksi'}</Text>
                </View>
              </View>
              <View style={s.actions}>
                <PageButton
                  title="Ubah"
                  variant="outline"
                  onPress={() => setForm({ id: p.id, name: p.name, category: p.category, price: p.inventoryManaged ? String(p.price) : '', stock: p.inventoryManaged ? String(p.stock ?? 0) : '', image: p.image })}
                />
                <PageButton title="Hapus" variant="outline" onPress={() => remove(p)} />
              </View>
            </View>
          ))}
          {shown.length > limit && <PageButton title="Tampilkan lebih banyak" variant="outline" onPress={() => setLimit(limit + 20)} />}
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  content: { padding: 18, paddingBottom: 40, gap: 12, width: '100%', maxWidth: 760, alignSelf: 'center' },
  name: { fontSize: 14, fontWeight: '800', color: colors.text },
  badge: { alignSelf: 'flex-start', fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginVertical: 4, overflow: 'hidden' },
  ok: { backgroundColor: '#DCFCE7', color: '#166534' }, warn: { backgroundColor: '#FEF3C7', color: '#92400E' }, off: { backgroundColor: '#F3F4F6', color: '#4B5563' },
  input: { marginTop: 4, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.rose200, backgroundColor: colors.white, color: colors.text },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  image: { width: 72, height: 72, borderRadius: radius.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
});
