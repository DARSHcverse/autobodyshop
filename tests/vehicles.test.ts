import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idFromSlug, newVehicleId, parseVehicles, vehicleSlug, VehicleInputSchema } from '../src/lib/vehicles.ts';

test('slug round-trips the id', () => {
  const id = newVehicleId();
  assert.match(id, /^[a-z0-9]+$/);
  const slug = vehicleSlug({ id, year: 2021, make: 'Toyota', model: 'RAV4', variant: 'GX (2WD) Hybrid' });
  assert.equal(slug, `2021-toyota-rav4-gx-2wd-hybrid-${id}`);
  assert.equal(idFromSlug(slug), id);
});

test('legacy records from the old admin are upgraded', () => {
  const [v] = parseVehicles([{ id: 'v1', make: 'Mazda', model: 'CX-5', year: 2022, bodyType: 'SUV', fuelType: 'Petrol', transmission: 'Automatic', odometer: 22000, price: 34900, badge: 'Premium Pick', status: 'Available', imageUrl: '', color: 'Red', engineSize: '2.5L', seats: 5, featured: true, accent: 'x', badgeTone: 'y' }]);
  assert.ok(v);
  assert.equal(v.colour, 'Red');
  assert.equal(v.engine, '2.5L');
  assert.deepEqual(v.images, []);
  assert.equal(v.priceType, 'Drive away');
});

test('invalid records are skipped, not fatal', () => {
  const out = parseVehicles([{ nonsense: true }, null, 42]);
  assert.deepEqual(out, []);
  assert.deepEqual(parseVehicles('not an array'), []);
});

test('input validation rejects bad data and non-https images', () => {
  const base = { make: 'Kia', model: 'Cerato', year: 2020, bodyType: 'Sedan', fuelType: 'Petrol', transmission: 'Automatic', odometer: 1, price: 1 };
  assert.equal(VehicleInputSchema.safeParse(base).success, true);
  assert.equal(VehicleInputSchema.safeParse({ ...base, make: '  ' }).success, false);
  assert.equal(VehicleInputSchema.safeParse({ ...base, price: -5 }).success, false);
  assert.equal(VehicleInputSchema.safeParse({ ...base, images: ['javascript:alert(1)'] }).success, false);
  assert.equal(VehicleInputSchema.safeParse({ ...base, images: ['http://x.com/a.jpg'] }).success, false);
});

test('regression: quick-edit patch never fills defaults (would wipe photos)', async () => {
  const { VehiclePatchSchema } = await import('../src/lib/vehicles.ts');
  assert.deepEqual(VehiclePatchSchema.parse({ status: 'Sold' }), { status: 'Sold' });
  assert.equal(VehiclePatchSchema.safeParse({ images: [] }).success, false, 'images cannot be patched');
});
