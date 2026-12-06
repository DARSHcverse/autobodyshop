import type { APIRoute } from 'astro';
import { handleError } from '../../../../lib/api';
import { mutateInventory, readInventory } from '../../../../lib/inventory-store';
import { newVehicleId, VehicleInputSchema, type Vehicle } from '../../../../lib/vehicles';

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    return Response.json({ vehicles: await readInventory() });
  } catch (err) {
    return handleError(err);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const input = VehicleInputSchema.parse(await request.json());
    const now = new Date().toISOString();
    const vehicle: Vehicle = { ...input, id: newVehicleId(), createdAt: now, updatedAt: now };
    await mutateInventory((list) => ({ vehicles: [vehicle, ...list], result: null }));
    return Response.json({ vehicle }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
};
