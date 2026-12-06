import { z } from 'zod';

export const BODY_TYPES = ['Sedan', 'Hatchback', 'SUV', 'Ute', 'Wagon', 'Coupe', 'Convertible', 'Van', 'People Mover'] as const;
export const FUEL_TYPES = ['Petrol', 'Diesel', 'Hybrid', 'Plug-in Hybrid', 'Electric', 'LPG'] as const;
export const TRANSMISSIONS = ['Automatic', 'Manual'] as const;
export const STATUSES = ['Available', 'Reserved', 'Sold', 'Draft'] as const;
export const PRICE_TYPES = ['Drive away', 'Excl. government charges'] as const;

export type BodyType = (typeof BODY_TYPES)[number];
export type VehicleStatus = (typeof STATUSES)[number];

const currentYear = new Date().getFullYear();

const trimmed = (max: number) => z.string().trim().max(max);

/** Fields an admin can edit. */
export const VehicleInputSchema = z.object({
  make: trimmed(40).min(1, 'Make is required'),
  model: trimmed(60).min(1, 'Model is required'),
  variant: trimmed(80).default(''),
  year: z.coerce.number().int().min(1950).max(currentYear + 1),
  bodyType: z.enum(BODY_TYPES),
  fuelType: z.enum(FUEL_TYPES),
  transmission: z.enum(TRANSMISSIONS),
  odometer: z.coerce.number().int().min(0).max(2_000_000),
  price: z.coerce.number().int().min(0).max(5_000_000),
  priceType: z.enum(PRICE_TYPES).default('Drive away'),
  badge: trimmed(40).default(''),
  status: z.enum(STATUSES).default('Available'),
  colour: trimmed(40).default(''),
  engine: trimmed(40).default(''),
  seats: z.coerce.number().int().min(1).max(15).default(5),
  featured: z.boolean().default(false),
  images: z.array(z.url({ protocol: /^https$/ })).max(24).default([]),
  description: trimmed(5000).default(''),
  features: z.array(trimmed(80).min(1)).max(60).default([]),
  vin: trimmed(17).default(''),
  stockNumber: trimmed(20).default(''),
});

/**
 * Quick edits from the admin list (status, featured, price, badge). Deliberately has no defaults:
 * `VehicleInputSchema.partial()` would fill missing keys with defaults and wipe photos.
 */
export const VehiclePatchSchema = z
  .object({
    status: z.enum(STATUSES),
    featured: z.boolean(),
    price: z.coerce.number().int().min(0).max(5_000_000),
    badge: trimmed(40),
  })
  .partial()
  .strict();

export const VehicleSchema = VehicleInputSchema.extend({
  id: z.string().regex(/^[a-z0-9]{1,24}$/),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type VehicleInput = z.input<typeof VehicleInputSchema>;
export type Vehicle = z.output<typeof VehicleSchema>;

export function newVehicleId(): string {
  // 10 base36 chars, no hyphens so the id can be parsed from the end of a slug.
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-2);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function vehicleSlug(v: Pick<Vehicle, 'id' | 'year' | 'make' | 'model' | 'variant'>): string {
  return `${slugify(`${v.year} ${v.make} ${v.model} ${v.variant}`)}-${v.id}`;
}

export function idFromSlug(slug: string): string {
  return slug.slice(slug.lastIndexOf('-') + 1);
}

export function vehicleTitle(v: Pick<Vehicle, 'year' | 'make' | 'model' | 'variant'>): string {
  return [v.year, v.make, v.model, v.variant].filter(Boolean).join(' ');
}

export function formatPrice(n: number): string {
  return n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 });
}

export function formatKm(n: number): string {
  return `${n.toLocaleString('en-AU')} km`;
}

/** Vehicles visible on the public site, newest first, featured first. */
export function publicVehicles(all: Vehicle[]): Vehicle[] {
  return all
    .filter((v) => v.status === 'Available' || v.status === 'Reserved')
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.createdAt.localeCompare(a.createdAt));
}

export function isPublic(v: Vehicle): boolean {
  return v.status !== 'Draft';
}

/** Parse a list of unknown records, keeping valid ones (one bad record must never blank the site). */
export function parseVehicles(data: unknown): Vehicle[] {
  if (!Array.isArray(data)) return [];
  const out: Vehicle[] = [];
  for (const item of data) {
    const r = VehicleSchema.safeParse(upgradeLegacy(item));
    if (r.success) out.push(r.data);
    else console.warn('[inventory] skipped invalid vehicle', (item as { id?: string })?.id, r.error.issues[0]);
  }
  return out;
}

/** Converts records saved by the previous (Next.js) admin into the current shape. */
function upgradeLegacy(item: unknown): unknown {
  if (!item || typeof item !== 'object') return item;
  const v = item as Record<string, unknown>;
  if ('images' in v) return v;
  const now = new Date().toISOString();
  const status = v.status === 'Available' || v.status === 'Reserved' || v.status === 'Sold' ? v.status : 'Available';
  return {
    id: String(v.id ?? '').toLowerCase().replace(/[^a-z0-9]/g, '') || newVehicleId(),
    make: v.make,
    model: v.model,
    variant: '',
    year: v.year,
    bodyType: (BODY_TYPES as readonly unknown[]).includes(v.bodyType) ? v.bodyType : 'Sedan',
    fuelType: (FUEL_TYPES as readonly unknown[]).includes(v.fuelType) ? v.fuelType : 'Petrol',
    transmission: v.transmission === 'Manual' ? 'Manual' : 'Automatic',
    odometer: v.odometer ?? 0,
    price: v.price ?? 0,
    badge: typeof v.badge === 'string' ? v.badge : '',
    status,
    colour: typeof v.color === 'string' ? v.color : '',
    engine: typeof v.engineSize === 'string' ? v.engineSize : '',
    seats: v.seats ?? 5,
    featured: Boolean(v.featured),
    images: typeof v.imageUrl === 'string' && v.imageUrl.startsWith('https://') ? [v.imageUrl] : [],
    createdAt: now,
    updatedAt: now,
  };
}
