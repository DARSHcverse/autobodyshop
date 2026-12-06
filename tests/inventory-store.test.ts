// Exercises the Blob read/write logic against an in-memory fake of @vercel/blob.
import { mock, test } from 'node:test';
import assert from 'node:assert/strict';

class BlobPreconditionFailedError extends Error {}
const store = new Map<string, { body: string; etag: string }>();
let etagCounter = 0;
let interfereOnce: (() => void) | null = null;

mock.module('@vercel/blob', {
  namedExports: {
    BlobPreconditionFailedError,
    async get(pathname: string) {
      const hit = store.get(pathname);
      if (!hit) return null;
      return { statusCode: 200, stream: new Response(hit.body).body, blob: { etag: hit.etag } };
    },
    async put(pathname: string, body: string, opts: { ifMatch?: string; addRandomSuffix?: boolean }) {
      if (interfereOnce) {
        const f = interfereOnce;
        interfereOnce = null;
        f();
      }
      const key = opts.addRandomSuffix ? `${pathname}#${++etagCounter}` : pathname;
      const existing = store.get(key);
      if (opts.ifMatch && existing && existing.etag !== opts.ifMatch) throw new BlobPreconditionFailedError();
      store.set(key, { body: typeof body === 'string' ? body : '[file]', etag: `e${++etagCounter}` });
      return { url: `https://abc.public.blob.vercel-storage.com/${key}` };
    },
    async del() {},
  },
});

const { mutateInventory, readInventory } = await import('../src/lib/inventory-store.ts');
type Vehicle = import('../src/lib/vehicles.ts').Vehicle;

const car = (id: string, make = 'Kia'): Vehicle => ({
  id, make, model: 'Cerato', variant: '', year: 2020, bodyType: 'Sedan', fuelType: 'Petrol', transmission: 'Automatic',
  odometer: 1, price: 1, priceType: 'Drive away', badge: '', status: 'Available', colour: '', engine: '', seats: 5,
  featured: false, images: [], description: '', features: [], vin: '', stockNumber: '', createdAt: 'x', updatedAt: 'x',
});

test('falls back to seed when nothing is stored', async () => {
  store.clear();
  const list = await readInventory();
  assert.ok(list.length >= 1);
});

test('migrates data saved by the old admin (crown-inventory.json)', async () => {
  store.clear();
  store.set('crown-inventory.json', { body: JSON.stringify([{ id: 'old1', make: 'Ford', model: 'Ranger', year: 2020, bodyType: 'Ute', fuelType: 'Diesel', transmission: 'Automatic', odometer: 5, price: 9, badge: '', status: 'Sold', imageUrl: '', color: 'White', engineSize: '2.0L', seats: 5, featured: false }]), etag: 'L' });
  const list = await readInventory();
  assert.equal(list.length, 1);
  assert.equal(list[0]!.make, 'Ford');
  assert.equal(list[0]!.status, 'Sold');
});

test('writes and reads back, with a dated backup', async () => {
  store.clear();
  store.set('inventory/vehicles.json', { body: JSON.stringify([car('a1')]), etag: 'e0' });
  await mutateInventory((l) => ({ vehicles: [...l, car('b2')], result: null }));
  assert.deepEqual((await readInventory()).map((v) => v.id), ['a1', 'b2']);
  assert.ok([...store.keys()].some((k) => k.startsWith('inventory/backups/')));
});

test('concurrent save is retried, not overwritten', async () => {
  store.clear();
  store.set('inventory/vehicles.json', { body: JSON.stringify([car('a1')]), etag: 'e0' });
  // Someone else saves between our read and our write.
  interfereOnce = () => store.set('inventory/vehicles.json', { body: JSON.stringify([car('a1'), car('zz', 'Mazda')]), etag: 'other' });
  await mutateInventory((l) => ({ vehicles: [...l, car('b2')], result: null }));
  assert.deepEqual((await readInventory()).map((v) => v.id).sort(), ['a1', 'b2', 'zz'], 'both changes kept');
});
