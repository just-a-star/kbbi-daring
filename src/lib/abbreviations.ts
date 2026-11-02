/**
 * Complete KBBI VI Lexicographical & Categorical Glossary
 */

export const WORD_CLASS_MAP: Record<string, string> = {
  "n": "Nomina / Kata Benda",
  "nomina": "Nomina / Kata Benda",
  "v": "Verba / Kata Kerja",
  "verba": "Verba / Kata Kerja",
  "a": "Adjektiva / Kata Sifat",
  "adj": "Adjektiva / Kata Sifat",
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
  "infiks pembentuk adjektiva": "Infiks Pembentuk Adjektiva",
  "infiks pembentuk nomina": "Infiks Pembentuk Nomina",
  "infiks pembentuk numeralia": "Infiks Pembentuk Numeralia",
  "infiks pembentuk verba": "Infiks Pembentuk Verba",
  "konfiks pembentuk adjektiva": "Konfiks Pembentuk Adjektiva",
  "konfiks pembentuk nomina": "Konfiks Pembentuk Nomina",
  "konfiks pembentuk verba": "Konfiks Pembentuk Verba",
  "konfiks verba": "Konfiks Verba",
  "prefiks pembentuk adverbia": "Prefiks Pembentuk Adverbia",
  "prefiks pembentuk nomina": "Prefiks Pembentuk Nomina",
  "prefiks pembentuk numeralia": "Prefiks Pembentuk Numeralia",
  "sufiks pembentuk verba": "Sufiks Pembentuk Verba",
};

