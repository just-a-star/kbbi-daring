# KBBI VI Monochrome

1. Mengganti `@cloudflare/next-on-pages` (yang sudah usang dan menarik ribuan dependensi lama `@vercel/*`, `undici`, `tar`, `esbuild`, `braces`, `cookie`) menjadi **`@opennextjs/cloudflare`**.
2. Memperbarui **`wrangler` ke `^4.151.1`** dan **`next` ke `^16.3.0`** (`react@^19.2.0`).
3. Menambahkan blok `"overrides"` dan `"allowScripts"` pada `package.json` untuk mengunci `esbuild`, `sharp`, `postcss`, `undici`, `tar`, `ws`, dan `@fastify/busboy` ke versi aman terbaru.

## Cara Update di Folder Lokal Anda

Jalankan perintah berikut di terminal (`.../kbbi/kbbi-v6-cloudflare-nextjs`):

```bash
# 1. Hapus node_modules dan lockfile lama
rm -rf node_modules package-lock.json

# 2. Salin package.json, open-next.config.ts, wrangler.toml, dan next.config.mjs terbaru dari arsip ini, lalu instal:
npm install

# 3. Verifikasi audit keamanan (0 vulnerabilities)
npm audit

# 4. Inisialisasi schema & jalankan ETL sampel (atau gunakan kbbi_v6.1.0_full.csv)
npm run d1:schema
npm run etl
npm run etl:sample
npm run d1:seed:local

# 5. Jalankan server pengembangan lokal
npm run dev
```
