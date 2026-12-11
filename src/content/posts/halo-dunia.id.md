---
title: Halo Dunia
description: Post pertama di blog ini sekaligus uji coba rendering link, gambar, video, iframe, dan blok kode dari Markdown murni Astro.
date: 2026-12-11
tags: [meta, astro, markdown]
---

Ini adalah tulisan pertama di blog ini. Desainnya mengadaptasi palet gelap dari halaman profil utama agar tetap konsisten, namun kontras dan jarak bacanya dihaluskan supaya mata tidak cepat lelah saat membaca artikel panjang.

> Blog ini dibangun memakai file `.md` standar Astro — tanpa MDX — dengan plugin *remark* dan *rehype* ringan agar media tetap ergonomis ditulis.

## Tautan dan Tipografi Bacaan

Tautan internal seperti [kembali ke beranda](/) dibuka langsung di tab yang sama, sementara tautan eksternal seperti [Dokumentasi Resmi Astro](https://docs.astro.build) otomatis mendapat penanda panah dan atribut `target="_blank" rel="noopener noreferrer"`.

### Kenapa Memilih Kontras Halus?

Latar hitam pekat (`#000000`) dengan teks putih murni (`#ffffff`) sering menimbulkan efek *halation* di layar OLED. Dengan sedikit mengangkat warna kanvas ke `#070b14` dan melembutkan teks isi ke `#cfd9ec`, bacaan panjang terasa jauh lebih tenang — dan tetap tersedia tombol tema terang di pojok kanan atas.

## Gambar Lokal Teroptimasi

Gambar yang ditulis dengan sintaks Markdown standar otomatis dibungkus ke dalam elemen `<figure>` lengkap dengan `<figcaption>` jika *title* diisi:

![Diagram alur pipeline Markdown blog](../../assets/diagram-arsitektur.svg "Pipeline .md murni di Astro: gambar, video, dan embed tanpa MDX")

## Video Langsung dari Sintaks Markdown

File video `.mp4`, `.webm`, atau `.ogg` bisa langsung ditulis memakai sintaks gambar Markdown (`![caption](url.mp4)`), atau tetap memakai tag `<video>` HTML mentah jika butuh atribut khusus:

![Contoh render video MP4 langsung dari sintaks Markdown](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4)

## Embed dan Iframe Responsif

Untuk menyematkan konten interaktif atau video eksternal, cukup tempelkan URL YouTube/Vimeo/CodePen/Figma berdiri sendiri di satu baris, atau gunakan sintaks `[embed](url)` untuk iframe umum dengan rasio aspek `16 / 9` (bisa dikustomisasi seperti `[embed:4/3](url)`):

https://www.youtube.com/watch?v=dsTXcSeAZq8

[embed:16/9](https://example.com "Contoh embed iframe umum melalui sintaks [embed] Markdown")

## Blok Kode Dual-Theme

Blok kode otomatis mengikuti tema aktif (Tokyo Night pada mode gelap, GitHub Light pada mode terang):

```ts
export function sapa(nama: string): string {
  return `Halo, ${nama}! Selamat membaca.`;
}
```

| Fitur Media | Sintaks di `.md` | Hasil Render |
| :--- | :--- | :--- |
| Link eksternal | `[teks](https://...)` | `target="_blank"` + indikator `↗` |
| Gambar + caption | `![alt](path.png "Caption")` | `<figure>` + `<figcaption>` |
| Video | `![caption](video.mp4)` | `<video controls playsinline>` |
| Embed iframe | `[embed](https://...)` atau bare URL | `<iframe loading="lazy">` responsif |