export const DOMAIN_TAG_MAP: Record<string, string> = {
  "adm": "Administrasi & Kepegawaian",
  "administrasi": "Administrasi & Kepegawaian",
  "agama": "Agama",
  "agm": "Agama",
  "anat": "Anatomi",
  "anatomi": "Anatomi",
  "antr": "Antropologi",
  "antropologi": "Antropologi",
  "ark": "Arkeologi",
  "arkeologi": "Arkeologi",
  "ars": "Arsitektur",
  "arsitektur": "Arsitektur",
  "astrol": "Astrologi",
  "astrologi": "Astrologi",
  "astron": "Astronomi",
  "astro": "Astronomi",
  "astronomi": "Astronomi",
  "bio": "Biologi",
  "biologi": "Biologi",
  "bisnis": "Bisnis & Perniagaan",
  "bot": "Botani",
  "botani": "Botani",
  "bud": "Agama Buddha",
  "dem": "Demografi",
  "demografi": "Demografi",
  "dik": "Pendidikan",
  "pendidikan": "Pendidikan",
  "dirg": "Dirgantara",
  "dirgantara": "Dirgantara",
  "dok": "Kedokteran & Fisiologi",
  "kedokteran": "Kedokteran & Fisiologi",
  "ek": "Ekonomi & Keuangan",
  "ekonomi": "Ekonomi & Keuangan",
  "ekol": "Ekologi",
  "ekologi": "Ekologi",
  "el": "Elektronika & Kelistrikan",
  "elektronika": "Elektronika & Kelistrikan",
  "ent": "Entomologi",
  "entomologi": "Entomologi",
  "far": "Farmasi",
  "farmasi": "Farmasi",
  "film": "Perfilman",
  "perfilman": "Perfilman",
  "filol": "Filologi",
  "filologi": "Filologi",
  "fil": "Filsafat",
  "fils": "Filsafat",
  "filsafat": "Filsafat",
  "fis": "Fisika",
  "fisika": "Fisika",
  "ft": "Fotografi",
  "fot": "Fotografi",
  "fotografi": "Fotografi",
  "geo": "Geografi & Geologi",
  "geografi": "Geografi & Geologi",
  "geologi": "Geografi & Geologi",
  "geof": "Geofisika",
  "geofisika": "Geofisika",
  "graf": "Grafika",
  "grafika": "Grafika",
  "gz": "Ilmu Gizi",
  "gizi": "Ilmu Gizi",
  "han": "Pertahanan",
  "pertahanan": "Pertahanan",
  "hid": "Hidrologi",
  "hidrologi": "Hidrologi",
  "hidm": "Hidrometeorologi",
  "hidrometeorologi": "Hidrometeorologi",
  "hin": "Agama Hindu",
  "hot": "Perhotelan",
  "perhotelan": "Perhotelan",
  "hub": "Perhubungan",
  "perhubungan": "Perhubungan",
  "huk": "Hukum",
  "hukum": "Hukum",
  "hut": "Kehutanan",
  "kehutanan": "Kehutanan",
  "idt": "Perindustrian & Kerajinan",
  "industri": "Perindustrian & Kerajinan",
  "if": "Teknologi Informasi & Informatika",
  "ti": "Teknologi Informasi & Informatika",
  "ikn": "Perikanan",
  "perikanan": "Perikanan",
  "isl": "Agama Islam",
  "kap": "Perkapalan",
  "perkapalan": "Perkapalan",
  "kat": "Agama Katolik",
  "kes": "Kesehatan",
  "kesehatan": "Kesehatan",
  "keu": "Keuangan & Perbankan",
  "keuangan": "Keuangan & Perbankan",
  "kim": "Kimia",
  "kimia": "Kimia",
  "kom": "Ilmu Komunikasi",
  "komunikasi": "Ilmu Komunikasi",
  // Data KBBI memakai kode "Komp"/"Komputer" untuk istilah TI; satukan agar
  // /bidang/ti tidak kosong.
  "komp": "Teknologi Informasi & Informatika",
  "komputer": "Teknologi Informasi & Informatika",
  "kos": "Kosmologi / Tata Rias",
  "kris": "Agama Kristen",
  "lay": "Pelayaran",
  "pelayaran": "Pelayaran",
  "lgk": "Lingkungan",
  "lingkungan": "Lingkungan",
  "ling": "Linguistik",
  "linguistik": "Linguistik",
  "man": "Manajemen",
  "manajemen": "Manajemen",
  "mat": "Matematika",
  "matematika": "Matematika",
  "mek": "Mekanika",
  "mekanika": "Mekanika",
  "met": "Meteorologi",
  "mtr": "Meteorologi",
  "meteorologi": "Meteorologi",
  "metal": "Metalurgi",
  "metalurgi": "Metalurgi",
  "mik": "Mikologi",
  "mikologi": "Mikologi",
  "mil": "Kemiliteran",
  "militer": "Kemiliteran",
  "min": "Mineralogi",
  "mineralogi": "Mineralogi",
  "mus": "Musik",
  "musik": "Musik",
  "nanotek": "Nanoteknologi",
  "nanoteknologi": "Nanoteknologi",
  "olr": "Olahraga",
  "olahraga": "Olahraga",
  "osn": "Oseanografi",
  "oseanografi": "Oseanografi",
  "oto": "Otomotif",
  "otom": "Otomotif",
  "otomotif": "Otomotif",
  "pang": "Ilmu Pangan",
  "pangan": "Ilmu Pangan",
  "pet": "Petrologi serta Minyak & Gas Bumi",
  "pls": "Kepolisian",
  "kepolisian": "Kepolisian",
  "pol": "Politik & Pemerintahan",
  "politik": "Politik & Pemerintahan",
  "prm": "Pramuka",
  "pramuka": "Pramuka",
  "prw": "Pariwisata",
  "par": "Pariwisata",
  "pariwisata": "Pariwisata",
  "psi": "Psikologi",
  "psikologi": "Psikologi",
  "pust": "Perpustakaan",
  "perpustakaan": "Perpustakaan",
  "rpb": "Rupabumi / Toponimi",
  "sas": "Sastra",
  "sastra": "Sastra",
  "sd": "Pendidikan Dasar",
  "sen": "Kesenian",
  "sn": "Kesenian",
  "seni": "Kesenian",
  "sip": "Teknik Sipil",
  "teknik sipil": "Teknik Sipil",
  "sos": "Sosiologi",
  "sosiologi": "Sosiologi",
  "stat": "Statistika",
  "statistik": "Statistika",
  "tamb": "Pertambangan",
  "pertambangan": "Pertambangan",
  "tan": "Pertanian",
  "pertanian": "Pertanian",
  "tas": "Tasawuf",
  "tasawuf": "Tasawuf",
  "tbg": "Tata Boga / Kuliner",
  "kul": "Tata Boga / Kuliner",
  "tbs": "Tata Busana",
  "trs": "Tata Rias",
  "tek": "Teknik & Rekayasa",
  "teknik": "Teknik & Rekayasa",
  "telekom": "Telekomunikasi",
  "tel": "Telekomunikasi",
  "telekomunikasi": "Telekomunikasi",
  "terb": "Penerbangan",
  "penerb": "Penerbangan",
  "penerbangan": "Penerbangan",
  "tern": "Peternakan",
  "peternakan": "Peternakan",
  "tn": "Ilmu Tanah",
  "trp": "Transportasi",
  "transportasi": "Transportasi",
  "zool": "Zoologi",
  "zoologi": "Zoologi",
};

