import type { ApiResponse } from '@/types/api';

const REQUEST_TIMEOUT_MS = 10000;
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 700;

type HttpError = Error & { status?: number };

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryable(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const status = (error as HttpError).status;
  return status === 429 || (status !== undefined && status >= 500) || error.message.includes('koneksi internet') || error.message.includes('Timeout');
}

async function requestOnce<T>(url: string): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      const error = new Error(response.status === 429
        ? 'Terlalu banyak permintaan (HTTP 429).'
        : `Data gagal diambil (HTTP ${response.status}).`) as HttpError;
      error.status = response.status;
      throw error;
    }
    try {
      return await response.json() as T;
    } catch {
      throw new Error('Respons server bukan JSON yang valid.');
    }
  } catch (error) {
    if (timedOut) throw new Error('Server terlalu lama merespons setelah 10 detik.');
    if (error instanceof Error && (error.message.includes('Network request failed') || error.name === 'TypeError')) {
      throw new Error('Gagal terhubung ke server. Periksa koneksi internet.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// Pembungkus fetch() (GET request) yang dipakai semua service.
//
// Modul 3 - Kriteria 3: memakai Promise constructor, resolve(), reject(), dan .then().
// - resolve() dipanggil kalau request berhasil
// - reject()  dipanggil kalau request gagal (HTTP error, tidak ada internet, atau timeout)
// Generic <T> memberi tahu TypeScript bentuk JSON yang akan dikembalikan.
export function getJson<T>(url: string): Promise<ApiResponse<T>> {
  return (async () => {
    for (let attempt = 1; ; attempt += 1) {
      try {
        const data = await requestOnce<T>(url);
        return { success: true, data, message: 'Data berhasil diambil' };
      } catch (error) {
        if (attempt >= MAX_ATTEMPTS || !isRetryable(error)) throw error;
        await wait(RETRY_DELAY_MS * attempt);
      }
    }
  })();
}
