import type { APIRoute } from 'astro';
import { ENQUIRY_FROM_EMAIL, ENQUIRY_TO_EMAIL, RESEND_API_KEY } from 'astro:env/server';
import { z } from 'zod';
import { createRateLimiter } from '../../lib/auth-core';
import { SITE } from '../../lib/site';

export const prerender = false;

const limiter = createRateLimiter(5, 10 * 60_000);

const EnquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  phone: z.string().trim().min(8, 'Please enter a phone number').max(20).regex(/^[0-9+()\s-]+$/, 'Please enter a valid phone number'),
  email: z.union([z.literal(''), z.email('Please enter a valid email')]).default(''),
  topic: z.string().trim().max(60).default('General enquiry'),
  vehicle: z.string().trim().max(160).default(''),
  message: z.string().trim().max(3000).default(''),
  company: z.string().max(0).optional(), // honeypot — real people leave it empty
});

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!limiter.check(clientAddress || 'unknown')) {
    return Response.json({ error: `Too many messages. Please call us on ${SITE.phone}.` }, { status: 429 });
  }
  const form = Object.fromEntries(await request.formData());
  const parsed = EnquirySchema.safeParse(form);
  if (!parsed.success) {
    if ('company' in z.flattenError(parsed.error).fieldErrors) return Response.json({ ok: true }); // bot: pretend success
    return Response.json({ error: 'Please check the highlighted fields.', details: z.flattenError(parsed.error).fieldErrors }, { status: 400 });
  }
  const e = parsed.data;

  if (!RESEND_API_KEY || !ENQUIRY_TO_EMAIL || !ENQUIRY_FROM_EMAIL) {
    console.error('[enquiry] email not configured — enquiry from', e.name, 'could not be delivered');
    return Response.json({ error: `Online enquiries are temporarily unavailable. Please call or text ${SITE.phone}.` }, { status: 503 });
  }

  const rows = [
    ['Name', e.name],
    ['Phone', e.phone],
    ['Email', e.email || '—'],
    ['Enquiry', e.topic],
    ['Vehicle', e.vehicle || '—'],
    ['Message', e.message || '—'],
  ];
  const html = `<h2>New website enquiry</h2><table cellpadding="6">${rows
    .map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${escape(v!).replace(/\n/g, '<br>')}</td></tr>`)
    .join('')}</table>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: ENQUIRY_FROM_EMAIL,
      to: [ENQUIRY_TO_EMAIL],
      ...(e.email ? { reply_to: e.email } : {}),
      subject: `Website enquiry: ${e.topic}${e.vehicle ? ` – ${e.vehicle}` : ''} (${e.name})`,
      html,
      text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    }),
  }).catch(() => null);

  if (!res?.ok) {
    console.error('[enquiry] send failed', res?.status, await res?.text().catch(() => ''));
    return Response.json({ error: `Sorry, that didn't send. Please call or text ${SITE.phone}.` }, { status: 502 });
  }
  return Response.json({ ok: true });
};
