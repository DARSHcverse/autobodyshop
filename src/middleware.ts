import { defineMiddleware } from 'astro:middleware';
import { isAuthenticated } from './lib/auth';

const PUBLIC_ADMIN_PATHS = new Set(['/admin/login', '/api/admin/login']);

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export const onRequest = defineMiddleware(async (ctx, next) => {
  // Prerendered pages run middleware at build time only; headers for them live in vercel.json.
  if (ctx.isPrerendered) return next();

  const { pathname } = ctx.url;
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/');
  const isAdminApi = pathname.startsWith('/api/admin/');

  if ((isAdminPage || isAdminApi) && !PUBLIC_ADMIN_PATHS.has(pathname)) {
    if (!isAuthenticated(ctx.cookies)) {
      if (isAdminApi) return Response.json({ error: 'Your session has expired. Please sign in again.' }, { status: 401 });
      return ctx.redirect('/admin/login', 303);
    }
    // Astro's built-in checkOrigin only covers form content types; also guard JSON writes.
    if (isAdminApi && ctx.request.method !== 'GET') {
      const site = ctx.request.headers.get('sec-fetch-site');
      const origin = ctx.request.headers.get('origin');
      const sameOrigin = site ? site === 'same-origin' : origin === ctx.url.origin;
      if (!sameOrigin) return Response.json({ error: 'Cross-site request blocked.' }, { status: 403 });
    }
  }

  const response = await next();
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) response.headers.set(k, v);
  if (isAdminPage || isAdminApi) {
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
});
