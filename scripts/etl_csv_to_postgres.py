#!/usr/bin/env python3
"""
KBBI v6.1.0 CSV -> PostgreSQL (Cloudflare Hyperdrive) + Static Edge Shards + KV Seed
=================================================================================
v5.0 pipeline:
  1. Writes chunked PostgreSQL seed files (`build_sql/postgres/part_XXXX.sql`) plus
     a psql entrypoint (`migrations/postgres_seed.sql`) using INSERT ... ON CONFLICT.
  2. Pre-computes senses_json / relations_json / rhymes_json at build time so each
     word page needs a single row read through Hyperdrive.
  3. Emits static prefix shards (`public/shards/<prefix2>.json`) for zero-database
     autocomplete, rhyme/bidang shards, and `build_kv/kv_seed.json` for Workers KV.

Usage:
  python3 scripts/etl_csv_to_postgres.py --input ./data/kbbi_v6.1.0_full.csv
"""

import argparse
import csv
import json
import os
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

WORD_CLASS_MAP = {
    "n": "Nomina / Kata Benda",
    "nomina": "Nomina / Kata Benda",
    "v": "Verba / Kata Kerja",
    "verba": "Verba / Kata Kerja",
    "a": "Adjektiva / Kata Sifat",
    "adjektiva": "Adjektiva / Kata Sifat",
    "adv": "Adverbia / Kata Keterangan",
    "adverbia": "Adverbia / Kata Keterangan",
    "num": "Numeralia / Kata Bilangan",
    "numeralia": "Numeralia / Kata Bilangan",
    "p": "Partikel / Kata Tugas",
    "partikel": "Partikel / Kata Tugas",
    "pron": "Pronomina / Kata Ganti",
    "pronomina": "Pronomina / Kata Ganti",
    "klitik": "Klitik",
    "bentuk terikat": "Bentuk Terikat",
    "prefiks": "Prefiks / Awalan",
    "infiks": "Infiks / Sisipan",
    "sufiks": "Sufiks / Akhiran",
    "konfiks": "Konfiks / Imbuhan Gabung",
}

DOMAIN_TAG_MAP = {
    "adm": "Administrasi & Kepegawaian",
    "administrasi": "Administrasi & Kepegawaian",
    "agama": "Agama",
    "agm": "Agama",
    "anat": "Anatomi",
    "antr": "Antropologi",
    "ark": "Arkeologi",
    "ars": "Arsitektur",
    "astrol": "Astrologi",
    "astrologi": "Astrologi",
    "astron": "Astronomi",
    "astro": "Astronomi",
    "astronomi": "Astronomi",
    "bio": "Biologi",
    "biologi": "Biologi",
    "bisnis": "Bisnis & Perniagaan",
    "bot": "Botani",
    "bud": "Agama Buddha",
    "dem": "Demografi",
    "dik": "Pendidikan",
    "pendidikan": "Pendidikan",
    "dirg": "Dirgantara",
    "dok": "Kedokteran & Fisiologi",
    "ek": "Ekonomi & Keuangan",
    "ekol": "Ekologi",
    "el": "Elektronika & Kelistrikan",
    "ent": "Entomologi",
    "far": "Farmasi",
    "film": "Perfilman",
    "filol": "Filologi",
    "fil": "Filsafat",
    "fils": "Filsafat",
    "fis": "Fisika",
    "ft": "Fotografi",
    "fot": "Fotografi",
    "geo": "Geografi & Geologi",
    "geof": "Geofisika",
    "graf": "Grafika",
    "gz": "Ilmu Gizi",
    "han": "Pertahanan",
    "hid": "Hidrologi",
    "hidm": "Hidrometeorologi",
    "hin": "Agama Hindu",
    "hot": "Perhotelan",
    "hub": "Perhubungan",
    "huk": "Hukum",
    "hukum": "Hukum",
    "hut": "Kehutanan",
    "idt": "Perindustrian",
    "if": "Teknologi Informasi",
    "ti": "Teknologi Informasi",
    "ikn": "Perikanan",
    "isl": "Agama Islam",
    "kap": "Perkapalan",
    "kat": "Agama Katolik",
    "kes": "Kesehatan",
    "keu": "Keuangan & Perbankan",
    "kim": "Kimia",
    "kom": "Ilmu Komunikasi",
    "komp": "Komputer",
    "kos": "Kosmologi / Tata Rias",
    "kris": "Agama Kristen",
    "lay": "Pelayaran",
    "lgk": "Lingkungan",
    "ling": "Linguistik",
    "linguistik": "Linguistik",
    "man": "Manajemen",
    "mat": "Matematika",
    "mek": "Mekanika",
    "met": "Meteorologi",
    "mtr": "Meteorologi",
    "metal": "Metalurgi",
    "mik": "Mikologi",
    "mil": "Kemiliteran",
    "militer": "Kemiliteran",
    "min": "Mineralogi",
    "mus": "Musik",
    "nanotek": "Nanoteknologi",
    "olr": "Olahraga",
    "osn": "Oseanografi",
    "oto": "Otomotif",
    "otom": "Otomotif",
    "pang": "Ilmu Pangan",
    "pet": "Petrologi / Migas",
    "pls": "Kepolisian",
    "pol": "Politik & Pemerintahan",
    "prm": "Pramuka",
    "prw": "Pariwisata",
    "par": "Pariwisata",
    "psi": "Psikologi",
    "pust": "Perpustakaan",
    "rpb": "Rupabumi",
    "sas": "Sastra",
    "sd": "Pendidikan Dasar",
    "sen": "Kesenian",
    "sn": "Kesenian",
    "sip": "Teknik Sipil",
    "teknik sipil": "Teknik Sipil",
    "sos": "Sosiologi",
    "stat": "Statistika",
    "tamb": "Pertambangan",
    "tan": "Pertanian",
    "tas": "Tasawuf",
    "tbg": "Tata Boga",
    "tbs": "Tata Busana",
    "trs": "Tata Rias",
    "tek": "Teknik & Rekayasa",
    "telekom": "Telekomunikasi",
    "tel": "Telekomunikasi",
    "terb": "Penerbangan",
    "tern": "Peternakan",
    "tn": "Ilmu Tanah",
    "trp": "Transportasi",
    "zool": "Zoologi",
}

