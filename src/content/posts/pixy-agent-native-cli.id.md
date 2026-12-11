---
title: "Pixy: Bikin satu CLI dan MCP toolkit sendiri karena agent sering mentok di tool eksternal"
description: "Cerita di balik pixy-cli, toolkit lokal offline-first yang agent-native, tetap enak dipakai manusia lewat wizard interaktif, dan punya 38 tool dalam satu paket."
date: 2026-12-11
tags: [cli, ai-agent, mcp, typescript]
---

![Thumbnail Pixy: Agent-Native Local CLI and MCP Toolkit](../../assets/pixy/thumbnail.png "Pixy v2.0: Agent-Native Local CLI and MCP Toolkit")

Lagi asyik delegasiin kerjaan ke coding agent. Semuanya jalan lancar.

Lalu tiba-tiba mentok gara-gara hal sepele di luar nulis kode.

Agent perlu baca isi PDF, cek ukuran atau warna dominan gambar, render diagram Mermaid tanpa buka browser, atau ubah satu nilai di file YAML tanpa ngerusak komentarnya. Ujung-ujungnya selalu salah satu dari dua kejadian ini: aku harus download tool eksternal lagi, atau agent-nya nulis script dadakan yang panjang dan rapuh cuma buat satu tugas kecil.

Tool satuan di luar sana memang banyak dan tinggal download. Masalahnya, satu tool buat satu tugas itu cepat jadi berantakan dan berat karena masing-masing bawa runtime, cara panggil, dan dependensi sendiri.

Jadi aku bikin **Pixy** (`pixy-cli`). Mungkin hasilnya belum sebagus atau selengkap setiap tool spesialis di luar sana, tapi seenggaknya agent-ku punya satu toolkit lokal yang konsisten, offline-first, dan bisa langsung dipakai kapan saja.

## Masalah kecil yang sering bikin macet

Di kerjaan sehari-hari, hambatan kayak gini sering muncul di momen yang nggak terduga. Misalnya pas agent perlu baca PDF spesifikasi proyek, ngecek dimensi dan kontras warna dari screenshot UI, atau ngedit file config YAML yang penuh komentar.

- Tool-nya kepisah-pisah. Ada ImageMagick buat gambar, poppler buat PDF, yq buat YAML, SVGO buat SVG, dan tiap tool punya flag serta format output sendiri.
- Script sekali pakai sering numpuk di repo. Agent jadi sering bikin file Python atau Node sementara di folder kerja cuma buat parse dokumen atau cek kontras warna.
- Banyak CLI didesain cuma buat mata manusia. Penuh spinner, warna ANSI, dan teks bebas yang susah di-parse mesin dengan rapi.

## Kenapa dibuat agent-native

Dari awal, Pixy memang dirancang supaya agent nggak perlu nebak-nebak flag atau baca teks terminal yang berantakan. Semua command, MCP server, sampai wizard interaktifnya digerakkan oleh satu Tool Registry yang sama.

![Output Pixy CLI untuk discovery dan JSON envelope](../../assets/pixy/ss-agent-json.png "Self-discovery dengan pixy catalog dan output JSON terstruktur")

Ada beberapa hal yang bikin alur kerja agent jauh lebih tenang:

- Agent bisa eksplorasi sendiri lewat `pixy catalog --json`, `pixy describe img.diff --json`, atau `pixy agent-docs` buat lihat skema input, opsi, dan contoh tanpa harus baca dokumentasi panjang.
- Kalau pakai `--json` atau `PIXY_OUTPUT=json`, semua hasil maupun error keluar rapi di `stdout` dalam format `{ ok, tool, data, warnings, error?, meta }`, sementara log dipisah ke `stderr`.
- Exit code-nya jelas: `0` sukses, `1` error input atau `--no-clobber`, `2` error internal, dan `3` kalau ada pack opsional yang belum terpasang lengkap dengan petunjuk instalasinya.
- Aman di lingkungan non-TTY. Kalau dipanggil tanpa argumen di script atau CI, Pixy langsung keluar dengan kode `1`, nggak bakal nge-hang nungguin input.
- Bisa jalan sebagai progressive MCP server lewat `pixy mcp`. Satu proses melayani seluruh sesi lewat 3 meta-tool hemat konteks (`pixy_catalog`, `pixy_describe`, `pixy_run`), atau bisa langsung ekspos domain tertentu pakai `--expose img,diagram,doc,data`. Di benchmark lokal, 21 pemanggilan tool butuh 2,8 detik lewat satu server MCP, dibanding 9,3 detik kalau jalan sebagai 21 proses CLI terpisah.

Contoh config MCP-nya simpel, tinggal taruh di Claude Code, Cursor, atau Antigravity:

```json
{
  "mcpServers": {
    "pixy": {
      "command": "pixy",
      "args": ["mcp"]
    }
  }
}
```

Begitu `pixy mcp` nyambung ke agent, alurnya kerasa beda. Agent nggak lagi berhenti buat minta install package tambahan atau bikin script sementara cuma buat cek gambar dan baca PDF, tinggal panggil tool-nya di sesi yang sama dan langsung dapat JSON bersih.

