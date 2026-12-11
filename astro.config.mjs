// @ts-check
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import satteriMediaPlugin from './src/lib/markdown/remark-media.mjs';
import satteriProseEnhancePlugin from './src/lib/markdown/rehype-prose-enhance.mjs';

// https://astro.build/config
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://blog.imamwahyudiz.my.id',
  base: process.env.SITE_BASE ?? '/',
  markdown: {
    processor: satteri({
      mdastPlugins: [satteriMediaPlugin],
      hastPlugins: [satteriProseEnhancePlugin],
    }),
    shikiConfig: {
      themes: {
        dark: 'tokyo-night',
        light: 'github-light',
      },
      defaultColor: false,
    },
  },
});
