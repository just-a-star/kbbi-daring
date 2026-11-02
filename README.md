# KBBI VI Formal Editorial (v5.0) — Next.js 16 + OpenNext Cloudflare + Hyperdrive (PostgreSQL) + Workers KV

KBBI Edisi VI (v6.1.0) berjalan di Cloudflare Workers dengan tiga lapis baca:

1. **L1 Isolate memory + L2 Cloudflare Workers KV (`KBBI_KV`)** — 0 pembacaan database untuk key yang sudah hangat.
2. **Cloudflare Hyperdrive → PostgreSQL (`HYPERDRIVE`)** — connection pooling hangat di edge, query SELECT di-cache Hyperdrive, tanpa kuota baca baris D1.
3. **Static Edge Shards (`public/shards/`)** — autocomplete dari CDN tanpa menyentuh database.

Fitur PostgreSQL yang dipakai:

| Kebutuhan          | Implementasi v5.0                                                       |
| ------------------ | ----------------------------------------------------------------------- |
| Hub Bidang Ilmu    | `tags_bidang_json @> '["Hukum"]'::jsonb` + GIN `jsonb_path_ops`         |
| Typo tolerance     | `pg_trgm` (`kata % $1`, `similarity(kata, $1)`) + GIN `gin_trgm_ops`    |
| Pencarian definisi | Generated `tsvector` (`fts_doc`) + `plainto_tsquery('simple', $1)`      |
| Rima / sajak       | Composite B-Tree `(rhyme_suffix, is_tidak_baku, popularity_rank, slug)` |
| Baku vs tidak baku | Tabel `baku_map` + indeks dua arah                                      |

## Daftar Rute

- `/` — Beranda, pencarian hero, dan rekomendasi terhubung
- `/[kata]` — Entri kata: suku kata, lafal, etimologi, definisi, pohon morfologi, rima, JSON-LD
- `/baku` & `/baku/[slug]` — Indeks & perbandingan kata baku vs tidak baku
- `/rima` & `/rima/[suku]` — Pencari rima / sajak akhir
- `/bidang` & `/bidang/[tag]` — Direktori 85+ bidang keilmuan
- `/imbuhan` & `/imbuhan/[slug]` — Hub morfologi dan imbuhan
- `/kelas` & `/kelas/[slug]` — Indeks kelas kata
- `/api/search` — Fallback pencarian PostgreSQL (prefix → baku_map → pg_trgm → FTS)
- `/api/kv-status` — Diagnostik Hyperdrive, indeks PostgreSQL, dan Workers KV

## Mengisi PostgreSQL dari Nol (pipeline ETL)

Database PostgreSQL yang masih kosong diisi sepenuhnya dari `data/kbbi_v6.1.0_full.csv` melalui pipeline yang sudah ada. Tidak ada langkah D1 yang tersisa.

```bash
# 0. Dependensi
npm install

# 1. Konfigurasi koneksi
cp .env.example .env
# Edit .env:
# DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"

# 2. Buat tabel + indeks (idempotent)
npm run pg:schema

# 3. Generate seed PostgreSQL + shards + KV seed
npm run etl

# 4. Muat seluruh data ke PostgreSQL
npm run pg:seed

# 5. Verifikasi indeks dan jumlah baris
npm run pg:verify
bash scripts/psql.sh -c "SELECT COUNT(*) AS lemmas FROM lemmas; SELECT COUNT(*) AS baku FROM baku_map;"

# 6. Jalankan aplikasi
npm run dev
```

`npm run pg:schema`, `npm run pg:seed`, dan `npm run pg:verify` otomatis memuat `.env` melalui `scripts/psql.sh`, jadi tidak perlu `export DATABASE_URL` manual.

### Output pipeline ETL

| Path                            | Isi                                                        | Ukuran (dataset penuh) |
| ------------------------------- | ---------------------------------------------------------- | ---------------------- |
| `build_sql/postgres/part_*.sql` | 11 chunk batched `INSERT ... ON CONFLICT (slug) DO UPDATE` | ~407 MB                |
| `migrations/postgres_seed.sql`  | Entrypoint psql (`\ir` ke setiap chunk)                    | kecil                  |
| `public/shards/*.json`          | Autocomplete prefix, rima, bidang, `baku-index.json`       | ~43 MB                 |
| `build_kv/kv_seed.json`         | Bulk seed Workers KV dengan key `kbbi:v5:*`                | ~21 MB                 |