## Tetap enak dipakai langsung

Walaupun fokus utamanya buat agent, aku tetap pengen Pixy nyaman dipakai langsung di terminal kalau lagi malas ngafalin flag.

![Tampilan interactive TTY wizard di Pixy](../../assets/pixy/ss-human-wizard.png "Interactive TTY wizard dengan @clack/prompts saat menjalankan pixy tanpa argumen")

- Jalankan `pixy` tanpa argumen di terminal interaktif (atau double-click `pixy.exe` di Windows), nanti langsung muncul wizard `@clack/prompts` yang memandu pilih domain, aksi, dan path file (termasuk drag-and-drop path di Windows).
- Shorthand lama tetap jalan, misalnya `pixy photo.png -q 80` buat kompres gambar ke WebP.
- Kalau lupa kasih flag `-o`, Pixy otomatis simpan ke `<root>/compress` atau `<root>/pixy-out/<domain>` pakai penomoran aman seperti `name (1).ext`, jadi file asli nggak bakal ketimpa nggak sengaja.

Di luar sesi bareng agent, aku sendiri masih sering pakai langsung di terminal buat hal-hal cepat: kompres aset sebelum commit, bikin paket favicon lewat `pixy img favicon`, atau buka wizard-nya pas lagi lupa nama flag.

## Isi toolkit saat ini

Sekarang Pixy v2.0 punya 38 built-in tool di 12 domain, plus 4 on-demand pack opsional (`pdf-render`, `video`, `ocr`, `diagram-full`) yang baru di-download kalau memang dibutuhkan dan dicek pakai SHA256.

| Domain | Perintah utama | Kegunaan singkat |
| :--- | :--- | :--- |
| `img` | `compress`, `transform`, `inspect`, `diff`, `favicon` | Kompresi WebP/AVIF/GIF, crop dan zoom UI, palet warna MMCQ, pixel diff, paket favicon `.ico` + PWA |
| `svg` | `render`, `optimize`, `inspect` | Rasterisasi SVG ke PNG/WebP (flatten CSS `var()` dan `color-mix()`), optimasi SVGO v4, audit XML |
| `diagram` | `render`, `validate` | Render dan validasi Mermaid serta Graphviz DOT ke SVG/PNG/WebP tanpa Chromium |
| `doc` | `pdf-info`, `pdf-extract`, `pdf-render`*, `office-extract`, `md-convert` | Inspeksi dan ekstrak teks/gambar PDF, `.docx` ke Markdown, `.xlsx` ke JSON/CSV, HTML ke GFM Markdown |
| `data` | `convert`, `query`, `get`, `set`, `delete`, `diff`, `schema` | Konversi JSON/YAML/TOML/CSV/XML, JSONPath RFC 9535, edit YAML/TOML tanpa hapus komentar, validasi JSON Schema |
| `web` | `color` | Konversi HEX/RGB/HSL/OKLCH, cek kontras WCAG 2.1, auto-fix kontras, generator palet 50-950 |
| `crypto` | `cron` | Penjelasan ekspresi cron dan jadwal jalan berikutnya sesuai zona waktu IANA |
| `text` | `encoding` | Deteksi dan konversi UTF-8, UTF-16LE/BE, BOM, Windows-1252, serta normalisasi CRLF/LF |
| `env` | `redact` | Sensor API key, JWT, PEM key, dan string entropi tinggi dari log atau `.env` |
| `net` | `port`, `wait-for`, `archive` | Cari atau kill port TCP, polling kesiapan TCP/HTTP/file, arsip `.zip`/`.tar.gz` aman dari zip-slip |
| `media` | `video`*, `ocr`* | Probe video, contact-sheet frame, trim/GIF/WebP via FFmpeg pack, OCR offline via Tesseract WASM |
| `pack` | `list`, `install`, `remove`, `verify` | Kelola dan verifikasi SHA256 pack opsional di `~/.pixy/packs/` |

*\* Butuh pack opsional on-demand (`pixy pack install <nama>`).*

## Cara pasang dan coba

Cukup butuh Node.js `>=22.12.0` di Windows, macOS, atau Linux:

```bash
# Install global
npm install -g pixy-cli

# Atau langsung coba tanpa install
npx pixy-cli catalog
```

Kalau mau tempel ringkasannya ke `AGENTS.md` atau `CLAUDE.md`, tinggal jalankan:

```bash
pixy agent-docs
```

Kode sumbernya ada di GitHub: [ImamWahyudiz/pixy](https://github.com/ImamWahyudiz/pixy).

## Selanjutnya

Punya satu toolkit buatan sendiri yang beneran kepakai tiap hari rasanya jauh lebih praktis daripada numpuk belasan CLI terpisah dengan dependensi masing-masing. Pixy memang belum sempurna, tapi sudah cukup buat bikin kerjaan agent dan terminal harian jalan lancar.

Berikutnya, aku pengen nambahin converter format gambar khusus (`jpg`, `png`, `jfif`, `ico`, `webp`) dan konversi dokumen dua arah (`PDF <-> DOCX`) supaya urusan manipulasi file lokal makin lengkap di satu tempat.
