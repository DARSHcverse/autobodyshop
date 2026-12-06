import type { APIRoute } from 'astro';
import { ADMIN_PASSWORD } from 'astro:env/server';
import { createRateLimiter, passwordMatches } from '../../../lib/auth-core';
import { authConfigError, startSession } from '../../../lib/auth';

export const prerender = false;

const limiter = createRateLimiter(5, 15 * 60_000);

// Plain HTML form post (protected by Astro's checkOrigin) → redirect, so login works without JavaScript.
export const POST: APIRoute = async ({ request, cookies, redirect, clientAddress }) => {
  const configError = authConfigError();
  if (configError) return redirect(`/admin/login?error=config`, 303);

  const ip = clientAddress || 'unknown';
  if (!limiter.check(ip)) return redirect('/admin/login?error=locked', 303);

  const form = await request.formData();
  const password = String(form.get('password') ?? '');
  if (!passwordMatches(password, ADMIN_PASSWORD ?? '')) {
    await new Promise((r) => setTimeout(r, 400));
    return redirect('/admin/login?error=invalid', 303);
  }

  limiter.reset(ip);
  startSession(cookies);
  return redirect('/admin', 303);
};
