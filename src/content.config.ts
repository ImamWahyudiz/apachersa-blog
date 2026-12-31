import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { SITE } from './site.config';

// Post sendiri: markdown lengkap, dirender di /posts/<id>
const posts = defineCollection({
  loader: glob({
    pattern: ['**/*.md', '!**/*.id.md'],
    base: './src/content/posts',
  }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
  }),
});

// Post eksternal (dev.to): hanya metadata, card link keluar ke sumber aslinya
const external = defineCollection({
  loader: async () => {
    if (!SITE.devto) return [];
    try {
      const res = await fetch(`https://dev.to/api/articles?username=${SITE.devto}&per_page=100`);
      if (!res.ok) {
        console.warn(`dev.to fetch gagal: ${res.status}`);
        return [];
      }
      const items: any[] = await res.json();
      return items.map((a) => ({
        id: `devto-${a.id}`,
        title: a.title,
        description: a.description,
        date: a.published_at,
        tags: a.tag_list ?? [],
        url: a.url,
        canonicalUrl: a.canonical_url || undefined,
        source: 'dev.to',
        readingMinutes: typeof a.reading_time_minutes === 'number' ? a.reading_time_minutes : undefined,
        image: (a.cover_image || a.social_image) ?? undefined,
      }));
    } catch (err) {
      console.warn('dev.to fetch gagal:', err);
      return [];
    }
  },
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    url: z.string().url(),
    canonicalUrl: z.string().url().optional(),
    source: z.string(),
    readingMinutes: z.number().optional(),
    image: z.string().url().optional(),
  }),
});

export const collections = { posts, external };
