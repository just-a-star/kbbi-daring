#!/usr/bin/env python3
"""
KBBI v6.1.0 CSV-to-D1 & Static Edge Shards ETL Pipeline (v3.1 — 1-Row-Read + Sublemma Resolution)
=================================================================================================
1. Pre-computes `senses_json`, `relations_json`, and `rhymes_json` (top 18 rhyming words)
   at build time and embeds them directly into each `lemmas` row -> 1 row read per page!
2. Pre-resolves non-standard (`varian` / `tidak baku`) entries AND `turunan`/`gabungan_kata`
   sublemmas that don't have standalone CSV rows so clicking any morphological pill NEVER 404s.
3. Emits unified Static Edge JSON Shards (`public/shards/<prefix2>.json`) containing both
   `l`/`y` (syllables) and `m`/`p` (preview) fields so client components never fail.
"""

import argparse
import csv
import json
import os
import re
import unicodedata
from collections import defaultdict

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


def slugify(text: str) -> str:
    raw = text.strip().lower()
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
    # Strip trailing tag-only homograph chains like "| [n] [v] [v]"
    norm_makna = re.sub(r"(?:\s*\|\s*(?:\[[^\]]+\]\s*)+)+$", "", norm_makna).strip()
    # Replace pipe separators between homographs with numbered or clean splits
    norm_makna = re.sub(r"\s*\|\s*(?=\[|[0-9]+\.)", " ; ", norm_makna)
    parts = [p.strip() for p in re.split(r"(?:^|;\s*|\s+)(?=\d+\.\s)|\s*;\s*(?=\[[a-zA-Z])", norm_makna) if p.strip()]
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
                cls_label = WORD_CLASS_MAP.get(pos_code.lower(), tags_kelas_raw[0] if tags_kelas_raw else "Nomina")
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


def sql_escape(val: str) -> str:
    return "'" + str(val).replace("'", "''") + "'"