/**
 * Canonical Domain Directory (deduplicated by expanded label with primary code slug)
 */
export const CANONICAL_DOMAINS: Array<{ code: string; label: string }> = [
  { code: "astron", label: "Astronomi" },
  { code: "astrol", label: "Astrologi" },
  { code: "dok", label: "Kedokteran & Fisiologi" },
  { code: "huk", label: "Hukum" },
  { code: "ti", label: "Teknologi Informasi & Informatika" },
  { code: "ling", label: "Linguistik" },
  { code: "pendidikan", label: "Pendidikan" },
  { code: "bisnis", label: "Bisnis & Perniagaan" },
  { code: "ek", label: "Ekonomi & Keuangan" },
  { code: "keu", label: "Keuangan & Perbankan" },
  { code: "fils", label: "Filsafat" },
  { code: "sas", label: "Sastra" },
  { code: "fis", label: "Fisika" },
  { code: "kim", label: "Kimia" },
  { code: "bio", label: "Biologi" },
  { code: "mat", label: "Matematika" },
  { code: "geo", label: "Geografi & Geologi" },
  { code: "mtr", label: "Meteorologi" },
  { code: "sip", label: "Teknik Sipil" },
  { code: "sn", label: "Kesenian" },
  { code: "mus", label: "Musik" },
  { code: "olr", label: "Olahraga" },
  { code: "film", label: "Perfilman" },
  { code: "pol", label: "Politik & Pemerintahan" },
  { code: "psi", label: "Psikologi" },
  { code: "sos", label: "Sosiologi" },
  { code: "adm", label: "Administrasi & Kepegawaian" },
  { code: "anat", label: "Anatomi" },
  { code: "antr", label: "Antropologi" },
  { code: "ark", label: "Arkeologi" },
  { code: "ars", label: "Arsitektur" },
  { code: "bot", label: "Botani" },
  { code: "dem", label: "Demografi" },
  { code: "dirg", label: "Dirgantara" },
  { code: "ekol", label: "Ekologi" },
  { code: "el", label: "Elektronika & Kelistrikan" },
  { code: "ent", label: "Entomologi" },
  { code: "far", label: "Farmasi" },
  { code: "filol", label: "Filologi" },
  { code: "fot", label: "Fotografi" },
  { code: "geof", label: "Geofisika" },
  { code: "graf", label: "Grafika" },
  { code: "gz", label: "Ilmu Gizi" },
  { code: "han", label: "Pertahanan" },
  { code: "hid", label: "Hidrologi" },
  { code: "hut", label: "Kehutanan" },
  { code: "ikn", label: "Perikanan" },
  { code: "kap", label: "Perkapalan" },
  { code: "kes", label: "Kesehatan" },
  { code: "kom", label: "Ilmu Komunikasi" },
  { code: "kos", label: "Kosmologi / Tata Rias" },
  { code: "lay", label: "Pelayaran" },
  { code: "lgk", label: "Lingkungan" },
  { code: "man", label: "Manajemen" },
  { code: "mek", label: "Mekanika" },
  { code: "metal", label: "Metalurgi" },
  { code: "mil", label: "Kemiliteran" },
  { code: "min", label: "Mineralogi" },
  { code: "nanotek", label: "Nanoteknologi" },
  { code: "osn", label: "Oseanografi" },
  { code: "oto", label: "Otomotif" },
  { code: "pang", label: "Ilmu Pangan" },
  { code: "par", label: "Pariwisata" },
  { code: "pet", label: "Petrologi serta Minyak & Gas Bumi" },
  { code: "pls", label: "Kepolisian" },
  { code: "pust", label: "Perpustakaan" },
  { code: "stat", label: "Statistika" },
  { code: "tamb", label: "Pertambangan" },
  { code: "tan", label: "Pertanian" },
  { code: "tbg", label: "Tata Boga / Kuliner" },
  { code: "tbs", label: "Tata Busana" },
  { code: "tek", label: "Teknik & Rekayasa" },
  { code: "tel", label: "Telekomunikasi" },
  { code: "terb", label: "Penerbangan" },
  { code: "tern", label: "Peternakan" },
  { code: "tn", label: "Ilmu Tanah" },
  { code: "trp", label: "Transportasi" },
  { code: "zool", label: "Zoologi" },
];

