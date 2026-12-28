import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePathname, useRouter } from 'expo-router';
import { colors } from '@/styles';
import { NavGlyph, type NavGlyphName } from '@/components/NavGlyph';

const tabs: { icon: NavGlyphName; label: string; path: string }[] = [
  { icon: 'home', label: 'Beranda', path: '/' },
  { icon: 'products', label: 'Produk', path: '/catalog' },
  { icon: 'cart', label: 'Keranjang', path: '/cart' },
  { icon: 'account', label: 'Akun', path: '/account' },
];

export function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  return <SafeAreaView edges={['bottom']} style={s.safeArea}><View style={s.bar}>
    {tabs.map((tab) => {
      const active = tab.path === '/' ? pathname === '/' : pathname === tab.path || pathname.startsWith(`${tab.path}/`);
      const color = active ? colors.primaryDark : colors.muted;
      return <Pressable
        key={tab.label}
        accessibilityRole="button"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected: active }}
        style={({ pressed }) => [s.tab, pressed && s.pressed]}
        onPress={() => { if (!active) router.replace(tab.path as any); }}
      >
        <View style={[s.indicator, active && s.indicatorActive]} />
        <NavGlyph name={tab.icon} color={color} />
        <Text numberOfLines={1} adjustsFontSizeToFit style={[s.label, { color }]}>{tab.label}</Text>
      </Pressable>;
    })}
  </View></SafeAreaView>;
}

const s = StyleSheet.create({
  safeArea: { backgroundColor: colors.white },
  bar: { flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line, paddingHorizontal: 3, paddingTop: 2 },
  tab: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', minHeight: 55, paddingHorizontal: 1, paddingBottom: 2 },
  pressed: { opacity: 0.72 },
  indicator: { width: 18, height: 3, borderRadius: 2, backgroundColor: 'transparent', marginBottom: 3 },
  indicatorActive: { backgroundColor: colors.primaryDark },
  label: { fontSize: 9, fontWeight: '700', marginTop: 1 },
});
