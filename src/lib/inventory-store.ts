import { BlobPreconditionFailedError, del, get, put } from '@vercel/blob';
import { BLOB_READ_WRITE_TOKEN } from 'astro:env/server';
import seed from '../data/seed-inventory.json' with { type: 'json' };
import { parseVehicles, type Vehicle } from './vehicles.ts';

const PATHNAME = 'inventory/vehicles.json';
const LEGACY_PATHNAME = 'crown-inventory.json'; // written by the old Next.js admin
const BLOB_HOST_SUFFIX = '.public.blob.vercel-storage.com';
const TOKEN = BLOB_READ_WRITE_TOKEN ?? '';

export class StorageNotConfiguredError extends Error {
  constructor() {
    super('Vercel Blob is not connected. Add BLOB_READ_WRITE_TOKEN (Vercel → Storage → Blob → Connect to project).');
  }
}

export function storageConfigured(): boolean {
  return Boolean(BLOB_READ_WRITE_TOKEN);
}

type Snapshot = { vehicles: Vehicle[]; etag: string | null; source: 'blob' | 'legacy' | 'seed' };

async function readJson(pathname: string): Promise<{ data: unknown; etag: string } | null> {
  const res = await get(pathname, { access: 'public', useCache: false, token: TOKEN });
  if (!res || res.statusCode !== 200) return null;
  const text = await new Response(res.stream).text();
  return { data: JSON.parse(text), etag: res.blob.etag };
}

async function readSnapshot(): Promise<Snapshot> {
  if (!storageConfigured()) return { vehicles: parseVehicles(seed), etag: null, source: 'seed' };

  const current = await readJson(PATHNAME);
  if (current) return { vehicles: parseVehicles(current.data), etag: current.etag, source: 'blob' };

  const legacy = await readJson(LEGACY_PATHNAME).catch(() => null);
  if (legacy) return { vehicles: parseVehicles(legacy.data), etag: null, source: 'legacy' };

  return { vehicles: parseVehicles(seed), etag: null, source: 'seed' };
}

/** Read the full inventory (all statuses). Never throws for public pages — falls back to seed data. */
export async function readInventory(): Promise<Vehicle[]> {
  try {
    return (await readSnapshot()).vehicles;
  } catch (err) {
    console.error('[inventory] read failed, serving seed data', err);
    return parseVehicles(seed);
  }
}

/**
 * Apply a change to the inventory with optimistic concurrency: if someone else saved in between,
 * re-read and re-apply (up to 3 times) instead of silently overwriting their change.
 */
export async function mutateInventory<T>(
  change: (vehicles: Vehicle[]) => { vehicles: Vehicle[]; result: T },
): Promise<T> {
  if (!storageConfigured()) throw new StorageNotConfiguredError();

  for (let attempt = 0; attempt < 3; attempt++) {
    const snap = await readSnapshot();
    const { vehicles, result } = change(structuredClone(snap.vehicles));
    const body = JSON.stringify(vehicles);
    try {
      await put(PATHNAME, body, {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 60,
        token: TOKEN,
        ...(snap.etag ? { ifMatch: snap.etag } : {}),
      });
    } catch (err) {
      if (err instanceof BlobPreconditionFailedError) continue;
      throw err;
    }
    // Rolling safety net: one dated backup per save, auto-deleted after 30 days.
    await put(`inventory/backups/${new Date().toISOString().replace(/[:.]/g, '-')}.json`, body, {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: true,
      ttlDays: 30,
      token: TOKEN,
    }).catch((e) => console.warn('[inventory] backup failed', e));
    return result;
  }
  throw new Error('Inventory was changed by someone else at the same time. Please try again.');
}

export function isOwnBlobUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname.endsWith(BLOB_HOST_SUFFIX);
  } catch {
    return false;
  }
}

/** Best-effort removal of photos that no longer belong to any vehicle. */
export async function deleteImages(urls: string[]): Promise<void> {
  const own = urls.filter(isOwnBlobUrl);
  if (!own.length || !storageConfigured()) return;
  await del(own, { token: TOKEN }).catch((e) => console.warn('[inventory] image cleanup failed', e));
}

export async function uploadImage(vehicleKey: string, file: File): Promise<string> {
  if (!storageConfigured()) throw new StorageNotConfiguredError();
  const ext = file.type === 'image/webp' ? 'webp' : file.type === 'image/png' ? 'png' : 'jpg';
  const safeKey = vehicleKey.replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'unassigned';
  const blob = await put(`vehicles/${safeKey}/photo.${ext}`, file, {
    access: 'public',
    contentType: file.type,
    addRandomSuffix: true,
    cacheControlMaxAge: 60 * 60 * 24 * 365,
    token: TOKEN,
  });
  return blob.url;
}