def run_etl(input_csv: str, out_dir: str, shards_dir: str, fallback_json: str = '', kv_out: str = ''):
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(shards_dir, exist_ok=True)
    os.makedirs(os.path.join(shards_dir, "rhyme"), exist_ok=True)
    os.makedirs(os.path.join(shards_dir, "bidang"), exist_ok=True)

    entries_by_slug = {}
    rhyme_buckets = defaultdict(list)
    bidang_buckets = defaultdict(list)
    prefix_shards = defaultdict(list)
    baku_redirects = []
    fallback_rows = []

    with open(input_csv, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for lemma_id, row in enumerate(reader, start=1):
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

            tags_kelas_raw = split_pipe(row.get("tags_kelas", ""))
            tags_kelas = [WORD_CLASS_MAP.get(t.lower(), t) for t in tags_kelas_raw]
            tags_bahasa = split_pipe(row.get("tags_bahasa", ""))
            tags_bidang_raw = split_pipe(row.get("tags_bidang", ""))
            # Store both raw codes and expanded labels so any domain filter matches
            tags_bidang = list(dict.fromkeys(tags_bidang_raw + [expand_domain(b) for b in tags_bidang_raw]))
            tags_ragam = split_pipe(row.get("tags_ragam", ""))

            turunan_list = split_pipe(row.get("turunan", ""))
            gabungan_list = split_pipe(row.get("gabungan_kata", ""))
            peribahasa_list = split_pipe(row.get("peribahasa", ""))
            kiasan_list = split_pipe(row.get("kiasan", ""))
            varian_list = split_pipe(row.get("varian", ""))

            senses = parse_senses(
                makna_raw,
                row.get("contoh", ""),
                kata,
                slug,
                tags_kelas_raw,
                tags_bidang_raw,
            )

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

            entry_obj = {
                "id": lemma_id,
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
                "is_tidak_baku": 0,
                "baku_RedirectFrom": "",
                "baku_PairSlug": "",
                "tags_kelas": tags_kelas,
                "tags_bahasa": tags_bahasa,
                "tags_bidang": tags_bidang,
                "tags_ragam": tags_ragam,
                "senses": senses,
                "relations": relations,
                "varian_list": varian_list,
                "turunan_list": turunan_list,
                "gabungan_list": gabungan_list,
                "makna_expanded": makna_expanded,
                "popularity_rank": popularity_rank,
            }
            entries_by_slug[slug] = entry_obj

            if rhyme_suffix:
                rhyme_buckets[rhyme_suffix].append(
                    {"slug": slug, "kata": kata, "syllables": syllables, "rank": popularity_rank}
                )

            for b in tags_bidang:
                b_slug = slugify(b)
                bidang_buckets[b_slug].append(
                    {
                        "slug": slug,
                        "kata": kata,
                        "syllables": syllables,
                        "makna_expanded": makna_expanded[:120],
                    }
                )

    for r_sfx, r_list in rhyme_buckets.items():
        r_list.sort(key=lambda x: (x["rank"], x["slug"]))

    sql_statements = []
    next_id = len(entries_by_slug) + 1
    inserted_slugs = set(entries_by_slug.keys())

    for slug, e in entries_by_slug.items():
        r_sfx = e["rhyme_suffix"]
        top_rhymes = [
            {"slug": r["slug"], "kata": r["kata"], "syllables": r["syllables"]}
            for r in rhyme_buckets.get(r_sfx, [])
            if r["slug"] != slug
        ][:18]

        sql_statements.append(
            f"INSERT OR IGNORE INTO lemmas (id, slug, kata, lema_raw, syllables, pelafalan, etimologi, "
            f"dasar_slug, dasar_kata, rhyme_suffix, prefix_2, prefix_3, is_tidak_baku, baku_RedirectFrom, "
            f"baku_PairSlug, tags_kelas_json, tags_bahasa_json, tags_bidang_json, tags_ragam_json, "
            f"senses_json, relations_json, rhymes_json, makna_expanded, popularity_rank) VALUES ("
            f"{e['id']}, {sql_escape(slug)}, {sql_escape(e['kata'])}, {sql_escape(e['lema_raw'])}, "
            f"{sql_escape(e['syllables'])}, {sql_escape(e['pelafalan'])}, {sql_escape(e['etimologi'])}, "
            f"{sql_escape(e['dasar_slug'])}, {sql_escape(e['dasar_kata'])}, {sql_escape(r_sfx)}, "
            f"{sql_escape(e['prefix_2'])}, {sql_escape(e['prefix_3'])}, 0, '', '', "
            f"{sql_escape(json.dumps(e['tags_kelas'], ensure_ascii=False))}, "
            f"{sql_escape(json.dumps(e['tags_bahasa'], ensure_ascii=False))}, "
            f"{sql_escape(json.dumps(e['tags_bidang'], ensure_ascii=False))}, "
            f"{sql_escape(json.dumps(e['tags_ragam'], ensure_ascii=False))}, "
            f"{sql_escape(json.dumps(e['senses'], ensure_ascii=False))}, "
            f"{sql_escape(json.dumps(e['relations'], ensure_ascii=False))}, "
            f"{sql_escape(json.dumps(top_rhymes, ensure_ascii=False))}, "
            f"{sql_escape(e['makna_expanded'])}, {e['popularity_rank']});"
        )

        sql_statements.append(
            f"INSERT INTO lemmas_fts (slug, kata, makna_expanded) VALUES ("
            f"{sql_escape(slug)}, {sql_escape(e['kata'])}, {sql_escape(e['makna_expanded'])});"
        )

        preview_text = e["senses"][0]["def_expanded"][:90] if e["senses"] else e["makna_expanded"][:90]
        if e["prefix_2"]:
            prefix_shards[e["prefix_2"]].append(
                {
                    "s": slug,
                    "k": e["kata"],
                    "y": e["syllables"],
                    "l": e["syllables"],
                    "c": e["tags_kelas"][0] if e["tags_kelas"] else "",
                    "b": "",
                    "d": e["dasar_kata"],
                    "p": preview_text,
                    "m": preview_text,
                }
            )

        # Insert direct alias rows for `varian` (tidak baku)
        for v in e["varian_list"]:
            v_slug = slugify(v)
            if not v_slug or v_slug in inserted_slugs:
                continue
            inserted_slugs.add(v_slug)
            pair_slug = f"{slug}-atau-{v_slug}"
            v_norm = re.sub(r"[^a-z0-9]", "", v_slug)
            v_p2 = v_norm[:2] or v_slug[:2]
            v_p3 = v_norm[:3] or v_slug[:3]
            sql_statements.append(
                f"INSERT OR IGNORE INTO lemmas (id, slug, kata, lema_raw, syllables, pelafalan, etimologi, "
                f"dasar_slug, dasar_kata, rhyme_suffix, prefix_2, prefix_3, is_tidak_baku, baku_RedirectFrom, "
                f"baku_PairSlug, tags_kelas_json, tags_bahasa_json, tags_bidang_json, tags_ragam_json, "
                f"senses_json, relations_json, rhymes_json, makna_expanded, popularity_rank) VALUES ("
                f"{next_id}, {sql_escape(v_slug)}, {sql_escape(e['kata'])}, {sql_escape(e['lema_raw'])}, "
                f"{sql_escape(e['syllables'])}, {sql_escape(e['pelafalan'])}, {sql_escape(e['etimologi'])}, "
                f"{sql_escape(e['dasar_slug'])}, {sql_escape(e['dasar_kata'])}, {sql_escape(r_sfx)}, "
                f"{sql_escape(v_p2)}, {sql_escape(v_p3)}, 1, {sql_escape(v)}, {sql_escape(pair_slug)}, "
                f"{sql_escape(json.dumps(e['tags_kelas'], ensure_ascii=False))}, "
                f"{sql_escape(json.dumps(e['tags_bahasa'], ensure_ascii=False))}, "
                f"{sql_escape(json.dumps(e['tags_bidang'], ensure_ascii=False))}, "
                f"{sql_escape(json.dumps(e['tags_ragam'], ensure_ascii=False))}, "
                f"{sql_escape(json.dumps(e['senses'], ensure_ascii=False))}, "
                f"{sql_escape(json.dumps(e['relations'], ensure_ascii=False))}, "
                f"{sql_escape(json.dumps(top_rhymes, ensure_ascii=False))}, "
                f"{sql_escape(e['makna_expanded'])}, 90);"
            )
            next_id += 1
            baku_redirects.append(
                {
                    "pair_slug": pair_slug,
                    "baku_slug": slug,
                    "baku_kata": e["kata"],
                    "tidak_baku_slug": v_slug,
                    "tidak_baku_kata": v,
                }
            )
            if v_p2:
                note_msg = f'"{v}" adalah bentuk tidak baku dari "{e["kata"]}"'
                prefix_shards[v_p2].append(
                    {
                        "s": slug,
                        "k": e["kata"],
                        "y": e["syllables"],
                        "l": e["syllables"],
                        "c": e["tags_kelas"][0] if e["tags_kelas"] else "",
                        "b": v,
                        "d": e["dasar_kata"],
                        "p": note_msg,
                        "m": note_msg,
                    }
                )

        # Also synthesize sublemma rows for `turunan` and `gabungan_kata` not yet in `entries_by_slug`
        # so clicking any morphological pill NEVER causes a 404!
        for sub_type, sub_list in [("Kata Turunan", e["turunan_list"]), ("Gabungan Kata / Frasa", e["gabungan_list"])]:
            for sub_item in sub_list:
                sub_slug = slugify(sub_item)
                if not sub_slug or sub_slug in inserted_slugs:
                    continue
                inserted_slugs.add(sub_slug)
                sub_syl, sub_rhyme = extract_syllables_and_rhyme(sub_item, sub_item)
                sub_norm = re.sub(r"[^a-z0-9]", "", sub_slug)
                sub_p2 = sub_norm[:2] or sub_slug[:2]
                sub_p3 = sub_norm[:3] or sub_slug[:3]
                # Tidak ada definisi sublema di sumber data: jangan salin
                # definisi lema induk (dulu terpotong di tengah kata).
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
                sql_statements.append(
                    f"INSERT OR IGNORE INTO lemmas (id, slug, kata, lema_raw, syllables, pelafalan, etimologi, "
                    f"dasar_slug, dasar_kata, rhyme_suffix, prefix_2, prefix_3, is_tidak_baku, baku_RedirectFrom, "
                    f"baku_PairSlug, tags_kelas_json, tags_bahasa_json, tags_bidang_json, tags_ragam_json, "
                    f"senses_json, relations_json, rhymes_json, makna_expanded, popularity_rank) VALUES ("
                    f"{next_id}, {sql_escape(sub_slug)}, {sql_escape(sub_item)}, {sql_escape(sub_item)}, "
                    f"{sql_escape(sub_syl)}, '', {sql_escape(e['etimologi'])}, "
                    f"{sql_escape(slug)}, {sql_escape(e['kata'])}, {sql_escape(sub_rhyme)}, "
                    f"{sql_escape(sub_p2)}, {sql_escape(sub_p3)}, 0, '', '', "
                    f"{sql_escape(json.dumps([], ensure_ascii=False))}, "
                    f"{sql_escape(json.dumps(e['tags_bahasa'], ensure_ascii=False))}, "
                    f"{sql_escape(json.dumps(e['tags_bidang'], ensure_ascii=False))}, "
                    f"'[]', "
                    f"{sql_escape(json.dumps(sub_sense, ensure_ascii=False))}, "
                    f"{sql_escape(json.dumps(e['relations'], ensure_ascii=False))}, "
                    f"{sql_escape(json.dumps(top_rhymes, ensure_ascii=False))}, "
                    f"{sql_escape(sub_makna)}, 75);"
                )
                next_id += 1


    chunk_path = os.path.join(out_dir, "seed_0001.sql")
    with open(chunk_path, "w", encoding="utf-8") as out_f:
        out_f.write("\n".join(sql_statements) + "\n")

    if fallback_json:
        import sqlite3
        conn = sqlite3.connect(":memory:")
        conn.row_factory = sqlite3.Row
        schema_sql = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "schema/d1_schema.sql"), encoding="utf-8").read()
        conn.executescript(schema_sql)
        conn.executescript("\n".join(sql_statements))
        rows = [dict(r) for r in conn.execute("SELECT * FROM lemmas ORDER BY id ASC").fetchall()]
        os.makedirs(os.path.dirname(fallback_json), exist_ok=True)
        with open(fallback_json, "w", encoding="utf-8") as fj:
            json.dump(rows, fj, ensure_ascii=False, separators=(",", ":"))
        conn.close()


    for prefix, items in prefix_shards.items():
        shard_file = os.path.join(shards_dir, f"{prefix}.json")
        with open(shard_file, "w", encoding="utf-8") as sf:
            json.dump(items[:250], sf, ensure_ascii=False, separators=(",", ":"))

    for r_sfx, r_list in rhyme_buckets.items():
        r_file = os.path.join(shards_dir, "rhyme", f"{r_sfx}.json")
        with open(r_file, "w", encoding="utf-8") as rf:
            json.dump(r_list[:150], rf, ensure_ascii=False, separators=(",", ":"))

    for b_slug, b_list in bidang_buckets.items():
        b_file = os.path.join(shards_dir, "bidang", f"{b_slug}.json")
        with open(b_file, "w", encoding="utf-8") as bf:
            json.dump(b_list[:200], bf, ensure_ascii=False, separators=(",", ":"))

    with open(os.path.join(shards_dir, "baku-index.json"), "w", encoding="utf-8") as bkf:
        json.dump(baku_redirects, bkf, ensure_ascii=False, separators=(",", ":"))

    if kv_out:
        os.makedirs(os.path.dirname(kv_out), exist_ok=True)
        kv_pairs = []
        for r_sfx, r_list in rhyme_buckets.items():
            r_rows = []
            for item in r_list[:100]:
                e_obj = entries_by_slug.get(item["slug"])
                if e_obj:
                    r_rows.append({
                        "slug": e_obj["slug"],
                        "kata": e_obj["kata"],
                        "syllables": e_obj["syllables"],
                        "pelafalan": e_obj["pelafalan"],
                        "makna_expanded": e_obj["makna_expanded"],
                    })
            kv_pairs.append({
                "key": f"kbbi:v4:rhyme:{r_sfx}",
                "value": json.dumps(r_rows, ensure_ascii=False, separators=(",", ":")),
            })
        for b_slug, b_list in bidang_buckets.items():
            kv_pairs.append({
                "key": f"kbbi:v4:bidang:{b_slug}",
                "value": json.dumps(b_list[:100], ensure_ascii=False, separators=(",", ":")),
            })
        with open(kv_out, "w", encoding="utf-8") as kvf:
            json.dump(kv_pairs, kvf, ensure_ascii=False, separators=(",", ":"))

    print(
        f"ETL v3.1 (1-Row-Read + Zero-404 Sublemmas) selesai: {len(sql_statements)} SQL statements ditulis ke {chunk_path}, "
        f"{len(prefix_shards)} prefix shards, {len(rhyme_buckets)} rhyme shards, {len(bidang_buckets)} bidang shards."
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="Path ke kbbi_v6.1.0_full.csv")
    parser.add_argument("--out-dir", default="./build_sql", help="Folder output SQL D1")
    parser.add_argument("--shards-dir", default="./public/shards", help="Folder output static JSON shards")
    parser.add_argument("--fallback-json", default="./src/lib/fallback-corpus.json", help="Output fallback corpus JSON")
    parser.add_argument("--kv-out", default="./build_kv/kv_seed.json", help="Output Workers KV bulk JSON")
    args = parser.parse_args()
    run_etl(args.input, args.out_dir, args.shards_dir, args.fallback_json, args.kv_out)