KBBI_V6_SENSE_PATCHES = {
    ("bintang", 1): {
        "pos_code": "n",
        "bidang_code": "Astron",
        "def_raw": "benda langit yg mampu memancarkan cahaya dan memproduksi energi sendiri, msl matahari",
    },
    ("matahari", 1): {
        "pos_code": "n",
        "bidang_code": "Astron",
        "def_raw": "bintang yg merupakan pusat tata surya, memancarkan panas dan cahaya ke bumi dan planet-planet lain yg mengedarinya",
    },
    ("bulan", 1): {
        "pos_code": "n",
        "bidang_code": "Astron",
        "def_raw": "benda langit yg mengitari bumi, bersinar pd malam hari krn pantulan sinar matahari",
    },
    ("bumi", 1): {
        "pos_code": "n",
        "bidang_code": "Astron",
        "def_raw": "planet ketiga dr matahari tempat manusia hidup; dunia; jagat",
    },
}

INLINE_ABBR = [
    (re.compile(r"\byg\b"), "yang"),
    (re.compile(r"\bdng\b"), "dengan"),
    (re.compile(r"\bdl\b"), "dalam"),
    (re.compile(r"\btt\b"), "tentang"),
    (re.compile(r"\bdr\b"), "dari"),
    (re.compile(r"\bkp\b"), "kependekan dari"),
    (re.compile(r"\bkpd\b"), "kepada"),
    (re.compile(r"\btsb\b"), "tersebut"),
    (re.compile(r"\bki\b"), "(kiasan)"),
    (re.compile(r"\bcak\b"), "(ragam cakapan)"),
    (re.compile(r"\bark\b"), "(arkais)"),
    (re.compile(r"\bsbg\b"), "sebagai"),
    (re.compile(r"\bpd\b"), "pada"),
    (re.compile(r"\bkrn\b"), "karena"),
    (re.compile(r"\bmsl\b"), "misalnya"),
    (re.compile(r"\bdsb\b"), "dan sebagainya"),
    (re.compile(r"\bdll\b"), "dan lain-lain"),
    (re.compile(r"\bthd\b"), "terhadap"),
    (re.compile(r"\bspt\b"), "seperti"),
]

# Lema yang salah tag kelas kata pada ekspor CSV sumber. Nilai di sini
# menggantikan tags_kelas dan tag POS di setiap sense.
CURATED_POS_OVERRIDES = {
    # `à` bertag [n] di CSV, padahal KBBI VI menggolongkannya sebagai partikel.
    "à": ["Partikel / Kata Tugas"],
}

# The full KBBI export contains many non-standard forms as standalone rows
# without a `varian` link. This curated list keeps the baku-vs-tidak-baku
# feature useful for the most common cases. (baku_slug, tidak_baku_slug)
CURATED_BAKU_PAIRS = [
    ("apotek", "apotik"),
    ("analisis", "analisa"),
    ("praktik", "praktek"),
    ("risiko", "resiko"),
    ("jadwal", "jadual"),
    ("kualitas", "kwalitas"),
    ("aktivitas", "aktifitas"),
    ("efektivitas", "efektifitas"),
    ("ijazah", "ijasah"),
    ("izin", "ijin"),
    ("silakan", "silahkan"),
    ("salat", "shalat"),
    ("metode", "metoda"),
    ("objek", "obyek"),
    ("subjek", "subyek"),
    ("aktif", "aktip"),
    ("pasif", "pasip"),
    ("telepon", "telpon"),
    ("manajemen", "managemen"),
    ("sistem", "sistim"),
    ("definisi", "difinisi"),
    ("hierarki", "hirarki"),
    ("karier", "karir"),
    ("kategori", "katagori"),
    ("komersial", "komersil"),
    ("museum", "musium"),
    ("nomor", "nomer"),
    ("proyek", "projek"),
    ("rezeki", "rejeki"),
    ("sertifikat", "sertipikat"),
    ("standar", "standard"),
    ("survei", "survey"),
    ("teknik", "tehnik"),
    ("teknologi", "tehnologi"),
    ("zaman", "jaman"),
    ("foto", "photo"),
    ("tim", "team"),
]

PG_COLUMNS = [
    "slug",
    "kata",
    "lema_raw",
    "syllables",
    "pelafalan",
    "etimologi",
    "dasar_slug",
    "dasar_kata",
    "rhyme_suffix",
    "prefix_2",
    "prefix_3",
    "is_tidak_baku",
    "baku_redirect_from",
    "baku_pair_slug",
    "tags_kelas_json",
    "tags_bahasa_json",
    "tags_bidang_json",
    "tags_ragam_json",
    "senses_json",
    "relations_json",
    "rhymes_json",
    "makna_raw",
    "makna_expanded",
    "popularity_rank",
]

