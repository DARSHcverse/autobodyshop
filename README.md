# Crown Auto Trading — website & inventory admin

Used car dealer and workshop website for **crownautotrading.com.au** (37 Corners Drive, Tarneit VIC 3029).

**Stack:** Astro 7 · TypeScript (strictest) · Tailwind CSS 4 · React 19 (admin only) · Vercel (hosting + Blob storage) · Zod

- Marketing pages are prerendered static HTML with almost no JavaScript.
- Inventory, car pages, sitemap and the admin are rendered on demand and cached at Vercel's edge for 60 s, so admin changes go live within about a minute.
- Cars and photos are stored in **Vercel Blob**. Every save keeps a dated backup for 30 days (`inventory/backups/`).

## Commands

```bash
npm install
npm run dev      # http://localhost:4321
npm test         # unit tests (auth, validation, storage)
npm run build    # type-check + production build
```

## Environment variables

Copy `.env.example` to `.env` for local work, and set the same values in **Vercel → Project → Settings → Environment Variables**.

| Variable | Required | Purpose |
|---|---|---|
| `ADMIN_PASSWORD` | yes | Password for `/admin` |
| `ADMIN_SESSION_SECRET` | yes | 32+ random characters used to sign admin sessions (`openssl rand -base64 48`) |
| `BLOB_READ_WRITE_TOKEN` | yes | Added automatically when a Blob store is connected to the project |
| `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL`, `ENQUIRY_FROM_EMAIL` | for enquiry form | Website enquiries are emailed via [Resend](https://resend.com). Without these, the form asks people to call instead. |

> The old site's admin password (`crown2024`) was visible in the browser code. It is no longer used, so choose a new, strong password.

## Managing cars (admin)

1. Go to `https://crownautotrading.com.au/admin` and sign in.
2. **Add a car** → fill in the details → add photos (drag and drop, reorder, first photo = cover) → **Add car**.
3. In the list you can change **status** (Available / Reserved / Sold / Draft) and **Feature** a car in one click. Use **Edit** for everything else.
4. **Sold** cars disappear from listings, and their page shows a "Sold" notice (hidden from Google). **Draft** cars are hidden entirely.
5. **Delete** removes the car and its photos permanently. Prefer *Sold* if you want to keep a record.

Photos are resized in the browser before upload, so phone photos are fine. Cars saved by the old admin are imported automatically the first time the new site reads the inventory.

## Editing site content

- Business details, hours, service areas, LMCT/ABN, social links: `src/lib/site.ts`
- Workshop service pages (copy, FAQs, SEO titles): `src/data/services.ts`
- Page copy: `src/pages/*.astro`
- Design tokens (colours, fonts): `src/styles/global.css`, `astro.config.mjs`

## Project structure

```
src/
  pages/            routes (index, inventory/[slug], services/[slug], admin, api/…)
  components/       UI (Header, Footer, VehicleCard, EnquiryForm, admin/AdminApp.tsx)
  lib/              site config, vehicle model, Blob storage, auth, JSON-LD schema
  data/             services content, seed inventory
  middleware.ts     admin auth gate + security headers
tests/              node:test unit tests
```

## SEO checklist after launch

- Verify the domain in Google Search Console and submit `https://crownautotrading.com.au/sitemap.xml`.
- Make sure the name, address and phone on the Google Business Profile match `src/lib/site.ts` exactly.
- Set `googleReviewsUrl`, `lmct`, `abn` and social links in `src/lib/site.ts`.
- Upload real photos for every car. Listings with photos earn far more clicks and enquiries.