export const WORD_CLASS_HUBS: Array<{ slug: string; label: string; desc: string }> = [
  { slug: "nomina", label: "Nomina / Kata Benda", desc: "Kata yang mengacu pada benda, manusia, konsep, atau pengertian abstrak." },
  { slug: "verba", label: "Verba / Kata Kerja", desc: "Kata yang menyatakan perbuatan, tindakan, proses, atau keadaan." },
  { slug: "adjektiva", label: "Adjektiva / Kata Sifat", desc: "Kata yang menerangkan nomina dan menyatakan sifat atau keadaan." },
  { slug: "adverbia", label: "Adverbia / Kata Keterangan", desc: "Kata yang memberikan keterangan pada verba, adjektiva, atau kalimat." },
  { slug: "numeralia", label: "Numeralia / Kata Bilangan", desc: "Kata yang dipakai untuk menghitung banyaknya wujud atau urutan." },
  { slug: "pronomina", label: "Pronomina / Kata Ganti", desc: "Kata yang dipakai untuk menggantikan orang atau benda." },
  { slug: "partikel", label: "Partikel / Kata Tugas", desc: "Kata depan, konjungsi, interjeksi, dan penegas." },
  { slug: "bentuk-terikat", label: "Bentuk Terikat / Imbuhan", desc: "Morfem terikat, prefiks, infiks, sufiks, dan konfiks." },
];

export const REGISTER_TAG_MAP: Record<string, string> = {
  "ark": "Arkais (Bahasa Lama)",
  "cak": "Ragam Cakapan (Tidak Baku / Lisan)",
  "hor": "Ragam Hormat",
  "kas": "Ragam Kasar",
  "kl": "Ragam Klasik (Sastra Melayu Klasik)",
  "obs": "Obsolet (Tidak Lazim)",
  "of": "Ofensif",
  "vul": "Vulgar",
  "ki": "Kiasan (Metafora)",
  "akr": "Akronim",
  "kp": "Kependekan",
  "sing": "Singkatan",
  "ukp": "Ungkapan",
};

