import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export type NavGlyphName = 'home' | 'products' | 'cart' | 'favorites' | 'orders' | 'account';

export function NavGlyph({ name, color }: { name: NavGlyphName; color: string }) {
  if (name === 'home') return <View style={s.frame}>
    <View style={[s.roofLeft, { borderColor: color }]} />
    <View style={[s.roofRight, { borderColor: color }]} />
    <View style={[s.house, { borderColor: color }]}><View style={[s.door, { borderColor: color }]} /></View>
  </View>;
  if (name === 'products') return <View style={[s.frame, s.grid]}>
    {[0, 1, 2, 3].map((key) => <View key={key} style={[s.tile, { borderColor: color }]} />)}
  </View>;
  if (name === 'cart') return <View style={s.frame}>
    <View style={[s.cartHandle, { backgroundColor: color }]} />
    <View style={[s.basket, { borderColor: color }]} />
    <View style={[s.wheel, s.wheelLeft, { borderColor: color }]} />
    <View style={[s.wheel, s.wheelRight, { borderColor: color }]} />
  </View>;
  if (name === 'orders') return <View style={[s.receipt, { borderColor: color }]}>
    <View style={[s.receiptLine, { backgroundColor: color, width: 10 }]} />
    <View style={[s.receiptLine, { backgroundColor: color, width: 13 }]} />
    <View style={[s.receiptLine, { backgroundColor: color, width: 8 }]} />
  </View>;
  if (name === 'account') return <View style={s.frame}>
    <View style={[s.head, { borderColor: color }]} />
    <View style={[s.shoulders, { borderColor: color }]} />
  </View>;
  return <View style={s.frame}><Text style={[s.favorite, { color }]}>♡</Text></View>;
}

const s = StyleSheet.create({
  frame: { width: 24, height: 24, position: 'relative', alignItems: 'center', justifyContent: 'center' },
  roofLeft: { position: 'absolute', width: 13, height: 13, borderLeftWidth: 2, borderTopWidth: 2, transform: [{ rotate: '45deg' }], top: 2, left: 3 },
  roofRight: { position: 'absolute', width: 13, height: 13, borderRightWidth: 2, borderTopWidth: 2, transform: [{ rotate: '45deg' }], top: 2, right: 3 },
  house: { position: 'absolute', width: 16, height: 13, borderWidth: 2, borderTopWidth: 0, bottom: 2, alignItems: 'center', justifyContent: 'flex-end' },
  door: { width: 5, height: 8, borderWidth: 1.7, borderBottomWidth: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, alignContent: 'center', justifyContent: 'center' },
  tile: { width: 8, height: 8, borderWidth: 1.8, borderRadius: 2 },
  cartHandle: { width: 5, height: 2, position: 'absolute', left: 1, top: 5, transform: [{ rotate: '58deg' }] },
  basket: { position: 'absolute', left: 5, top: 5, width: 17, height: 12, borderWidth: 1.8, borderTopWidth: 1.8, transform: [{ skewX: '-10deg' }] },
  wheel: { width: 4, height: 4, borderWidth: 1.7, borderRadius: 3, position: 'absolute', bottom: 1 },
  wheelLeft: { left: 8 }, wheelRight: { right: 3 },
  receipt: { width: 17, height: 21, borderWidth: 1.8, borderRadius: 3, alignItems: 'center', justifyContent: 'center', gap: 3 },
  receiptLine: { height: 1.5, borderRadius: 1 },
  head: { position: 'absolute', width: 8, height: 8, borderWidth: 1.8, borderRadius: 5, top: 1 },
  shoulders: { position: 'absolute', width: 19, height: 11, borderWidth: 1.8, borderRadius: 10, bottom: 1 },
  favorite: { fontSize: 26, lineHeight: 28, fontWeight: '400', includeFontPadding: false },
});
