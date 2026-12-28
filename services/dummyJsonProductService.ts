import { normalizeDummyJsonProducts, normalizeDummyJsonProduct } from './catalogHybrid.ts';
import type { SkincareProduct } from '@/types';
import type { ProductApiItem, ProductsApiResponse } from '@/types/productApi';

const BASE_URL = 'https://dummyjson.com/products';
const PAGE_SIZE = 100;
const REQUEST_TIMEOUT_MS = 10000;

export type JsonRequest = (url: string) => Promise<unknown>;
export type Pause = (ms: number) => Promise<void>;

async function requestJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (response.status === 429) throw new Error('DummyJSON membatasi permintaan. Coba lagi sebentar.');
    if (!response.ok) throw new Error(`DummyJSON gagal merespons (HTTP ${response.status}).`);
    return await response.json();
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('DummyJSON terlalu lama merespons. Coba lagi nanti.');
    }
    if (error instanceof TypeError) throw new Error('DummyJSON tidak dapat dijangkau. Periksa koneksi internet.');
    throw error instanceof Error ? error : new Error('Respons DummyJSON tidak dapat dibaca.');
  } finally {
    clearTimeout(timer);
  }
}

function getPage(value: unknown): ProductsApiResponse {
  if (!value || typeof value !== 'object') throw new Error('Format katalog DummyJSON tidak valid.');
  const data = value as Partial<ProductsApiResponse>;
  if (!Array.isArray(data.products) || typeof data.total !== 'number' || !Number.isFinite(data.total) || data.total < 0) {
    throw new Error('Respons katalog DummyJSON tidak memiliki daftar produk yang valid.');
  }
  return data as ProductsApiResponse;
}

export function createDummyJsonProductApi(
  request: JsonRequest = requestJson,
  pause: Pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
  const withRetry = async <T>(task: () => Promise<T>): Promise<T> => {
    try { return await task(); }
    catch (firstError) {
      await pause(350);
      try { return await task(); }
      catch { throw firstError; }
    }
  };

  return {
    async getBeautyProducts(): Promise<SkincareProduct[]> {
      const result: SkincareProduct[] = [];
      let skip = 0;
      let total = Number.POSITIVE_INFINITY;
      while (skip < total) {
        const page = getPage(await withRetry(() => request(`${BASE_URL}/category/beauty?limit=${PAGE_SIZE}&skip=${skip}`)));
        total = page.total;
        const normalized = normalizeDummyJsonProducts(page.products.filter((item) => item.category === 'beauty'));
        result.push(...normalized);
        if (page.products.length === 0) break;
        skip += page.products.length;
      }
      if (result.length === 0) throw new Error('DummyJSON belum mengembalikan produk beauty.');
      return result;
    },

    async getBeautyProduct(id: string): Promise<SkincareProduct> {
      const raw = await withRetry(() => request(`${BASE_URL}/${encodeURIComponent(id)}`));
      if (!raw || typeof raw !== 'object' || (raw as Partial<ProductApiItem>).category !== 'beauty') {
        const error = new Error('Produk tidak ditemukan di katalog beauty.');
        error.name = 'ProductNotFound';
        throw error;
      }
      const product = normalizeDummyJsonProduct(raw);
      if (!product) throw new Error('Data detail produk DummyJSON tidak valid.');
      return product;
    },

    async searchBeautyProducts(query: string): Promise<SkincareProduct[]> {
      const keyword = query.trim();
      if (keyword.length < 2 || keyword.length > 80) throw new Error('Kata pencarian harus 2 sampai 80 karakter.');
      const raw = await withRetry(() => request(`${BASE_URL}/search?q=${encodeURIComponent(keyword)}&limit=${PAGE_SIZE}`));
      const page = getPage(raw);
      return normalizeDummyJsonProducts(page.products.filter((item) => item.category === 'beauty'));
    },
  };
}

export const dummyJsonProductApi = createDummyJsonProductApi();