JSON_COLUMNS = {
    "tags_kelas_json",
    "tags_bahasa_json",
    "tags_bidang_json",
    "tags_ragam_json",
    "senses_json",
    "relations_json",
    "rhymes_json",
}


def slugify(text: str) -> str:
    raw = (text or "").strip().lower()
    if raw == "à":
        return "à"
    norm = unicodedata.normalize("NFKD", raw)
    ascii_str = "".join(c for c in norm if not unicodedata.combining(c))
    slug = re.sub(r"[^a-z0-9\-]+", "-", ascii_str).strip("-")
    return slug or raw


def expand_domain(tag: str) -> str:
    clean = tag.strip().lower()
    return DOMAIN_TAG_MAP.get(clean, tag.strip())


def expand_text(raw: str) -> str:
    if not raw:
        return ""
    out = re.sub(r"Etimologi:\s*\[[^\]]*\]\s*", "", raw, flags=re.IGNORECASE)
    out = re.sub(
        r"\[([^\]]+)\]",
        lambda m: (
            f"[{WORD_CLASS_MAP[m.group(1).strip().lower()]}]"
            if m.group(1).strip().lower() in WORD_CLASS_MAP
            else (
                f"[Bidang: {DOMAIN_TAG_MAP[m.group(1).strip().lower()]}]"
                if m.group(1).strip().lower() in DOMAIN_TAG_MAP
                else f"[{m.group(1).strip()}]"
            )
        ),
        out,
    )
    for pattern, repl in INLINE_ABBR:
        out = pattern.sub(repl, out)
    return re.sub(r"\s{2,}", " ", out).strip()


def truncate_at_word(text: str, limit: int) -> str:
    """Potong teks pada batas kata terdekat (jangan memotong kata di tengah)."""
    clean = re.sub(r"\s+", " ", (text or "")).strip()
    if len(clean) <= limit:
        return clean
    cut = clean[:limit]
    space = cut.rfind(" ")
    body = cut[:space] if space > int(limit * 0.6) else cut
    return re.sub(r"[\s,;:.\-–—]+$", "", body) + "…"


def split_pipe(val: str) -> list[str]:
    if not val:
        return []
    return [item.strip() for item in val.split("|") if item.strip()]


def extract_syllables_and_rhyme(kata: str, lema_raw: str) -> tuple[str, str]:
    lemas = split_pipe(lema_raw)
    first_lema = lemas[0] if lemas else kata
    clean_lema = re.sub(r"\s*\(\d+\)$", "", first_lema).strip()
    clean_lema = re.sub(r"\d+$", "", clean_lema).strip()
    if "·" in clean_lema or "." in clean_lema:
        syllables = clean_lema.replace(".", "·")
        parts = [p for p in syllables.split("·") if p]
        rhyme = slugify(parts[-1]) if parts else ""
        return syllables, rhyme
    norm = slugify(kata)
    m = re.search(r"([bcdfghjklmnpqrstvwxyz]?[aiueo]+[bcdfghjklmnpqrstvwxyz]*)$", norm)
    rhyme = m.group(1) if m and len(norm) >= 3 else norm[-3:]
    return clean_lema, rhyme


