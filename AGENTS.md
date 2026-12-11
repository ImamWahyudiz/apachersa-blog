# Blog

Blog Astro (static) yang menggabungkan post sendiri dan post dari platform lain.

## Arsitektur

- Post sendiri: markdown di `src/content/posts/`, dirender penuh di `/posts/<id>/` (`src/pages/posts/[id].astro`).
- Post eksternal (dev.to): koleksi `external` di `src/content.config.ts`, diambil dari API saat build. Hanya metadata; card link keluar ke sumber asli, tanpa halaman lokal.
- `src/pages/index.astro` menggabungkan keduanya, urut tanggal. Card dirender oleh `src/components/PostCard.astro`.
- Konfigurasi situs: `src/site.config.ts`. Username dev.to lewat env `DEVTO_USERNAME` (kosong = dinonaktifkan).

## Konvensi

- Frontmatter post: `title`, `description`, `date`, `tags` (skema di `src/content.config.ts`).
- Menambah platform eksternal: buat koleksi baru dengan loader yang memetakan ke skema `external` (`url`, `source`), lalu gabungkan di `index.astro`.
- Loader eksternal harus gagal lembut (return `[]`), jangan sampai merusak build.

## Perintah

- `npm run build` — verifikasi perubahan (harus lolos sebelum selesai).
- `npm run dev` — lihat `astro dev --background` di bawah.
## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

