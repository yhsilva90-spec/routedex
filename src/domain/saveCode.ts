import { parseProgress, serializeProgress } from './progress';
import type { ProgressState } from './types';

const PREFIX = 'RDX1.';

const toBase64Url = (bytes: Uint8Array) => {
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromBase64Url = (text: string) => {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const pipe = async (data: Uint8Array, stream: CompressionStream | DecompressionStream) => {
  const out = new Blob([data as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
};

/** Gera uma string de salvamento (copiável) com todo o progresso, comprimida. */
export async function encodeSaveCode(state: ProgressState): Promise<string> {
  const compact = JSON.stringify(JSON.parse(serializeProgress(state)));
  const bytes = await pipe(new TextEncoder().encode(compact), new CompressionStream('deflate-raw'));
  return PREFIX + toBase64Url(bytes);
}

/** Restaura o progresso a partir de uma string gerada por encodeSaveCode. */
export async function decodeSaveCode(code: string): Promise<ProgressState> {
  const clean = code.replace(/\s+/g, '');
  if (!clean.startsWith(PREFIX)) throw new Error('Código inválido.');
  const bytes = await pipe(fromBase64Url(clean.slice(PREFIX.length)), new DecompressionStream('deflate-raw'));
  return parseProgress(new TextDecoder().decode(bytes));
}
