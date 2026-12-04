import { Outlet, OUTLETS } from '@/data/outlets';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

// Rumus Haversine: jarak garis lurus (km) antara dua koordinat di permukaan bumi.
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export interface OutletDistance {
  outlet: Outlet;
  km: number;
}

// Mengurutkan semua outlet dari yang paling dekat dengan posisi pengguna.
export function sortOutletsByDistance(latitude: number, longitude: number): OutletDistance[] {
  return OUTLETS.map((outlet) => ({
    outlet,
    km: distanceKm(latitude, longitude, outlet.latitude, outlet.longitude),
  })).sort((a, b) => a.km - b.km);
}
