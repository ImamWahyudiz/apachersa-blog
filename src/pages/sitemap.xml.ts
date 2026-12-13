import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../site.config';

export const GET: APIRoute = async ({ site }) => {
  const origin = (site?.toString() ?? SITE.url).replace(/\/$/, '');
  const basePath = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '');
  const base = origin.endsWith(basePath) ? origin : `${origin}${basePath}`;
  const posts = await getCollection('posts');

  const urls = [
    `<url><loc>${base}/</loc></url>`,
    ...posts.map(
      (p) =>
        `<url><loc>${base}/posts/${p.id}/</loc><lastmod>${p.data.date.toISOString().slice(0, 10)}</lastmod></url>`
    ),
  ].join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
