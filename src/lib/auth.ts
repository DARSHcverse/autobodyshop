import type { AstroCookies } from 'astro';
import { ADMIN_PASSWORD, ADMIN_SESSION_SECRET } from 'astro:env/server';
import { SESSION_COOKIE, SESSION_TTL_SECONDS, createSessionToken, verifySessionToken } from './auth-core';

export function authConfigError(): string | null {
  if (!ADMIN_PASSWORD) return 'ADMIN_PASSWORD is not set.';
  if (!ADMIN_SESSION_SECRET || ADMIN_SESSION_SECRET.length < 32) return 'ADMIN_SESSION_SECRET must be set (32+ characters).';
  return null;
}

export function isAuthenticated(cookies: AstroCookies): boolean {
  if (authConfigError()) return false;
  return verifySessionToken(cookies.get(SESSION_COOKIE)?.value, ADMIN_SESSION_SECRET ?? '');
}

export function startSession(cookies: AstroCookies): void {
  cookies.set(SESSION_COOKIE, createSessionToken(ADMIN_SESSION_SECRET ?? ''), {
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function endSession(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE, { path: '/' });
}
