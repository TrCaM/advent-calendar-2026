import type { CalendarData } from '../types';

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export interface UrlParams {
  publicId: string | null;
  key: string | null;
  creatorPayload: string | null;
  preview: boolean;
}

export function readUrlParams(): UrlParams {
  const search = new URLSearchParams(window.location.search);
  const publicId = search.get('for');

  const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
  const hashParams = new URLSearchParams(hash);
  const key = hashParams.get('k');
  const creatorPayload = hashParams.get('c');
  const preview = search.get('preview') === '1' || hashParams.get('preview') === '1';

  return { publicId, key, creatorPayload, preview };
}

export async function fetchAndDecryptCalendar(publicId: string, keyB64Url: string): Promise<CalendarData> {
  const res = await fetch(`${import.meta.env.BASE_URL}wishes/${encodeURIComponent(publicId)}.enc.json`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('NOT_FOUND');
  }

  const payload: { iv: string; data: string } = await res.json();
  const keyBytes = base64UrlToUint8Array(keyB64Url);
  const ivBytes = base64UrlToUint8Array(payload.iv);
  const cipherBytes = base64UrlToUint8Array(payload.data);

  const cryptoKey = await crypto.subtle.importKey('raw', keyBytes.buffer as ArrayBuffer, { name: 'AES-GCM' }, false, [
    'decrypt',
  ]);

  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: ivBytes.buffer as ArrayBuffer },
    cryptoKey,
    cipherBytes.buffer as ArrayBuffer,
  );

  const jsonStr = new TextDecoder().decode(plainBuffer);
  return JSON.parse(jsonStr) as CalendarData;
}