export const LANGUAGE_TAG_MAP: Record<string, string> = {
  "ab": "Abui",
  "ach": "Aceh",
  "amk": "Amungkal",
  "ar": "Arab",
  "arab": "Arab",
  "asm": "Asmat",
  "bjo": "Bajo",
  "bjr": "Banjar",
  "bk": "Biak",
  "bl": "Bali",
  "bld": "Belanda",
  "belanda": "Belanda",
  "bm": "Bima",
  "bt": "Batak",
  "bug": "Bugis",
  "chi": "Cina / Mandarin",
  "cn": "Cina / Mandarin",
  "hokkien": "Cina Hokkien",
  "dm": "Denmark",
  "dn": "Dani",
  "dy": "Dayak",
  "gor": "Gorontalo",
  "gy": "Gayo",
  "hw": "Hawaii",
  "ib": "Ibrani",
  "ind": "Indonesia / Melayu",
  "ing": "Inggris",
  "inggris": "Inggris",
  "it": "Italia",
  "italia": "Italia",
  "jm": "Jerman",
  "jp": "Jepang",
  "jw": "Jawa",
  "kor": "Korea",
  "kw": "Kawi (Jawa Kuno)",
  "lp": "Lampung",
  "lt": "Latin",
  "latin": "Latin",
  "mad": "Madura",
  "mdr": "Madura",
  "mk": "Minangkabau",
  "mks": "Makassar",
  "ml": "Melayu",
  "mn": "Minahasa",
  "mr": "Mandar",
  "ni": "Nias",
  "nr": "Norwegia",
  "par": "Persia (Parsi)",
  "plb": "Palembang",
  "pp": "Papua",
  "pr": "Prancis",
  "prancis": "Prancis",
  "prt": "Portugis",
  "rjg": "Rejang",
  "rs": "Rusia",
  "sd": "Sunda",
  "snd": "Sunda",
  "skt": "Sanskerta",
  "sanskerta": "Sanskerta",
  "sp": "Spanyol",
  "ss": "Sasak",
  "tag": "Tagalog",
  "tr": "Ternate",
  "trj": "Toraja",
  "tur": "Turki",
  "us": "Using (Banyuwangi)",
  "wl": "Wolio",
  "yn": "Yunani",
  "yunani": "Yunani",
  "zu": "Zulu",
};