def parse_senses(
    makna_raw: str,
    contoh_raw: str,
    kata: str,
    slug: str,
    tags_kelas_raw: list[str],
    tags_bidang_raw: list[str],
) -> list[dict]:
    examples = split_pipe(contoh_raw)
    norm_makna = makna_raw.replace("\u00a0", " ").strip()
    if not norm_makna:
        return []

    norm_makna = re.sub(r"Etimologi:\s*\[[^\]]*\]\s*", "", norm_makna, flags=re.IGNORECASE)
    # "bentuk tidak baku: a; b; c 1. [n] ..." bukan sebuah makna.
    norm_makna = re.sub(
        r"^\s*bentuk tidak baku\s*:\s*[^:]+?(?=\s*\d+\.\s|\s*\[)",
        "",
        norm_makna,
        flags=re.IGNORECASE,
    )
    norm_makna = re.sub(r"(?:\s*\|\s*(?:\[[^\]]+\]\s*)+)+$", "", norm_makna).strip()
    norm_makna = re.sub(r"\s*\|\s*(?=\[|[0-9]+\.)", " ; ", norm_makna)
    parts = [
        p.strip()
        for p in re.split(r"(?:^|;\s*|\s+)(?=\d+\.\s)|\s*;\s*(?=\[[a-zA-Z])", norm_makna)
        if p.strip()
    ]
    senses = []
    for idx, part in enumerate(parts, start=1):
        clean = re.sub(r"^\d+\.\s*", "", part.strip()).strip()
        clean = re.sub(r"^Etimologi:\s*\[[^\]]*\]\s*", "", clean, flags=re.IGNORECASE).strip()

        pos_code = ""
        bidang_code = ""

        while True:
            m_bracket = re.match(r"^\[([^\]]+)\]\s*(.*)$", clean)
            if not m_bracket:
                break
            tag_val = m_bracket.group(1).strip()
            clean = m_bracket.group(2).strip()
            t_low = tag_val.lower()
            if t_low in WORD_CLASS_MAP and not pos_code:
                pos_code = tag_val
            elif t_low in DOMAIN_TAG_MAP and not bidang_code:
                bidang_code = tag_val
            elif not pos_code:
                pos_code = tag_val

        m_unbracket = re.match(r"^(n|v|a|adv|num|p|pron)\b\s*(.*)$", clean)
        if m_unbracket and not pos_code:
            pos_code = m_unbracket.group(1)
            clean = m_unbracket.group(2).strip()

        m_dom_unbracket = re.match(r"^([A-Z][a-zA-Z]{1,6})\b\s+(.*)$", clean)
        if m_dom_unbracket and m_dom_unbracket.group(1).lower() in DOMAIN_TAG_MAP and not bidang_code:
            bidang_code = m_dom_unbracket.group(1)
            clean = m_dom_unbracket.group(2).strip()

        inline_examples = []
        if ": " in clean:
            def_part, ex_part = clean.split(": ", 1)
            clean = def_part.strip()
            if ex_part.strip().rstrip(";"):
                inline_examples.append(ex_part.strip().rstrip("; ").strip())

        body_raw = clean.rstrip(":; ").strip()

        if not body_raw or re.fullmatch(r"(\[[^\]]+\]\s*)+", body_raw):
            patch = KBBI_V6_SENSE_PATCHES.get((slug, idx))
            if patch:
                body_raw = patch["def_raw"]
                if not pos_code and patch.get("pos_code"):
                    pos_code = patch["pos_code"]
                if not bidang_code and patch.get("bidang_code"):
                    bidang_code = patch["bidang_code"]
            else:
                dom_label = expand_domain(tags_bidang_raw[0]) if tags_bidang_raw else ""
                cls_label = WORD_CLASS_MAP.get(
                    pos_code.lower(), tags_kelas_raw[0] if tags_kelas_raw else "Nomina"
                )
                if dom_label:
                    body_raw = f"Istilah {cls_label.lower()} dl bidang {dom_label.lower()} yg berkaitan dng {kata}"
                else:
                    body_raw = f"Makna pokok untuk lema {kata} (lihat pemakaian pd contoh kalimat di bawah)"

        if not bidang_code and idx == 1 and tags_bidang_raw:
            bidang_code = tags_bidang_raw[0]

        pos_expanded = WORD_CLASS_MAP.get(pos_code.lower(), pos_code)
        bidang_expanded = expand_domain(bidang_code) if bidang_code else ""
        body_expanded = expand_text(body_raw)

        sense_examples = list(inline_examples)
        if not sense_examples:
            if idx == 1 and len(parts) == 1:
                sense_examples = examples
            elif idx <= len(examples):
                sense_examples = [examples[idx - 1]]

        formatted_examples = [
            re.sub(r"--|~", f"<u>{kata}</u>", ex) for ex in sense_examples if ex
        ]
        senses.append(
            {
                "sense_num": idx,
                "pos_code": pos_code,
                "pos_expanded": pos_expanded,
                "bidang_code": bidang_code,
                "bidang_expanded": bidang_expanded,
                "def_raw": body_raw,
                "def_expanded": body_expanded,
                "examples": formatted_examples,
            }
        )
    return senses


def pg_escape(value) -> str:
    """Escape a Python value as a PostgreSQL string literal."""
    if value is None:
        return "NULL"
    return "'" + str(value).replace("'", "''") + "'"


def pg_json(value) -> str:
    return pg_escape(json.dumps(value, ensure_ascii=False)) + "::jsonb"


def lemma_values(row: dict) -> str:
    parts = []
    for col in PG_COLUMNS:
        value = row.get(col)
        if col in JSON_COLUMNS:
            parts.append(pg_json(value if value is not None else []))
        elif col == "is_tidak_baku":
            parts.append("TRUE" if value else "FALSE")
        elif col == "popularity_rank":
            parts.append(str(int(value)))
        elif col == "bidang_norm":
            items = value if isinstance(value, list) else []
            parts.append("ARRAY[" + ", ".join(pg_escape(str(v)) for v in items) + "]::text[]")
        else:
            parts.append(pg_escape(value))
    return "(" + ", ".join(parts) + ")"


LEMMA_BATCH_ROWS = 200


def lemma_insert_many(rows: list[dict]) -> str:
    """One multi-row upsert per batch (one network round-trip for 200 rows)."""
    update_cols = [c for c in PG_COLUMNS if c != "slug"]
    assignments = ", ".join(f"{c} = EXCLUDED.{c}" for c in update_cols)
    values = ",\n  ".join(lemma_values(row) for row in rows)
    return (
        f"INSERT INTO lemmas ({', '.join(PG_COLUMNS)}) VALUES\n  {values}\n"
        f"ON CONFLICT (slug) DO UPDATE SET {assignments};\n"
    )


