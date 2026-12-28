import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import type { User } from '@supabase/supabase-js';
import { HeaderBanner } from '@/components/HeaderBanner';
import { PageButton } from '@/components/PageButton';
import { colors, radius, shadow } from '@/styles';
import { supabase } from '@/lib/supabase';
import { getSkincareProducts } from '@/services/productService';

type Item = [icon: string, title: string, desc: string, path: string];
const customerActions: Item[] = [
  ['❀', 'Treatment', 'Booking facial', '/treatments'],
  ['▤', 'Pesanan', 'Status belanja', '/orders'],
  ['♡', 'Favorit', 'Produk tersimpan', '/favorites'],
  ['◷', 'Rutinitas', 'Jadwal perawatan', '/modul4-missions'],
  ['⌖', 'Outlet', 'Temukan GlowSpa', '/location'],
  ['◌', 'Pengingat', 'Atur notifikasi', '/local'],
];

export function RoleHome({ user, admin, inCart, onSignOut }: { user: User | null; admin: boolean; inCart: number; onSignOut: () => void }) {
  const [stats, setStats] = useState<{ products: number; stock: number; orders: number; pending: number; low: number } | null>(null);
  const router = useRouter();
  const name = user?.user_metadata?.callsign ?? user?.user_metadata?.name ?? (admin ? 'Admin' : 'Sahabat Glow');
  useEffect(() => {
    if (!admin) return;
    let active = true;
    Promise.all([getSkincareProducts(), supabase.from('orders').select('status')]).then(([products, orders]) => {
      if (orders.error) throw orders.error;
      if (active) setStats({ products: products.length, stock: products.reduce((total, item) => total + (item.stock ?? 0), 0), orders: orders.data?.length ?? 0,
        pending: (orders.data ?? []).filter((o) => o.status === 'menunggu_verifikasi' || o.status === 'diproses').length,
        low: products.filter((p) => p.inventoryManaged && (p.stock ?? 0) <= 5).length });
    }).catch(() => { if (active) setStats(null); });
    return () => { active = false; };
  }, [admin]);

  return (
    <View style={s.wrap}>
      <View style={s.header}>
        <View style={s.avatar}><Text style={s.avatarText}>{String(name).charAt(0).toUpperCase()}</Text></View>
        <View style={s.flex}>
          <Text style={s.eyebrow}>{admin ? 'GLOWSPA CARE · ADMIN' : 'GLOWSPA CARE'}</Text>
          <Text style={s.hello} numberOfLines={1}>{admin ? 'Selamat datang,' : 'Halo,'} {name}</Text>
        </View>
        {!admin && <Pressable accessibilityRole="button" accessibilityLabel="Buka keranjang" style={s.bag} onPress={() => router.push('/cart' as any)}>
          <Text style={s.bagText}>♧</Text>{inCart > 0 && <Text style={s.count}>{inCart}</Text>}
        </Pressable>}
      </View>
      {admin ? (
        <View style={s.adminCard}>
          <Text style={s.adminTitle}>Ringkasan operasional</Text>
          <Text style={s.adminBody}>Kelola katalog dan pantau pesanan terbaru dari satu tempat.</Text>
          <View style={[s.stats, { flexWrap: 'wrap' }]}>
            {([['Perlu diproses', stats?.pending], ['Stok menipis (≤5)', stats?.low], ['Total pesanan', stats?.orders], ['Produk', stats?.products], ['Stok total', stats?.stock]] as const).map(([label, value]) => (
              <View key={label} style={[s.stat, { minWidth: '30%' }]}><Text style={s.statValue}>{value ?? '—'}</Text><Text style={s.statLabel}>{label}</Text></View>
            ))}
          </View>
          <View style={s.adminActions}>
            <Pressable style={s.adminButton} onPress={() => router.push('/admin-products' as any)}><Text style={s.adminButtonText}>Kelola produk</Text></Pressable>
            <Pressable style={s.adminButtonAlt} onPress={() => router.push('/orders' as any)}><Text style={s.adminButtonAltText}>Lihat pesanan</Text></Pressable>
          </View>
          <Pressable style={s.explorerLink} onPress={() => router.push('/character-explorer' as any)}><Text style={s.adminButtonAltText}>Buka Character Explorer</Text></Pressable>
          <PageButton title="Booking treatment" onPress={() => router.push('/treatments' as any)} />
          <PageButton title="Keluar" variant="outline" onPress={onSignOut} />
        </View>
      ) : <HeaderBanner />}
      {!admin && <View style={s.grid}>{customerActions.map(([icon, title, desc, path]) => (
        <Pressable key={path} style={s.tile} onPress={() => router.push(path as any)}>
          <Text style={s.icon}>{icon}</Text><Text style={s.title}>{title}</Text><Text style={s.desc}>{desc}</Text>
        </Pressable>
      ))}</View>}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 16, marginBottom: 20 }, flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 4 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.rose100, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.rose200 },
  avatarText: { color: colors.primaryDark, fontSize: 19, fontWeight: '800' }, eyebrow: { color: colors.primaryDark, fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  hello: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 3 },
  bag: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderColor: colors.line, borderWidth: 1 }, bagText: { color: colors.primaryDark, fontSize: 21 },
  count: { position: 'absolute', right: -3, top: -4, minWidth: 17, textAlign: 'center', color: colors.white, fontSize: 10, fontWeight: '800', backgroundColor: colors.primaryDark, borderRadius: 10, overflow: 'hidden' },
  adminCard: { padding: 18, borderRadius: radius.lg, backgroundColor: colors.rose100, borderWidth: 1, borderColor: colors.rose200, gap: 7 }, adminTitle: { fontSize: 18, fontWeight: '800', color: colors.primaryDark }, adminBody: { fontSize: 13, lineHeight: 19, color: colors.text },
  stats: { flexDirection: 'row', gap: 8, marginTop: 8 }, stat: { flex: 1, padding: 10, backgroundColor: colors.white, borderRadius: radius.md }, statValue: { fontSize: 16, fontWeight: '800', color: colors.primaryDark }, statLabel: { fontSize: 10, color: colors.muted, marginTop: 2 },
  adminActions: { flexDirection: 'row', gap: 9, marginTop: 9 }, adminButton: { flex: 1, padding: 12, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.primaryDark }, adminButtonText: { color: colors.white, fontSize: 12, fontWeight: '800' }, adminButtonAlt: { flex: 1, padding: 12, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.white }, adminButtonAltText: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' },
  explorerLink: { padding: 12, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.white },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, tile: { flexBasis: '47%', flexGrow: 1, padding: 13, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, ...shadow.soft }, icon: { fontSize: 20, color: colors.primaryDark, marginBottom: 5 }, title: { fontSize: 13, fontWeight: '800', color: colors.text }, desc: { fontSize: 11, color: colors.muted, marginTop: 3 },
});