Setiap statement `INSERT` membawa hingga **200 lema sekaligus**, sehingga loading ke PostgreSQL lokal maupun remote hanya butuh ~1.000 round-trip (bukan 194.000). Gunakan `--chunk-size` (default 100 statement per file) jika ingin memecah transaksi lebih kecil.

Perkiraan waktu `npm run pg:seed`: **di bawah 1 menit** untuk PostgreSQL lokal, dan **sekitar 10 menit** untuk PostgreSQL remote dengan upload ~1–2 Mbps (payload SQL ~407 MB). Waktu tersebut didominasi upload, bukan query.

> Dataset penuh mengirim sekitar **407 MB SQL** ke server. Pada koneksi remote dengan upload lambat, `npm run pg:seed` bisa memakan beberapa menit. Jalankan sekali dan biarkan sampai selesai; proses ini idempotent dan aman diulang.

`build_sql/` dan `public/shards/` bersifat generated (lihat `.gitignore`). Setelah clone baru, jalankan `npm run etl` sebelum `npm run pg:seed`.

### Mengosongkan lalu memuat ulang

```bash
# Jika tabel sudah ada tetapi ingin memuat ulang data:
npm run pg:schema   # aman dijalankan berulang (CREATE ... IF NOT EXISTS)
npm run pg:seed     # upsert per slug, aman dijalankan berulang

# Jalankan ETL lagi hanya jika CSV berubah atau build_sql/ dihapus:
npm run etl
```

### Dataset sampel (opsional)

```bash
npm run etl:sample   # mengganti shards & KV seed dengan sampel kecil
npm run pg:seed      # hanya 51+ lema sampel
# Kembali ke dataset penuh: npm run etl && npm run pg:seed
```

Hasil yang diharapkan untuk dataset penuh: **194.481 lema** dan **105 pasangan baku/tidak baku** (termasuk pasangan kurasi seperti `apotek/apotik` dan `analisis/analisa`).

`wrangler.toml` sudah menyertakan `localConnectionString` untuk `next dev` / `wrangler dev`.
Saat binding Hyperdrive tidak tersedia, aplikasi otomatis memakai `DATABASE_URL`, lalu fallback corpus in-memory.

## Deploy ke Cloudflare

```bash
# 1. Buat konfigurasi Hyperdrive (sekali saja) yang menunjuk ke PostgreSQL
#    yang sudah diisi pada langkah pipeline di atas.
npx wrangler hyperdrive create kbbi-postgres \
  --connection-string="postgresql://USER:PASSWORD@HOST:5432/DATABASE"

# 2. Salin id hasil perintah di atas ke [[hyperdrive]] pada wrangler.toml
npx wrangler hyperdrive list

# 3. Buat namespace KV dan salin id/preview_id ke wrangler.toml
npx wrangler kv namespace create KBBI_KV
npx wrangler kv namespace create KBBI_KV --preview

# 4. Seed KV (mempercepat cold start hub) lalu deploy
#    Pastikan id/preview_id di wrangler.toml bukan placeholder nol.
npm run kv:seed:prod
npm run deploy
```

Jika `KV` belum dikonfigurasi, aplikasi tetap berjalan dengan L1 cache + PostgreSQL; static shards tetap melayani autocomplete dari CDN.

## Verifikasi

```bash
npm run pg:verify                        # EXPLAIN + daftar indeks PostgreSQL
curl http://localhost:3000/api/kv-status # status Hyperdrive, indeks, dan KV
```

## Catatan ETL

`scripts/etl_csv_to_postgres.py` adalah satu-satunya pipeline data (D1 sudah tidak dipakai):

- Membaca `data/kbbi_v6.1.0_full.csv` (194.692 baris, 194.481 lema unik).
- Menulis 11 chunk SQL batched + entrypoint `migrations/postgres_seed.sql`.
- Menulis ulang `public/shards/` dan `build_kv/kv_seed.json` (key `kbbi:v5:*`).
- Membuat `baku_map` dari relasi `varian` ditambah pasangan kurasi umum (`apotek/apotik`, `analisis/analisa`, dll.).
- Idempotent: semua insert memakai `ON CONFLICT (slug) DO UPDATE` / `DO NOTHING`.

Jalankan `npm run etl` setiap kali CSV berubah; menjalankan `npm run pg:seed` berulang kali aman.
