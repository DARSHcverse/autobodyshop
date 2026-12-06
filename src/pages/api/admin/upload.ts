import type { APIRoute } from 'astro';
import { handleError, jsonError } from '../../../lib/api';
import { deleteImages, isOwnBlobUrl, readInventory, uploadImage } from '../../../lib/inventory-store';

export const prerender = false;

const MAX_BYTES = 4 * 1024 * 1024; // Vercel functions accept ~4.5 MB bodies; the admin resizes photos before upload.
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const POST: APIRoute = async ({ request }) => {
  try {
    const form = await request.formData();
    const file = form.get('file');
    const key = String(form.get('vehicleKey') ?? 'unassigned');
    if (!(file instanceof File)) return jsonError('No file received.', 400);
    if (!ALLOWED.has(file.type)) return jsonError('Photos must be JPEG, PNG or WebP.', 415);
    if (file.size > MAX_BYTES) return jsonError('Photo is too large (max 4 MB after resizing).', 413);
    return Response.json({ url: await uploadImage(key, file) }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
};

/** Remove photos uploaded for a car that was never saved (editor cancelled). Never touches photos in use. */
export const DELETE: APIRoute = async ({ request }) => {
  try {
    const { urls } = (await request.json()) as { urls?: unknown };
    if (!Array.isArray(urls)) return jsonError('Expected { urls: string[] }.', 400);
    const inUse = new Set((await readInventory()).flatMap((v) => v.images));
    const orphans = urls.filter((u): u is string => typeof u === 'string' && isOwnBlobUrl(u) && !inUse.has(u)).slice(0, 50);
    await deleteImages(orphans);
    return Response.json({ deleted: orphans.length });
  } catch (err) {
    return handleError(err);
  }
};
