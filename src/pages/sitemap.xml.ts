import type { APIRoute } from 'astro';
import { SERVICES } from '../data/services';
import { readInventory } from '../lib/inventory-store';
import { publicVehicles, vehicleSlug } from '../lib/vehicles';
import { cachePublic } from '../lib/http';

export const prerender = false;

const STATIC = ['/', '/inventory', '/sell-your-car', '/services', '/about', '/contact', '/privacy'];

export const GET: APIRoute = async ({ site }) => {
  const base = site!.toString().replace(/\/$/, '');
  const vehicles = publicVehicles(await readInventory());
  const urls = [
    ...STATIC.map((p) => ({ loc: `${base}${p === '/' ? '' : p}` || base })),
    ...SERVICES.map((s) => ({ loc: `${base}/services/${s.slug}` })),
    ...vehicles.map((v) => ({ loc: `${base}/inventory/${vehicleSlug(v)}`, lastmod: v.updatedAt })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u.loc}</loc>${'lastmod' in u && u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`;
  const headers = new Headers({ 'Content-Type': 'application/xml; charset=utf-8' });
  cachePublic(headers, 300);
  return new Response(xml, { headers });
};