export const AFFIX_HUBS: Array<{
  slug: string;
  label: string;
  type: "prefix" | "suffix" | "infix" | "confix" | "klitika" | "foreign";
  pattern: string;
  desc: string;
}> = [
  { slug: "me", label: "Awalan meN- (me-, mem-, men-, meng-, meny-, menge-)", type: "prefix", pattern: "me", desc: "Kata kerja aktif transitif maupun intransitif berawalan meN- beserta kaidah peluluhan KPTS." },
  { slug: "ber", label: "Awalan ber- (be-, bel-, ber-)", type: "prefix", pattern: "be", desc: "Kata kerja dan sifat keadaan berawalan ber-, be-, dan bel- beserta kaidah pelesapan baku." },
  { slug: "pe", label: "Awalan peN- (pe-, pem-, pen-, peng-, peny-)", type: "prefix", pattern: "pe", desc: "Kata benda pelaku, profesi, alat, sifat, dan penyebab berawalan peN-." },
  { slug: "per", label: "Awalan per- (per-, pe-, pel-)", type: "prefix", pattern: "pe", desc: "Imbuhan pembentuk kata per-, pe- (pekerjaan, peternakan), dan pel- (pelajar)." },
  { slug: "di", label: "Awalan di- (Pasif vs Preposisi di)", type: "prefix", pattern: "di", desc: "Kata kerja pasif berawalan di- (dirangkai) vs kata depan penunjuk tempat/waktu (dipisah)." },
  { slug: "ter", label: "Awalan ter- (Pasif / Ketidaksengajaan / Superlatif)", type: "prefix", pattern: "te", desc: "Kata kerja pasif potensial, ketidaksengajaan, dan tingkat paling (superlatif)." },
  { slug: "se", label: "Awalan se- (Satu / Seluruh / Setara / Waktu)", type: "prefix", pattern: "se", desc: "Kata berawalan se- yang menyatakan satu, seluruh/seisi, kesamaan, atau waktu." },
  { slug: "ke", label: "Awalan ke- & Apitan ke-an", type: "confix", pattern: "ke", desc: "Pembentuk kata bilangan tingkat (kedua) dan kata benda abstrak / keadaan (ke-an)." },
  { slug: "pen-an", label: "Apitan peN-an (pe-an, pem-an, peng-an, peny-an)", type: "confix", pattern: "pe", desc: "Apitan pembentuk kata benda proses, perbuatan, hasil, alat, dan tempat." },
  { slug: "per-an", label: "Apitan per-an (pe-an, pel-an)", type: "confix", pattern: "pe", desc: "Apitan pembentuk kata benda tempat, daerah, hasil perbuatan, dan perihal." },
  { slug: "se-nya", label: "Apitan se-nya (Superlatif Kata Ulang)", type: "confix", pattern: "se", desc: "Apitan pembentuk kata keterangan tingkat paling tinggi (seputih-putihnya, sepintar-pintarnya)." },
  { slug: "infiks", label: "Sisipan / Infiks (-el-, -em-, -er-, -in-)", type: "infix", pattern: "in", desc: "Sisipan tengah kata dasar bahasa Indonesia seperti -el-, -em-, -er-, dan -in-." },
  { slug: "an", label: "Akhiran -an (Tempat, Alat, Hasil, Kumpulan)", type: "suffix", pattern: "an", desc: "Akhiran pembentuk kata benda tempat, alat, cara, akibat/hasil, dan kumpulan." },
  { slug: "kan", label: "Akhiran -kan & -i (Kausatif vs Lokatif)", type: "suffix", pattern: "an", desc: "Pembentuk kata kerja transitif/imperatif serta perbedaan sintaksis objek -kan dan -i." },
  { slug: "klitika", label: "Klitika -ku, -mu, -nya & Imbuhan -nya", type: "klitika", pattern: "an", desc: "Klitika kepunyaan, objek penderita/penyerta, serta 3 fungsi imbuhan -nya." },
  { slug: "tas", label: "Akhiran Serapan -tas (Kualitas / Abstrak)", type: "foreign", pattern: "tas", desc: "Kata benda serapan berakhiran -tas (integritas, kualitas, efektivitas, otoritas)." },
  { slug: "isasi", label: "Akhiran Serapan -isasi / -si", type: "foreign", pattern: "si", desc: "Kata serapan proses dan sistem berakhiran -isasi / -si." },
  { slug: "serapan-arab", label: "Afiks Serapan Arab (-i, -wi, -iah, -ah)", type: "foreign", pattern: "wi", desc: "Penanda kata sifat serapan bahasa Arab (manusiawi, alamiah, ilmiah, alami)." },
  { slug: "serapan-sanskerta", label: "Afiks Serapan Sanskerta (-man, -wan, -wati)", type: "foreign", pattern: "wan", desc: "Pembentuk kata benda pelaku/sifat dari bahasa Sanskerta (budiman, wartawan, peragawati)." },
  { slug: "serapan-inggris", label: "Afiks Serapan Inggris (-is, -if, -al, -isme)", type: "foreign", pattern: "if", desc: "Pembentuk kata sifat dan benda dari bahasa Inggris/Eropa (deskriptif, egois, formal)." },
];

export const INLINE_ABBR_MAP: Array<[RegExp, string]> = [
  [/\byg\b/g, "yang"],
  [/\bdng\b/g, "dengan"],
  [/\bdl\b/g, "dalam"],
  [/\btt\b/g, "tentang"],
  [/\bdr\b/g, "dari"],
  [/\bkp\b/g, "kependekan dari"],
  [/\bkpd\b/g, "kepada"],
  [/\btsb\b/g, "tersebut"],
  [/\bki\b/g, "(kiasan)"],
  [/\bcak\b/g, "(ragam cakapan)"],
  [/\bark\b/g, "(arkais)"],
  [/\bhor\b/g, "(ragam hormat)"],
  [/\bkla\b/g, "(klasik)"],
  [/\bkas\b/g, "(kasar)"],
  [/\bsbg\b/g, "sebagai"],
  [/\bpd\b/g, "pada"],
  [/\bkrn\b/g, "karena"],
  [/\bmsl\b/g, "misalnya"],
  [/\bdsb\b/g, "dan sebagainya"],
  [/\bdll\b/g, "dan lain-lain"],
  [/\bdst\b/g, "dan seterusnya"],
  [/\bthd\b/g, "terhadap"],
  [/\bspt\b/g, "seperti"],
  [/\bup\b/g, "umpama"],
  [/\bpb\b/g, "peribahasa"],
];

