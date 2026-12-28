import { usdToRupiah } from '../utils/format.ts';
import type { ProductCategory, SkincareProduct } from '@/types';
import type { ProductApiItem } from '@/types/productApi';

export type ProductChange = { id: string; data: SkincareProduct; deleted: boolean };
export type StockRecord = { id: string; qty: number };

function categoryFor(item: ProductApiItem): ProductCategory {
  const text = `${item.title} ${item.description} ${(item.tags ?? []).join(' ')}`.toLowerCase();
  if (/nail polish|nail care|nail/.test(text)) return 'Nails';
  if (/perfume|fragrance|cologne|eau de/.test(text)) return 'Fragrance';
  if (/mascara|eyeshadow|lipstick|lip gloss|foundation|eyeliner|concealer|powder|makeup/.test(text)) return 'Makeup';
  if (/sunscreen|sunblock|spf|sun protect/.test(text)) return 'Sunscreen';
  if (/serum|essence|ampoule/.test(text)) return 'Serum';
  if (/cleanser|cleansing|face wash|body wash|shower|soap|wash/.test(text)) return 'Cleanser';
  if (/moistur|cream|lotion|hydrating/.test(text)) return 'Moisturizer';
  return 'Beauty';
}

export function normalizeDummyJsonProduct(value: unknown): SkincareProduct | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Partial<ProductApiItem>;
  const image = typeof item.thumbnail === 'string' ? item.thumbnail : '';
  if (!Number.isSafeInteger(item.id) || (item.id ?? 0) < 1) return null;
  if (item.category !== 'beauty') return null;
  if (typeof item.title !== 'string' || !item.title.trim()) return null;
  if (typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price < 0) return null;
  if (!/^https?:\/\//i.test(image)) return null;
  const rating = typeof item.rating === 'number' && Number.isFinite(item.rating)
    ? Math.max(0, Math.min(5, item.rating)) : 0;
  return {
    id: String(item.id),
    name: item.title.trim(),
    category: categoryFor(item as ProductApiItem),
    // Ini hanya harga referensi. Produk belum dapat dibeli sampai Admin menetapkan
    // data transaksi lokal melalui Supabase.
    price: usdToRupiah(item.price),
    rating,
    image,
    description: typeof item.description === 'string' ? item.description : '',
    isReady: false,
    stock: undefined,
    discountPercentage: typeof item.discountPercentage === 'number' && Number.isFinite(item.discountPercentage)
      ? Math.max(0, Math.min(100, item.discountPercentage)) : undefined,
  };
}

export function normalizeDummyJsonProducts(values: unknown): SkincareProduct[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const result: SkincareProduct[] = [];
  for (const value of values) {
    const product = normalizeDummyJsonProduct(value);
    if (!product || seen.has(product.id)) continue;
    seen.add(product.id);
    result.push(product);
  }
  return result;
}

export function mergeHybridCatalog(apiProducts: SkincareProduct[], changes: ProductChange[]): SkincareProduct[] {
  const changesById = new Map(changes.map((change) => [change.id, change]));
  const apiIds = new Set(apiProducts.map((product) => product.id));
  const mergedApi = apiProducts.flatMap((product) => {
    const change = changesById.get(product.id);
    if (change?.deleted) return [];
    return [change?.data ?? product];
  });
  const localProducts = changes
    .filter((change) => !change.deleted && !apiIds.has(change.id))
    .map((change) => change.data);
  return [...localProducts, ...mergedApi];
}

export function applyManagedInventory(
  products: SkincareProduct[],
  changes: ProductChange[],
  stockRows: StockRecord[],
): SkincareProduct[] {
  const managedIds = new Set(changes
    .filter((change) => !change.deleted && change.data.inventoryManaged === true)
    .map((change) => change.id));
  const stockById = new Map(stockRows
    .filter((row) => Number.isInteger(row.qty) && row.qty >= 0)
    .map((row) => [row.id, row.qty]));
  return products.map((product) => {
    const qty = managedIds.has(product.id) ? stockById.get(product.id) : undefined;
    return {
      ...product,
      stock: qty,
      isReady: qty !== undefined && qty > 0,
      inventoryManaged: qty !== undefined,
    };
  });
}

export function searchCatalog(products: SkincareProduct[], query: string): SkincareProduct[] {
  const keyword = query.trim().toLocaleLowerCase();
  if (!keyword) return products;
  return products.filter((product) =>
    `${product.name} ${product.description ?? ''} ${product.category}`.toLocaleLowerCase().includes(keyword)
  );
}
