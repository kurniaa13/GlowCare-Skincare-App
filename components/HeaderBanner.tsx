import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, radius } from '@/styles';

const slides = [
  { image: require('@/assets/images/banner1.jpg'), eyebrow: 'PERAWATAN HARIAN', title: 'Jaga kulit tetap terlindungi', desc: 'Buat pengingat sunscreen yang cocok untuk harimu.', path: '/local' },
  { image: require('@/assets/images/banner2.jpg'), eyebrow: 'PILIH DENGAN YAKIN', title: 'Temukan rutinitasmu', desc: 'Baca panduan singkat sesuai kebutuhan kulit.', path: '/docs' },
  { image: require('@/assets/images/banner3.jpg'), eyebrow: 'WAKTU UNTUK DIRI SENDIRI', title: 'Rawat diri dengan nyaman', desc: 'Simpan jadwal perawatan agar tetap konsisten.', path: '/modul4-missions' },
];

export const HeaderBanner: React.FC = () => {
  const router = useRouter();
  const ref = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!width) return;
    const timer = setTimeout(() => { const next = (index + 1) % slides.length; ref.current?.scrollTo({ x: next * width, animated: true }); setIndex(next); }, 5500);
    return () => clearTimeout(timer);
  }, [index, width]);
  return <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
    <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(event) => width && setIndex(Math.round(event.nativeEvent.contentOffset.x / width))}>
      {slides.map((slide) => <Pressable key={slide.path} style={[s.slide, { width }]} onPress={() => router.push(slide.path as any)}>
        <Image source={slide.image} resizeMode="cover" style={{ position: 'absolute', top: 0, bottom: 0, right: 0, left: 0, width: '100%', height: '100%', opacity: 0.55 }} />
        <Text style={s.eyebrow}>{slide.eyebrow}</Text><Text style={s.title}>{slide.title}</Text><Text style={s.desc}>{slide.desc}</Text><Text style={s.link}>Pelajari ›</Text>
      </Pressable>)}
    </ScrollView>
    <View style={s.dots}>{slides.map((slide, i) => <View key={slide.path} style={[s.dot, i === index && s.active]} />)}</View>
  </View>;
};

const s = StyleSheet.create({
  slide: { minHeight: 154, padding: 19, borderRadius: radius.lg, backgroundColor: colors.rose100, overflow: 'hidden', justifyContent: 'center' },
  eyebrow: { color: colors.primaryDark, fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  title: { maxWidth: '78%', color: colors.text, fontSize: 20, lineHeight: 25, fontWeight: '800', marginTop: 6 },
  desc: { maxWidth: '78%', color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 4 },
  link: { color: colors.primaryDark, fontWeight: '800', fontSize: 12, marginTop: 9 },
  orb: { position: 'absolute', width: 116, height: 116, borderRadius: 58, backgroundColor: colors.rose300, right: -28, top: 20 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 }, dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.rose300 }, active: { width: 18, backgroundColor: colors.primaryDark },
});
