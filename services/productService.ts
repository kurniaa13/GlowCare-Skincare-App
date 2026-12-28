import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyStock, getChanges, mergeProducts, type Change } from '@/services/adminProductService';
import { dummyJsonProductApi } from '@/services/dummyJsonProductService';
import { searchCatalog } from '@/services/catalogHybrid';
import type { SkincareProduct } from '@/types';

const BEAUTY_CACHE_KEY = 'glowspa:dummyjson:beauty:v1';
const CACHED_CATEGORIES = new Set(['Serum', 'Moisturizer', 'Sunscreen', 'Cleanser', 'Makeup', 'Nails', 'Fragrance', 'Beauty']);
export const PRODUCT_NOT_FOUND = 'ProductNotFound';

const notFoundError = (): Error => {
  const error = new Error('Produk tidak ditemukan.');
  error.name = PRODUCT_NOT_FOUND;
  return error;
};

function isCachedProduct(value: unknown): value is SkincareProduct {
  if (!value || typeof value !== 'object') return false;
  const product = value as Partial<SkincareProduct>;
  return typeof product.id === 'string'
    && typeof product.name === 'string'
    && typeof product.category === 'string' && CACHED_CATEGORIES.has(product.category)
    && typeof product.price === 'number' && Number.isFinite(product.price)
    && typeof product.rating === 'number' && Number.isFinite(product.rating)
    && typeof product.image === 'string' && /^https?:\/\//i.test(product.image);
}

async function readCachedBeautyProducts(): Promise<SkincareProduct[]> {
  try {
    const raw = await AsyncStorage.getItem(BEAUTY_CACHE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Cache hanya berisi metadata katalog. Harga/stok API tidak dipercaya untuk transaksi.
    return parsed.filter(isCachedProduct).map((product) => ({
      ...product,
      stock: undefined,
      isReady: false,
      inventoryManaged: undefined,
    }));
  } catch {
    return [];
  }
}

async function getBaseBeautyProducts(): Promise<SkincareProduct[]> {
  try {
    const products = await dummyJsonProductApi.getBeautyProducts();
    try { await AsyncStorage.setItem(BEAUTY_CACHE_KEY, JSON.stringify(products)); } catch { /* cache bersifat best effort */ }
    return products;
  } catch (apiError) {
    const cached = await readCachedBeautyProducts();
    if (cached.length > 0) return cached;
    throw apiError;
  }
}

export async function getSkincareProducts(): Promise<SkincareProduct[]> {
  const changes = await getChanges();
  const apiProducts = await getBaseBeautyProducts();
  const merged = mergeProducts(apiProducts, changes);
  return applyStock(merged, changes);
}

export async function getProductById(id: string): Promise<SkincareProduct> {
  const changes = await getChanges();
  const change = changes.find((item) => item.id === id);
  if (change?.deleted) throw notFoundError();
  if (change) return (await applyStock([change.data], changes))[0];

  let product: SkincareProduct | undefined;
  try {
    product = await dummyJsonProductApi.getBeautyProduct(id);
    const cache = await readCachedBeautyProducts();
    if (!cache.some((item) => item.id === product!.id)) {
      try { await AsyncStorage.setItem(BEAUTY_CACHE_KEY, JSON.stringify([...cache, product])); } catch { /* best effort */ }
    }
  } catch (error) {
    product = (await readCachedBeautyProducts()).find((item) => item.id === id);
    if (!product) {
      if (error instanceof Error && error.name === PRODUCT_NOT_FOUND) throw error;
      throw error;
    }
  }
  if (!product) throw notFoundError();
  return (await applyStock([product], changes))[0];
}

export async function searchProducts(name: string): Promise<SkincareProduct[]> {
  const keyword = name.trim();
  if (keyword.length < 3 || keyword.length > 50) {
    throw new Error('Ketik 3 sampai 50 huruf untuk mencari.');
  }
  const changes: Change[] = await getChanges();
  let apiResults: SkincareProduct[];
  try {
    apiResults = await dummyJsonProductApi.searchBeautyProducts(keyword);
  } catch (apiError) {
    const cached = await readCachedBeautyProducts();
    if (cached.length === 0) throw apiError;
    apiResults = searchCatalog(cached, keyword);
  }
  const matches = (product: SkincareProduct) =>
    `${product.name} ${product.description ?? ''} ${product.category}`.toLocaleLowerCase().includes(keyword.toLocaleLowerCase());
  const apiIds = new Set(apiResults.map((product) => product.id));
  const relevantChanges = changes.filter((change) => apiIds.has(change.id) || matches(change.data));
  return applyStock(mergeProducts(apiResults, relevantChanges), changes);
}
