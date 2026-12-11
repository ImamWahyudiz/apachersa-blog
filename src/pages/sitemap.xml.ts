import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { parsePostId } from '../lib/i18n';
import { SITE } from '../site.config';

export const GET: APIRoute = async ({ site }) => {
  const origin = (site?.toString() ?? SITE.url).replace(/\/$/, '');
  const basePath = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '');
  const base = origin.endsWith(basePath) ? origin : `${origin}${basePath}`;
  const entries = await getCollection('posts');

  const slugs = new Map<string, Date>();
  for (const e of entries) {
    const { slug } = parsePostId(e.id);
    const prev = slugs.get(slug);
    if (!prev || e.data.date > prev) slugs.set(slug, e.data.date);
  }

  const urlEntry = (enPath: string, idPath: string, lastmod?: Date) => {
    const enUrl = `${base}${enPath}`;
    const idUrl = `${base}${idPath}`;
    const mod = lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : '';
    const links =
      `<xhtml:link rel="alternate" hreflang="en" href="${enUrl}"/>` +
      `<xhtml:link rel="alternate" hreflang="id" href="${idUrl}"/>` +
      `<xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}"/>`;
    return (
      `<url><loc>${enUrl}</loc>${mod}${links}</url>` +
      `<url><loc>${idUrl}</loc>${mod}${links}</url>`
    );
  };

  const urls = [
    urlEntry('/', '/id/'),
    ...Array.from(slugs.entries()).map(([slug, date]) =>
      urlEntry(`/posts/${slug}/`, `/id/posts/${slug}/`, date)
    ),
  ].join('');

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">` +
    urls +
    `</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
