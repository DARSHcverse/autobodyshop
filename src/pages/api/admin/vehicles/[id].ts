import type { APIRoute } from 'astro';
import { handleError, jsonError } from '../../../../lib/api';
import { deleteImages, mutateInventory } from '../../../../lib/inventory-store';
import { VehicleInputSchema, VehiclePatchSchema, type Vehicle } from '../../../../lib/vehicles';

export const prerender = false;

class NotFound extends Error {}

/** Replace all editable fields (PUT) or apply a quick edit (PATCH: status / featured / price / badge). */
async function update(id: string, body: unknown, partial: boolean): Promise<Response> {
  const input = partial ? VehiclePatchSchema.parse(body) : VehicleInputSchema.parse(body);
  const changes = Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined));
  const { vehicle, removedImages } = await mutateInventory((list) => {
    const i = list.findIndex((v) => v.id === id);
    if (i === -1) throw new NotFound();
    const before = list[i]!;
    const after: Vehicle = { ...before, ...changes, id: before.id, createdAt: before.createdAt, updatedAt: new Date().toISOString() };
    list[i] = after;
    const removed = before.images.filter((url) => !after.images.includes(url));
    return { vehicles: list, result: { vehicle: after, removedImages: removed } };
  });
  await deleteImages(removedImages);
  return Response.json({ vehicle });
}

export const PUT: APIRoute = async ({ params, request }) => {
  try {
    return await update(params.id ?? '', await request.json(), false);
  } catch (err) {
    return err instanceof NotFound ? jsonError('Vehicle not found.', 404) : handleError(err);
  }
};

export const PATCH: APIRoute = async ({ params, request }) => {
  try {
    return await update(params.id ?? '', await request.json(), true);
  } catch (err) {
    return err instanceof NotFound ? jsonError('Vehicle not found.', 404) : handleError(err);
  }
};

export const DELETE: APIRoute = async ({ params }) => {
  try {
    const removed = await mutateInventory((list) => {
      const target = list.find((v) => v.id === params.id);
      if (!target) throw new NotFound();
      return { vehicles: list.filter((v) => v.id !== params.id), result: target };
    });
    await deleteImages(removed.images);
    return new Response(null, { status: 204 });
  } catch (err) {
    return err instanceof NotFound ? jsonError('Vehicle not found.', 404) : handleError(err);
  }
};
