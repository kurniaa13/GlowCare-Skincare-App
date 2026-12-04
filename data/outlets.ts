// Data contoh outlet GlowSpa Care (koordinat pusat kota, hanya untuk demo fitur lokasi).
export interface Outlet {
  id: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
}

export const OUTLETS: Outlet[] = [
  { id: 'mlg', name: 'GlowSpa Care Malang', city: 'Malang', latitude: -7.9797, longitude: 112.6304 },
  { id: 'sby', name: 'GlowSpa Care Surabaya', city: 'Surabaya', latitude: -7.2575, longitude: 112.7521 },
  { id: 'yog', name: 'GlowSpa Care Yogyakarta', city: 'Yogyakarta', latitude: -7.7956, longitude: 110.3695 },
  { id: 'jkt', name: 'GlowSpa Care Jakarta', city: 'Jakarta', latitude: -6.2088, longitude: 106.8456 },
];
