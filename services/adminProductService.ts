import { supabase } from '@/lib/supabase';
import type { SkincareProduct } from '@/types';
import { applyManagedInventory, mergeHybridCatalog, type ProductChange } from './catalogHybrid';

export type Change = ProductChange;

export async function getChanges(): Promise<Change[]> {
  const { data, error } = await supabase.from('products').select('id,data,deleted');
  if (error) throw new Error(`Data katalog Supabase gagal dimuat: ${error.message}`);
  return ((data as Change[] | null) ?? []).filter((row) =>
    typeof row.id === 'string' && !!row.data && typeof row.data === 'object' && typeof row.deleted === 'boolean'
  );
}

export function mergeProducts(base: SkincareProduct[], changes: Change[]) {
  return mergeHybridCatalog(base, changes);
}

export async function saveProduct(product: SkincareProduct, deleted = false) {
  const pendingProduct = { ...product, inventoryManaged: false };
  const { error } = await supabase.from('products').upsert({ id: product.id, data: pendingProduct, deleted });
  if (error) throw new Error(error.message);
  if (!deleted && product.stock !== undefined) {
    const res = await supabase.from('stock').upsert({ id: product.id, qty: product.stock });
    if (res.error) throw new Error(res.error.message);
    const readyProduct = { ...product, inventoryManaged: true };
    const ready = await supabase.from('products').upsert({ id: product.id, data: readyProduct, deleted: false });
    if (ready.error) throw new Error(ready.error.message);
  }
}

// Harga dan stok hanya dianggap transaksional setelah ada penanda simpan Admin.
export async function applyStock(list: SkincareProduct[], changes?: Change[]) {
  const rows = changes ?? await getChanges();
  const { data, error } = await supabase.from('stock').select('id,qty');
  if (error) throw new Error(`Stok Supabase gagal dimuat: ${error.message}`);
  return applyManagedInventory(list, rows, (data ?? []) as { id: string; qty: number }[]);
}
