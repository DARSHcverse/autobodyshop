import { z } from 'zod';
import { StorageNotConfiguredError } from './inventory-store';

export function jsonError(message: string, status: number, details?: unknown): Response {
  return Response.json({ error: message, ...(details ? { details } : {}) }, { status });
}

/** Map thrown errors to safe JSON responses (no stack traces leak to the client). */
export function handleError(err: unknown): Response {
  if (err instanceof z.ZodError) {
    return jsonError('Please check the highlighted fields.', 400, z.flattenError(err).fieldErrors);
  }
  if (err instanceof StorageNotConfiguredError) return jsonError(err.message, 503);
  if (err instanceof SyntaxError) return jsonError('Invalid request body.', 400);
  console.error('[api]', err);
  return jsonError(err instanceof Error && err.message.startsWith('Inventory was changed') ? err.message : 'Something went wrong. Please try again.', 500);
}