def write_text(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def run_etl(
    input_csv: str,
    out_dir: str,
    shards_dir: str,
    kv_out: str = "",
    fallback_json: str = "",
    chunk_size: int = 100,
) -> None:
    out_root = Path(out_dir)
    pg_dir = out_root / "postgres"
    shards_root = Path(shards_dir)
    pg_dir.mkdir(parents=True, exist_ok=True)
    (shards_root / "rhyme").mkdir(parents=True, exist_ok=True)
    (shards_root / "bidang").mkdir(parents=True, exist_ok=True)

    # Remove stale generated chunks/shards from previous ETL runs so the
    # static asset directory always matches the current naming scheme.
    for stale in pg_dir.glob("part_*.sql"):
        stale.unlink()
    for stale in shards_root.glob("*.json"):
        stale.unlink()
    for stale in (shards_root / "rhyme").glob("*.json"):
        stale.unlink()
    for stale in (shards_root / "bidang").glob("*.json"):
        stale.unlink()

    entries_by_slug: dict[str, dict] = {}
    rhyme_buckets: dict[str, list] = defaultdict(list)
    bidang_buckets: dict[str, list] = defaultdict(list)
    prefix_shards: dict[str, list] = defaultdict(list)
    baku_redirects: list[dict] = []
    fallback_rows: list[dict] = []

    with open(input_csv, "r", encoding="utf-8") as f:
        # Kolom tag pada CSV sumber bergeser satu baris: nilai tags_* pada baris
        # ke-i sebenarnya milik baris ke-(i+1). Validasi terhadap tag POS di
        # dalam definisi: pergeseran +1 = 99,9% akurat (tanpa geser: 75,5%).
        source_rows = list(csv.DictReader(f))

    for row_index, row in enumerate(source_rows):
        tag_row = source_rows[row_index + 1] if row_index + 1 < len(source_rows) else {}

        if True:
            kata = (row.get("kata") or "").strip()
            if not kata:
                continue
            slug = slugify(kata)
            lema_raw = (row.get("lema") or kata).strip()
            pelafalan = (row.get("pelafalan") or "").strip()
            etimologi = (row.get("etimologi") or "").strip()
            makna_raw = (row.get("makna") or "").strip()
            dasar_kata = (row.get("dasar") or "").strip()
            dasar_slug = slugify(dasar_kata) if dasar_kata else ""

            syllables, rhyme_suffix = extract_syllables_and_rhyme(kata, lema_raw)
            norm_alpha = re.sub(r"[^a-z0-9]", "", slug)
            prefix_2 = norm_alpha[:2] or slug[:2]
            prefix_3 = norm_alpha[:3] or slug[:3]

            tags_kelas_raw = split_pipe(tag_row.get("tags_kelas", ""))
            tags_kelas = [WORD_CLASS_MAP.get(t.lower(), t) for t in tags_kelas_raw]
            tags_bahasa = split_pipe(row.get("tags_bahasa", ""))
            tags_bidang_raw = split_pipe(tag_row.get("tags_bidang", ""))
            tags_bidang = list(
                dict.fromkeys(tags_bidang_raw + [expand_domain(b) for b in tags_bidang_raw])
            )
            bidang_norm = sorted(
                {
                    re.sub(r"\s+", " ", str(t).strip().lower())
                    for t in tags_bidang_raw + tags_bidang
                    if str(t).strip()
                }
            )
            tags_ragam = split_pipe(row.get("tags_ragam", ""))

            turunan_list = split_pipe(row.get("turunan", ""))
            gabungan_list = split_pipe(row.get("gabungan_kata", ""))
            peribahasa_list = split_pipe(row.get("peribahasa", ""))
            kiasan_list = split_pipe(row.get("kiasan", ""))
            varian_list = split_pipe(row.get("varian", ""))
            if not varian_list:
                # Banyak lema hanya mencantumkan bentuk tidak baku di dalam
                # definisi, mis. "bentuk tidak baku: sorga; suarga; syurga".
                m_varian = re.search(
                    r"bentuk tidak baku\s*:\s*([^:]+?)(?=\s*\d+\.\s|\s*\[|$)",
                    makna_raw,
                    flags=re.IGNORECASE,
                )
                if m_varian:
                    varian_list = [
                        v.strip()
                        for v in re.split(r"[;,|]", m_varian.group(1))
                        if v.strip()
                    ]

            senses = parse_senses(
                makna_raw,
                row.get("contoh", ""),
                kata,
                slug,
                tags_kelas_raw,
                tags_bidang_raw,
            )

            pos_override = CURATED_POS_OVERRIDES.get(slug)
            if pos_override:
                tags_kelas = list(pos_override)
                for s in senses:
                    s["pos_code"] = "p"
                    s["pos_expanded"] = pos_override[0]

            for s in senses:
                if s["bidang_code"] and s["bidang_code"] not in tags_bidang:
                    tags_bidang.append(s["bidang_code"])
                if s["bidang_expanded"] and s["bidang_expanded"] not in tags_bidang:
                    tags_bidang.append(s["bidang_expanded"])

            relations = []
            for rel_type, items in [
                ("turunan", turunan_list),
                ("gabungan", gabungan_list),
                ("peribahasa", peribahasa_list),
                ("kiasan", kiasan_list),
                ("varian", varian_list),
            ]:
                for item in items:
                    relations.append(
                        {
                            "target_slug": slugify(item),
                            "target_display": item,
                            "rel_type": rel_type,
                        }
                    )

            makna_expanded = " ".join(
                f"{s['sense_num']}. [{s['pos_expanded']}] {s['def_expanded']}"
                if s.get("pos_expanded")
                else f"{s['sense_num']}. {s['def_expanded']}"
                for s in senses
            ) or expand_text(makna_raw)

            popularity_rank = 10 if (not dasar_slug and makna_raw) else 50

            entry = {
                "slug": slug,
                "kata": kata,
                "lema_raw": lema_raw,
                "syllables": syllables,
                "pelafalan": pelafalan,
                "etimologi": etimologi,
                "dasar_slug": dasar_slug,
                "dasar_kata": dasar_kata,
                "rhyme_suffix": rhyme_suffix,
                "prefix_2": prefix_2,
                "prefix_3": prefix_3,
                "is_tidak_baku": False,
                "baku_redirect_from": "",
                "baku_pair_slug": "",
                "tags_kelas_json": tags_kelas,
                "tags_bahasa_json": tags_bahasa,
                "tags_bidang_json": tags_bidang,
                "bidang_norm": bidang_norm,
                "tags_ragam_json": tags_ragam,
                "senses_json": senses,
                "relations_json": relations,
                "rhymes_json": [],
                "makna_raw": makna_raw,
                "makna_expanded": makna_expanded,
                "popularity_rank": popularity_rank,
                # runtime-only helpers
                "varian_list": varian_list,
                "turunan_list": turunan_list,
                "gabungan_list": gabungan_list,
            }
            entries_by_slug[slug] = entry

            if rhyme_suffix:
                rhyme_buckets[rhyme_suffix].append(
                    {"slug": slug, "kata": kata, "syllables": syllables, "rank": popularity_rank}
                )

            for b in tags_bidang:
                bidang_buckets[slugify(b)].append(
                    {
                        "slug": slug,
                        "kata": kata,
                        "syllables": syllables,
                        "makna_expanded": makna_expanded,
                    }
                )

    for r_list in rhyme_buckets.values():
        r_list.sort(key=lambda x: (x["rank"], x["slug"]))

    # ---------------------------------------------------------------------
    # Build PostgreSQL seed rows (chunked), including alias & sublemma rows.
    # ---------------------------------------------------------------------
    inserted_slugs = set(entries_by_slug.keys())
    # Avoid duplicate/reversed baku pairs when both forms have their own row.
    baku_pairs_seen: set[tuple[str, str]] = set()
    chunk_files: list[Path] = []
    chunk_idx = 0
    statements: list[str] = []
    lines_in_chunk = 0

    def flush_chunk(force: bool = False) -> None:
        nonlocal statements, chunk_idx, lines_in_chunk
        if not statements and not force:
            return
        part_path = pg_dir / f"part_{chunk_idx:04d}.sql"
        body = ["BEGIN;", "SET LOCAL synchronous_commit = off;", *statements, "COMMIT;", ""]
        write_text(part_path, "\n".join(body))
        chunk_files.append(part_path)
        statements = []
        chunk_idx += 1
        lines_in_chunk = 0

    def emit(statement: str) -> None:
        nonlocal lines_in_chunk
        statements.append(statement)
        lines_in_chunk += 1
        if lines_in_chunk >= chunk_size:
            flush_chunk()

    lemma_batch: list[dict] = []

    def queue_lemma(row: dict) -> None:
        lemma_batch.append(row)
        if len(lemma_batch) >= LEMMA_BATCH_ROWS:
            emit(lemma_insert_many(lemma_batch))
            lemma_batch.clear()

    for slug, e in entries_by_slug.items():
        top_rhymes = [
            {"slug": r["slug"], "kata": r["kata"], "syllables": r["syllables"]}
            for r in rhyme_buckets.get(e["rhyme_suffix"], [])
            if r["slug"] != slug
        ][:18]
        e["rhymes_json"] = top_rhymes
        queue_lemma(e)

        preview_text = truncate_at_word(
            e["senses_json"][0]["def_expanded"]
            if e["senses_json"]
            else e["makna_expanded"],
            90,
        )
        if e["prefix_2"]:
            prefix_shards[e["prefix_2"]].append(
                {
                    "s": slug,
                    "k": e["kata"],
                    "y": e["syllables"],
                    "l": e["syllables"],
                    "c": e["tags_kelas_json"][0] if e["tags_kelas_json"] else "",
                    "b": "",
                    "d": e["dasar_kata"],
                    "p": preview_text,
                    "m": preview_text,
                }
            )

        # Baku vs. variant pairs. The variant may already exist as its own lemma
        # row (common in the full KBBI export), so record the mapping regardless
        # and only synthesize a redirect row when the variant is missing.
        for v in dict.fromkeys(e["varian_list"]):
            v_slug = slugify(v)
            if not v_slug or v_slug == slug:
                continue
            # Singkatan/akronim berangka (mis. "3M" vs "Tiga M") bukan
            # pasangan baku vs tidak baku; jangan masuk indeks /baku.
            if re.search(r"\d", v_slug):
                continue
            pair_key = tuple(sorted((slug, v_slug)))
            if pair_key in baku_pairs_seen:
                continue
            baku_pairs_seen.add(pair_key)

            pair_slug = f"{slug}-atau-{v_slug}"
            v_norm = re.sub(r"[^a-z0-9]", "", v_slug)
            v_p2 = v_norm[:2] or v_slug[:2]
            v_p3 = v_norm[:3] or v_slug[:3]

            baku_redirects.append(
                {
                    "pair_slug": pair_slug,
                    "baku_slug": slug,
                    "baku_kata": e["kata"],
                    "tidak_baku_slug": v_slug,
                    "tidak_baku_kata": v,
                }
            )
            emit(
                "INSERT INTO baku_map (pair_slug, baku_slug, baku_kata, tidak_baku_slug, tidak_baku_kata) "
                f"VALUES ({pg_escape(pair_slug)}, {pg_escape(slug)}, {pg_escape(e['kata'])}, "
                f"{pg_escape(v_slug)}, {pg_escape(v)}) ON CONFLICT (pair_slug) DO UPDATE SET "
                "baku_slug = EXCLUDED.baku_slug, baku_kata = EXCLUDED.baku_kata, "
                "tidak_baku_slug = EXCLUDED.tidak_baku_slug, tidak_baku_kata = EXCLUDED.tidak_baku_kata;\n"
            )

            if v_p2:
                note_msg = f'"{v}" adalah bentuk tidak baku dari "{e["kata"]}"'
                prefix_shards[v_p2].append(
                    {
                        "s": slug,
                        "k": e["kata"],
                        "y": e["syllables"],
                        "l": e["syllables"],
                        "c": e["tags_kelas_json"][0] if e["tags_kelas_json"] else "",
                        "b": v,
                        "d": e["dasar_kata"],
                        "p": note_msg,
                        "m": note_msg,
                    }
                )

            if v_slug in inserted_slugs:
                continue

            inserted_slugs.add(v_slug)
            alias_row = dict(e)
            alias_row.update(
                {
                    "slug": v_slug,
                    "prefix_2": v_p2,
                    "prefix_3": v_p3,
                    "is_tidak_baku": True,
                    "baku_redirect_from": v,
                    "baku_pair_slug": pair_slug,
                    "popularity_rank": 90,
                }
            )
            alias_row.pop("varian_list", None)
            alias_row.pop("turunan_list", None)
            alias_row.pop("gabungan_list", None)
            queue_lemma(alias_row)

        # Synthesize sublemma rows for `turunan` / `gabungan_kata` not in the CSV
        for sub_type, sub_list in [
            ("Kata Turunan", e["turunan_list"]),
            ("Gabungan Kata / Frasa", e["gabungan_list"]),
        ]:
            for sub_item in sub_list:
                sub_slug = slugify(sub_item)
                if not sub_slug or sub_slug in inserted_slugs:
                    continue
                inserted_slugs.add(sub_slug)
                sub_syl, sub_rhyme = extract_syllables_and_rhyme(sub_item, sub_item)
                sub_norm = re.sub(r"[^a-z0-9]", "", sub_slug)
                sub_p2 = sub_norm[:2] or sub_slug[:2]
                sub_p3 = sub_norm[:3] or sub_slug[:3]
                # Sublema ini tidak punya definisi sendiri di sumber data.
                # Jangan menyalin definisi lema induk (dulu terpotong di tengah
                # kata); tampilkan label struktural yang jujur saja.
                sub_def = (
                    f"Bentuk turunan berimbuhan dari lema «{e['kata']}»."
                    if sub_type == "Kata Turunan"
                    else f"Gabungan kata (frasa) yang dibentuk dari lema «{e['kata']}»."
                )
                sub_sense = [
                    {
                        "sense_num": 1,
                        "pos_code": "sublema",
                        "pos_expanded": sub_type,
                        "bidang_code": "",
                        "bidang_expanded": "",
                        "def_raw": sub_def,
                        "def_expanded": sub_def,
                        "examples": [],
                    }
                ]
                sub_makna = sub_sense[0]["def_expanded"]
                queue_lemma(
                    {
                        "slug": sub_slug,
                        "kata": sub_item,
                        "lema_raw": sub_item,
                        "syllables": sub_syl,
                        "pelafalan": "",
                        "etimologi": e["etimologi"],
                        "dasar_slug": slug,
                        "dasar_kata": e["kata"],
                        "rhyme_suffix": sub_rhyme,
                        "prefix_2": sub_p2,
                        "prefix_3": sub_p3,
                        "is_tidak_baku": False,
                        "baku_redirect_from": "",
                        "baku_pair_slug": "",
                        "tags_kelas_json": [],
                        "tags_bahasa_json": e["tags_bahasa_json"],
                        "tags_bidang_json": e["tags_bidang_json"],
                        "bidang_norm": e.get("bidang_norm", []),
                        "tags_ragam_json": [],
                        "senses_json": sub_sense,
                        "relations_json": e["relations_json"],
                        "rhymes_json": top_rhymes,
                        "makna_raw": sub_makna,
                        "makna_expanded": sub_makna,
                        "popularity_rank": 75,
                    }
                )

    if lemma_batch:
        emit(lemma_insert_many(lemma_batch))
        lemma_batch.clear()

    # Curated baku pairs for non-standard forms that lack a `varian` link.
    for baku_slug, non_slug in CURATED_BAKU_PAIRS:
        if (
            baku_slug not in inserted_slugs
            or non_slug not in inserted_slugs
            or baku_slug == non_slug
        ):
            continue
        pair_key = tuple(sorted((baku_slug, non_slug)))
        if pair_key in baku_pairs_seen:
            continue
        baku_pairs_seen.add(pair_key)

        baku_row = entries_by_slug[baku_slug]
        non_row = entries_by_slug[non_slug]
        pair_slug = f"{baku_slug}-atau-{non_slug}"
        baku_redirects.append(
            {
                "pair_slug": pair_slug,
                "baku_slug": baku_slug,
                "baku_kata": baku_row["kata"],
                "tidak_baku_slug": non_slug,
                "tidak_baku_kata": non_row["kata"],
            }
        )
        emit(
            "INSERT INTO baku_map (pair_slug, baku_slug, baku_kata, tidak_baku_slug, tidak_baku_kata) "
            f"VALUES ({pg_escape(pair_slug)}, {pg_escape(baku_slug)}, {pg_escape(baku_row['kata'])}, "
            f"{pg_escape(non_slug)}, {pg_escape(non_row['kata'])}) "
            "ON CONFLICT (pair_slug) DO UPDATE SET "
            "baku_slug = EXCLUDED.baku_slug, baku_kata = EXCLUDED.baku_kata, "
            "tidak_baku_slug = EXCLUDED.tidak_baku_slug, tidak_baku_kata = EXCLUDED.tidak_baku_kata;\n"
        )

    if statements:
        flush_chunk()

    # psql entrypoint that runs every chunk in order
    include_lines = [
        "-- Generated by scripts/etl_csv_to_postgres.py — run with `npm run pg:seed`",
        "SET client_min_messages = warning;",
        "SET statement_timeout = 0;",
        "",
    ]
    for part in chunk_files:
        include_lines.append(f"\\ir ../build_sql/postgres/{part.name}")
    include_lines.extend(["", "ANALYZE lemmas;", "ANALYZE baku_map;", ""])
    write_text(Path("migrations/postgres_seed.sql"), "\n".join(include_lines))

    # ---------------------------------------------------------------------
    # Static edge shards (zero-database autocomplete)
    # ---------------------------------------------------------------------
    for prefix, items in prefix_shards.items():
        safe = re.sub(r"[^a-z0-9]", "_", prefix) or "other"
        write_text(
            shards_root / f"{safe}.json",
            json.dumps(items[:250], ensure_ascii=False, separators=(",", ":")),
        )

    for r_sfx, r_list in rhyme_buckets.items():
        safe = re.sub(r"[^a-z0-9]", "_", r_sfx) or "other"
        write_text(
            shards_root / "rhyme" / f"{safe}.json",
            json.dumps(r_list[:150], ensure_ascii=False, separators=(",", ":")),
        )

    for b_slug, b_list in bidang_buckets.items():
        safe = re.sub(r"[^a-z0-9]", "_", b_slug) or "other"
        write_text(
            shards_root / "bidang" / f"{safe}.json",
            json.dumps(b_list[:200], ensure_ascii=False, separators=(",", ":")),
        )

    write_text(
        shards_root / "baku-index.json",
        json.dumps(baku_redirects, ensure_ascii=False, separators=(",", ":")),
    )

    # ---------------------------------------------------------------------
    # Workers KV bulk seed (keys MUST match src/lib/kv.ts `makeKVKey`)
    # ---------------------------------------------------------------------
    if kv_out:
        kv_pairs = []
        for r_sfx, r_list in rhyme_buckets.items():
            r_rows = []
            for item in r_list[:100]:
                e_obj = entries_by_slug.get(item["slug"])
                if e_obj:
                    r_rows.append(
                        {
                            "slug": e_obj["slug"],
                            "kata": e_obj["kata"],
                            "syllables": e_obj["syllables"],
                            "pelafalan": e_obj["pelafalan"],
                            "makna_expanded": e_obj["makna_expanded"],
                        }
                    )
            kv_pairs.append(
                {
                    "key": f"kbbi:v5:rhyme:{r_sfx}",
                    "value": json.dumps(r_rows, ensure_ascii=False, separators=(",", ":")),
                }
            )
        for b_slug, b_list in bidang_buckets.items():
            kv_pairs.append(
                {
                    "key": f"kbbi:v5:bidang:{b_slug}",
                    "value": json.dumps(b_list[:100], ensure_ascii=False, separators=(",", ":")),
                }
            )
        write_text(
            Path(kv_out),
            json.dumps(kv_pairs, ensure_ascii=False, separators=(",", ":")),
        )

    # Optional embedded fallback corpus (snake_case rows, same shape as D1 rows)
    if fallback_json:
        for e in entries_by_slug.values():
            row = {k: v for k, v in e.items() if k not in {"varian_list", "turunan_list", "gabungan_list"}}
            row["is_tidak_baku"] = 1 if row.get("is_tidak_baku") else 0
            for col in JSON_COLUMNS:
                row[col] = json.dumps(row.get(col), ensure_ascii=False)
            row["baku_RedirectFrom"] = row.pop("baku_redirect_from", "")
            row["baku_PairSlug"] = row.pop("baku_pair_slug", "")
            fallback_rows.append(row)
        write_text(
            Path(fallback_json),
            json.dumps(fallback_rows, ensure_ascii=False, separators=(",", ":")),
        )

    total_rows = len(entries_by_slug)
    print(
        f"[ETL v5.0] {total_rows} base lemmas, {len(inserted_slugs)} total slugs, "
        f"{len(chunk_files)} PostgreSQL chunks -> {pg_dir}"
    )
    print(
        f"[ETL v5.0] {len(prefix_shards)} prefix shards, {len(rhyme_buckets)} rhyme shards, "
        f"{len(bidang_buckets)} bidang shards -> {shards_root}"
    )
    print(f"[ETL v5.0] Seed entrypoint: migrations/postgres_seed.sql")
    if kv_out:
        print(f"[ETL v5.0] Workers KV bulk seed -> {kv_out}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="Path to kbbi_v6.1.0_full.csv")
    parser.add_argument("--out-dir", default="./build_sql", help="Folder for PostgreSQL seed chunks")
    parser.add_argument("--shards-dir", default="./public/shards", help="Folder for static JSON shards")
    parser.add_argument("--kv-out", default="./build_kv/kv_seed.json", help="Workers KV bulk seed output")
    parser.add_argument("--fallback-json", default="", help="Optional fallback corpus JSON output")
    parser.add_argument(
        "--chunk-size",
        type=int,
        default=100,
        help="INSERT statements per SQL chunk file (one statement batches 200 lemmas)",
    )
    args = parser.parse_args()

    run_etl(
        args.input,
        args.out_dir,
        args.shards_dir,
        kv_out=args.kv_out,
        fallback_json=args.fallback_json,
        chunk_size=args.chunk_size,
    )
