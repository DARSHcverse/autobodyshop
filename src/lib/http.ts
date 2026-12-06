/** CDN-cache an on-demand page: fresh within ~1 min of an admin change, instant for visitors. */
export function cachePublic(headers: Headers, seconds = 60): void {
  headers.set('Cache-Control', `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=600`);
}
