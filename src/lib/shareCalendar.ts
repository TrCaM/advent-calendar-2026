import { TOTAL_CHARMS } from '../data/treeSlots';
import type { CalendarData, WishDay } from '../types';

function uint8ToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUint8(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressDeflateRaw(input: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream('deflate-raw');
  const bufPromise = new Response(cs.readable).arrayBuffer();
  const writer = cs.writable.getWriter();
  await writer.write(new Uint8Array(input));
  await writer.close();
  return new Uint8Array(await bufPromise);
}

async function decompressDeflateRaw(input: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate-raw');
  const bufPromise = new Response(ds.readable).arrayBuffer();
  const writer = ds.writable.getWriter();
  await writer.write(new Uint8Array(input));
  await writer.close();
  return new Uint8Array(await bufPromise);
}

export async function encodeSharedCalendar(data: CalendarData): Promise<string> {
  const json = JSON.stringify(data);
  const utf8 = new TextEncoder().encode(json);

  if (typeof CompressionStream !== 'undefined') {
    try {
      const compressed = await compressDeflateRaw(utf8);
      if (compressed.length < utf8.length) {
        return `z.${uint8ToBase64Url(compressed)}`;
      }
    } catch {
      // Fall back to plain base64url
    }
  }

  return `p.${uint8ToBase64Url(utf8)}`;
}

export function validateCalendarData(raw: unknown): CalendarData {
  if (!raw || typeof raw !== 'object') throw new Error('INVALID_CALENDAR');
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.name !== 'string' ||
    typeof obj.senderName !== 'string' ||
    typeof obj.greeting !== 'string' ||
    !Array.isArray(obj.days) ||
    obj.days.length !== 24
  ) {
    throw new Error('INVALID_CALENDAR');
  }

  const days: WishDay[] = obj.days.map((item, idx) => {
    const d = (item ?? {}) as Record<string, unknown>;
    return {
      day: typeof d.day === 'number' ? d.day : idx + 1,
      title: typeof d.title === 'string' ? d.title : `Ngày ${idx + 1}`,
      wish: typeof d.wish === 'string' ? d.wish : '',
      charmId:
        typeof d.charmId === 'number'
          ? Math.max(1, Math.min(TOTAL_CHARMS, d.charmId))
          : idx + 1,
      ...(typeof d.imageUrl === 'string' && d.imageUrl.trim() ? { imageUrl: d.imageUrl.trim() } : {}),
      ...(typeof d.imageCaption === 'string' && d.imageCaption.trim()
        ? { imageCaption: d.imageCaption.trim() }
        : {}),
      ...(d.hangPhotoOnTree === true ? { hangPhotoOnTree: true } : {}),
      ...(typeof d.audioUrl === 'string' && d.audioUrl.trim() ? { audioUrl: d.audioUrl.trim() } : {}),
    };
  });

  return {
    name: obj.name,
    senderName: obj.senderName,
    greeting: obj.greeting,
    ...(typeof obj.treeId === 'string' && obj.treeId.trim() ? { treeId: obj.treeId.trim() } : {}),
    days,
  };
}

export async function decodeSharedCalendar(payload: string): Promise<CalendarData> {
  let bytes: Uint8Array;
  if (payload.startsWith('z.')) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('DECOMPRESSION_UNSUPPORTED');
    }
    bytes = await decompressDeflateRaw(base64UrlToUint8(payload.slice(2)));
  } else if (payload.startsWith('p.')) {
    bytes = base64UrlToUint8(payload.slice(2));
  } else {
    throw new Error('INVALID_PAYLOAD');
  }

  const jsonStr = new TextDecoder().decode(bytes);
  return validateCalendarData(JSON.parse(jsonStr));
}

export function hashPayload(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function buildShareUrl(payload: string, preview = false): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  const query = preview ? '?preview=1' : '';
  return `${base}${query}#c=${payload}`;
}