export function expandAbbreviationText(raw: string): string {
  if (!raw) return "";
  let out = raw;
  out = out.replace(/Etimologi:\s*\[[^\]]*\]\s*/gi, "");
  out = out.replace(/\[([^\]]+)\]/g, (_, tag: string) => {
    const clean = tag.trim().toLowerCase();
    if (WORD_CLASS_MAP[clean]) return `[${WORD_CLASS_MAP[clean]}]`;
    if (DOMAIN_TAG_MAP[clean]) return `[Bidang: ${DOMAIN_TAG_MAP[clean]}]`;
    if (REGISTER_TAG_MAP[clean]) return `[${REGISTER_TAG_MAP[clean]}]`;
    return `[${tag.trim()}]`;
  });
  for (const [pattern, replacement] of INLINE_ABBR_MAP) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s{2,}/g, " ").trim();
}

export function expandWordClass(tag: string): string {
  const clean = tag.trim().toLowerCase();
  return WORD_CLASS_MAP[clean] || tag.trim();
}

export function expandDomainTag(tag: string): string {
  const clean = tag.trim().toLowerCase();
  return DOMAIN_TAG_MAP[clean] || tag.trim();
}

/**
 * Semua kode bidang yang memetakan ke satu label yang sama, mis.
 * "Astronomi" -> ["astron", "astro", "astronomi"]. Dipakai agar URL
 * /bidang/astronomi dan /bidang/astron menghasilkan himpunan entri yang sama
 * (dan /bidang/astrol tidak ikut tercampur).
 */
const DOMAIN_EXTRA_ALIASES: Record<string, string[]> = {
  "teknologi informasi & informatika": [
    "komp",
    "komputer",
    "if",
    "informatika",
    "ti",
    "teknologi informasi",
  ],
};

export function resolveDomainAliases(expanded: string): string[] {
  const target = expanded.trim().toLowerCase();
  const codes = Object.entries(DOMAIN_TAG_MAP)
    .filter(([, label]) => label.trim().toLowerCase() === target)
    .map(([code]) => code);
  return Array.from(new Set([...codes, ...(DOMAIN_EXTRA_ALIASES[target] || [])]));
}

/**
 * Resolves any domain URL parameter (e.g. "astron", "astronomi", "kedokteran & fisiologi", "teknik-sipil")
 * to its canonical code and expanded display name.
 */
export function resolveDomainQuery(rawTag: string): {
  code: string;
  expanded: string;
  searchTokens: string[];
} {
  const clean = decodeURIComponent(rawTag).trim().toLowerCase();
  const hyphenNormalized = clean.replace(/-/g, " ");
  if (DOMAIN_TAG_MAP[clean]) {
    const exp = DOMAIN_TAG_MAP[clean];
    return { code: clean, expanded: exp, searchTokens: [clean, exp, exp.split(/\s+/)[0]] };
  }
  if (DOMAIN_TAG_MAP[hyphenNormalized]) {
    const exp = DOMAIN_TAG_MAP[hyphenNormalized];
    return { code: hyphenNormalized, expanded: exp, searchTokens: [hyphenNormalized, exp, exp.split(/\s+/)[0]] };
  }
  for (const [k, v] of Object.entries(DOMAIN_TAG_MAP)) {
    const vSlug = v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (v.toLowerCase() === clean || v.toLowerCase() === hyphenNormalized || vSlug === clean) {
      return { code: k, expanded: v, searchTokens: [k, v, v.split(/\s+/)[0]] };
    }
  }
  return { code: clean, expanded: decodeURIComponent(rawTag).trim(), searchTokens: [clean, hyphenNormalized] };
}

export function expandLanguageTag(tag: string): string {
  const clean = tag.trim().toLowerCase();
  return LANGUAGE_TAG_MAP[clean] || tag.trim();
}

export function expandRegisterTag(tag: string): string {
  const clean = tag.trim().toLowerCase();
  return REGISTER_TAG_MAP[clean] || tag.trim();
}
