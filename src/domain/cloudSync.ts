import { parseProgress, serializeProgress } from './progress';
import type { ProgressState } from './types';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const url = env.VITE_SUPABASE_URL?.replace(/\/$/, '');
const anonKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY;

export const cloudSyncEnabled = Boolean(url && anonKey);
export const syncCodeStorageKey = 'routedex.syncCode';
export const syncStampStorageKey = 'routedex.syncStamp';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem caracteres ambíguos (0/O, 1/I)

/** Gera um código aleatório legível, ex.: RDX-K7M2-9QXP-4TWB. */
export function generateSyncCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]);
  return `RDX-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

export const normalizeSyncCode = (raw: string) => raw.trim().toUpperCase().replace(/\s+/g, '');

async function rpc<T>(fn: string, body: unknown): Promise<T> {
  const response = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: anonKey!, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Sync falhou (${response.status})`);
  return (await response.json()) as T;
}

/** Envia o progresso e devolve o carimbo de data do servidor. */
export async function pushProgress(code: string, progress: ProgressState): Promise<string> {
  return rpc<string>('save_progress', { p_code: code, p_data: JSON.parse(serializeProgress(progress)) });
}

/** Busca o progresso salvo para o código; null se o código não existir. */
export async function pullProgress(code: string): Promise<{ progress: ProgressState; updatedAt: string } | null> {
  const rows = await rpc<Array<{ data: unknown; updated_at: string }>>('get_progress', { p_code: code });
  if (!rows.length) return null;
  return { progress: parseProgress(JSON.stringify(rows[0].data)), updatedAt: rows[0].updated_at };
}
