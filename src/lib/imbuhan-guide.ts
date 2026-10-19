/**
 * Ensiklopedia Lengkap Imbuhan (Afiks) & Klitika Bahasa Indonesia
 * Mencakup: Pengertian, Jenis Posisi (Prefiks, Infiks, Sufiks, Simulfiks/Apitan),
 * Imbuhan Serapan (Arab, Sanskerta, Inggris), Fungsi Pengubah Kelas Kata,
 * serta Kaidah Morfofonemis Lengkap (peN-, ber-, meN-, di-, ter-, se-, per-, -an, -kan vs -i, ke-an, peN-an, per-an, se-nya, klitika -ku/-mu/-nya).
 */

export interface ImbuhanSection {
  id: string;
  title: string;
  badge: string;
  summary: string;
  rules?: string[];
  meanings?: Array<{ label: string; examples: string }>;
  notes?: string[];
}

export const IMBUHAN_OVERVIEW = {
  definition:
    "Imbuhan atau afiks adalah bunyi yang ditambahkan pada sebuah kata—entah di awal, di akhir, di tengah, atau gabungan di antara tiga imbuhan itu—untuk membentuk kata baru yang artinya berhubungan dengan kata yang pertama.",
  positions: [
    {
      name: "Awalan (Prefiks)",
      examples: "meN- (me-, mem-, men-, meng-, meny-, menge-), ber- (be-, bel-), di-, ter-, peN- (pe-, pem-, pen-, peng-, peny-), per- (pe-, pel-), se-, dan ke-.",
      slug: "me",
    },
    {
      name: "Sisipan (Infiks)",
      examples: "-el-, -em-, -er-, -e-, dan -in- (contoh: geletar, gemetar, gerigi, kinerja, sinambung).",
      slug: "infiks",
    },
    {
      name: "Akhiran (Sufiks)",
      examples: "-kan, -an, -i, dan -nya.",
      slug: "an",
    },
    {
      name: "Apitan atau Luluhan (Simulfiks / Konfiks)",
      examples: "Berupa awalan dan akhiran yang pemakaiannya sekaligus: ke-an, per-an, peN-an, ber-an, dan se-nya.",
      slug: "ke-an",
    },
  ],
  foreignAffixes: [
    {
      origin: "Bahasa Arab",
      affixes: "-ah, -i, -wi, -iah, -iyah",
      functionDesc: "Berfungsi sebagai pembentuk atau penanda kata sifat (adjektiva).",
      examples: "manusiawi, duniawi, alamiah, ilmiah, alami",
      slug: "serapan-arab",
    },
    {
      origin: "Bahasa Sanskerta",
      affixes: "-man, -wan, -wati",
      functionDesc: "Berfungsi sebagai pembentuk kata benda (nomina pelaku/pemilik sifat).",
      examples: "budiman, seniman, wartawan, negarawan, peragawati",
      slug: "serapan-sanskerta",
    },
    {
      origin: "Bahasa Inggris / Eropa",
      affixes: "-an, -en, -is, -if, -al, -tas, -sasi / -isasi, -isme",
      functionDesc: "Berfungsi sebagai pembentuk kata sifat (adjektiva) dan kata benda abstrak/sistem.",
      examples: "imigran, presiden, egois, deskriptif, formal, integritas, kualitas, organisasi, nasionalisme",
      slug: "serapan-inggris",
    },
  ],
  classChanges: [
    { from: "darah (kata benda / nomina)", to: "berdarah (kata sifat / adjektiva)" },
    { from: "indah (kata sifat / adjektiva)", to: "seindah-indahnya (kata keterangan / adverbia)" },
    { from: "mandi (kata kerja / verba)", to: "pemandian (kata benda / nomina)" },
  ],
  functionsByTargetClass: [
    {
      targetClass: "Membentuk Kata Benda (Nomina)",
      affixes: "peN-, pe-, per-, ke-, -isme, -wan, -sasi, -tas, peN-an, pe-an, per-an, dan ke-an",
      examples: "pelaut, penyapu, wartawan, integritas, pendidikan, keadilan",
    },
    {
      targetClass: "Membentuk Kata Kerja (Verba)",
      affixes: "me-, ber-, per-, ter-, di-, -kan, ter-kan, dan di-i",
      examples: "melaut, berlayar, terlihat, diminum, bawakan, lempari, menaiki",
    },
    {
      targetClass: "Membentuk Kata Sifat (Adjektiva)",
      affixes: "-i, -wi, -iah, dan -is",
      examples: "manusiawi, duniawi, ilmiah, alamiah, agamais, egois",
    },
    {
      targetClass: "Membentuk Kata Bilangan (Numeralia)",
      affixes: "se- dan ke-",
      examples: "sepuluh, seratus, kedua, ketiga",
    },
    {
      targetClass: "Membentuk Kata Keterangan (Adverbia)",
      affixes: "se-nya, -nya, dan -an",
      examples: "sepertinya, habis-habisan, seindah-indahnya, sepintar-pintarnya",
    },
  ],
};

export const IMBUHAN_SECTIONS: ImbuhanSection[] = [
  {
    id: "pe",
    title: "Awalan peN- (pe-, pem-, pen-, peng-, peny-, penge-)",
    badge: "PREFIKS NOMINA",
    summary:
      "Imbuhan peN- merupakan salah satu awalan pembentuk kata benda (nomina) yang pemakaiannya sangat produktif dan sejajar kaidah fonologisnya dengan awalan meN-.",
    meanings: [
      { label: "Menyatakan yang melakukan perbuatan (pelaku)", examples: "penulis, pembaca, pengajar, pemikir" },
      { label: "Menyatakan pekerjaan atau profesi", examples: "pengusaha, pedagang, pelaut, peternak" },
      { label: "Menyatakan alat untuk melakukan sesuatu", examples: "pengerat, penggaris, penghapus, pemotong" },
      { label: "Menyatakan memiliki sifat tertentu", examples: "pemaklum, penggembira, pemalu, penyabar" },
      { label: "Menyatakan penyebab terjadinya sesuatu", examples: "pemanis, pemutih, penguat, penyegar" },
    ],
  },
  {
    id: "ber",
    title: "Awalan ber- (be-, bel-, ber-) & Kaidah Pelesapan Baku",
    badge: "PREFIKS VERBA / ADJEKTIVA",
    summary:
      "Awalan ber- membentuk kata kerja intransitif atau keadaan dan mengalami perubahan bentuk (alomorf) sesuai fonem awal kata dasarnya.",
    rules: [
      "Apabila diikuti kata dasar yang berawalan huruf /r/ atau kata dasar yang suku pertamanya berakhir dengan /er/, maka ber- menjadi be-. Contoh: be- + ternak = beternak, be- + kerja = bekerja, be- + renang = berenang.",
      "Apabila diikuti kata dasar 'ajar', maka ber- menjadi bel-. Contoh: bel- + ajar = belajar.",
      "Apabila diikuti kata dasar selain yang disebutkan di atas, maka ber- tetap tanpa perubahan. Contoh: ber- + balik = berbalik, ber- + bintang = berbintang.",
    ],
    meanings: [
      { label: "Mempunyai atau memiliki", examples: "beratap, beranak, berhasil, berbintang" },
      { label: "Menggunakan atau memakai", examples: "bersepeda, bersepatu, berkacamata" },
      { label: "Mengeluarkan atau menghasilkan", examples: "bertelur, berbau, berkata" },
      { label: "Menyatakan sikap mental atau perasaan", examples: "berbahagia, berhati-hati, bersedih" },
      { label: "Menyatakan dalam jumlah atau kelompok", examples: "berdua, bertiga, berkelompok" },
    ],
    notes: [
      "PERINGATAN KAIDAH BAKU (Pelesapan Imbuhan ber-): Dalam percakapan sering dijumpai pelesapan imbuhan ber- akibat pengaruh bahasa daerah yang TIDAK BAKU dalam tulisan resmi:",
      "❌ Tidak Baku: 'Usahanya belum hasil.' → ✅ Baku: 'Usahanya belum berhasil.'",
      "❌ Tidak Baku: 'Pendapat kita memang beda.' → ✅ Baku: 'Pendapat kita memang berbeda.'",
      "❌ Tidak Baku: 'Murid-murid sudah kumpul di muka kelas.' → ✅ Baku: 'Murid-murid sudah berkumpul di muka kelas.'",
    ],
  },
  {
    id: "me",
    title: "Awalan meN- (me-, mem-, men-, meng-, meny-, menge-)",
    badge: "PREFIKS VERBA AKTIF",
    summary:
      "Apabila awalan meN- dihubungkan dengan kata dasar (root word) dengan fonem awal tertentu, terjadi ragam bentuk alomorf: me-, mem-, men-, meng-, meny-, dan menge-.",
    rules: [
      "1. Menjadi meng- (fonem awal vokal a/i/u/e/o, /k/, /h/, /g/, /kh/; fonem /k/ luluh): meN- + ambil = mengambil, meN- + elak = mengelak, meN- + gali = menggali, meN- + harap = mengharap, meN- + ikut = mengikut, meN- + kalah = mengalah, meN- + khawatirkan = mengkhawatirkan, meN- + obral = mengobral, meN- + ulang = mengulang.",
      "2. Menjadi me- (fonem awal /l/, /m/, /n/, /ng/, /ny/, /r/, /y/, /w/): meN- + lamar = melamar, meN- + makan = memakan, meN- + nikah = menikah, meN- + nganga = menganga, meN- + nyanyi = menyanyi, meN- + raih = meraih, meN- + wajibkan = mewajibkan, meN- + yakini = meyakini.",
      "3. Menjadi men- (fonem awal /c/, /d/, /j/, /sy/, /t/; fonem /t/ luluh): meN- + cari = mencari, meN- + datang = mendatang, meN- + jadi = menjadi, meN- + syukuri = mensyukuri, meN- + tanam = menanam.",
      "4. Menjadi mem- (fonem awal /b/, /p/, /f/, /v/; fonem /p/ luluh): meN- + babat = membabat, meN- + fokuskan = memfokuskan, meN- + vaksin = memvaksin, meN- + pukul = memukul.",
      "5. Menjadi meny- (fonem awal /s/; fonem /s/ luluh): meN- + satu = menyatu, meN- + sapu = menyapu.",
      "6. Menjadi menge- (kata dasar bersuku satu / monosyllabic): meN- + bom = mengebom, meN- + cek = mengecek, meN- + las = mengelas.",
      "7. Kata Serapan Asing & Gugus Konsonan: Jika kata dasar sudah tidak asing atau berawalan gugus konsonan (pr-, tr-, kr-), peluluhan tidak berlaku: meN- + produksi = memproduksi.",
      "8. Reduplikasi (Kata Ulang): Kata dasarnya diulangi dengan mempertahankan peluluhan konsonan pertamanya: tulis → menulis-nulis / tulis-menulis; karang → mengarang-ngarang / karang-mengarang; cek → mengecek-ngecek; ulangi → mengulang-ulangi.",
      "9. Pengecualian Prefiks per-: Fonem /p/ TIDAK luluh jika merupakan permulaan prefiks per-: meN- + pertinggi = mempertinggi; meN- + pertaruhkan = mempertaruhkan. (Catatan Baku: Gunakan 'mempertinggi' atau 'meninggikan', BUKAN 'mempertinggikan'!).",
    ],
    meanings: [
      { label: "Melakukan perbuatan atau tindakan", examples: "mengambil, menjual, menulis, membaca" },
      { label: "Melakukan perbuatan dengan alat", examples: "menyabit, mencangkul, mengail" },
      { label: "Menjadi atau berada dalam keadaan", examples: "menurun, meluap, mengering" },
      { label: "Membuat kesan atau berlaku seperti", examples: "mengalah, membisu, membatu" },
      { label: "Menuju ke suatu tempat/arah", examples: "mendarat, menepi, melaut" },
      { label: "Mencari atau mengumpulkan", examples: "mendamar, merotan" },
    ],
  },
  {
    id: "di",
    title: "Awalan di- (Verba Pasif vs. Kata Depan Tempat/Waktu)",
    badge: "PREFIKS VERBA PASIF",
    summary:
      "Awalan di- bermakna perbuatan yang pasif sebagai kebalikan dari awalan meN- yang bermakna aktif, dan penulisannya wajib dirangkai dengan kata kerja.",
    rules: [
      "DIRANGKAI (Imbuhan Verba Pasif): di- + baca = dibaca; di- + ambil = diambil; di- + sebut = disebut; di- + makan = dimakan; di- + jual = dijual; di- + serang = diserang.",
      "DIPISAH (Kata Depan / Preposisi Tempat & Waktu): Jika 'di' diikuti oleh kata yang menunjukkan tempat, waktu, atau arah, penulisannya wajib dipisah. Contoh: di siang hari, di malam hari, di sekolah, di rumah, dan di Serang.",
    ],
  },
  {
    id: "ter",
    title: "Awalan ter-",
    badge: "PREFIKS PASIF / SUPERLATIF",
    summary:
      "Imbuhan ter- membentuk verba pasif keadaan/ketidaksengajaan maupun adjektiva tingkat paling (superlatif).",
    meanings: [
      { label: "Sudah di- atau dapat di- (keadaan/potensial)", examples: "tertutup, terbuka, tertulis, terbaca" },
      { label: "Ketidaksengajaan", examples: "terbawa, terambil, tertinggal" },
      { label: "Tiba-tiba terjadi", examples: "teringat, terjatuh, terbangun" },
      { label: "Tingkat paling / superlatif", examples: "terindah, terbagus, tertinggi, terbaik" },
    ],
  },
  {
    id: "se",
    title: "Awalan se-",
    badge: "PREFIKS NUMERALIA / ADVERBIA",
    summary:
      "Awalan se- berasal dari morfem bilangan satu dan berkembang menyatakan kesatuan, keseluruhan, kesamaan, serta waktu.",
    meanings: [
      { label: "Satu", examples: "seekor, sebutir, sebuah, seorang" },
      { label: "Seluruh atau seisi", examples: "serumah, sekampung, sedunia, senusantara" },
      { label: "Sama-sama dalam satu kelompok", examples: "sepermainan, seperjuangan, sebaya" },
      { label: "Sama dengan atau seperti", examples: "seperti, selebar, setinggi, seenaknya, semaumu" },
      { label: "Menyatakan waktu", examples: "sesudah, selagi, sebelum, setiba" },
    ],
  },
  {
    id: "per",
    title: "Awalan per- (per-, pe-, pel-)",
    badge: "PREFIKS MORFOFONEMIS",
    summary:
      "Awalan per- membentuk verba kausatif/intensif maupun nomina (bersama akhiran -an) dan memiliki tiga wujud alomorf: per-, pe-, dan pel-.",
    rules: [
      "1. Berubah menjadi pe- apabila ditambahkan pada kata dasar yang diawali huruf /r/: per- + ringan = peringan.",
      "2. Berubah menjadi pe- apabila ditambahkan pada kata dasar yang huruf ke-1 adalah konsonan, huruf ke-2 dan ke-3 adalah /er/, dan huruf ke-4 adalah konsonan: per- + kerja + -an = pekerjaan; per- + ternak + -an = peternakan.",
      "3. Berubah menjadi pel- apabila ditambahkan pada bentuk dasar 'ajar': per- + ajar = pelajar; per- + ajar + -an = pelajaran.",
    ],
  },
  {
    id: "an",
    title: "Akhiran -an",
    badge: "SUFIKS NOMINA",
    summary:
      "Pada umumnya akhiran -an membentuk kata benda (nomina) seperti pukulan, manisan, satuan, tulisan, dan ratusan.",
    meanings: [
      { label: "Menyatakan tempat", examples: "pangkalan, kubangan, belokan, tepian" },
      { label: "Menyatakan alat", examples: "timbangan, ayunan, gantungan, saringan" },
      { label: "Menyatakan hal atau cara melakukan", examples: "didikan, pimpinan, bacaan" },
      { label: "Menyatakan akibat atau hasil perbuatan", examples: "hukuman, balasan, tulisan, buatan" },
      { label: "Menyatakan sesuatu yang di-", examples: "catatan, suruhan, makanan, minuman" },
      { label: "Menyatakan seluruh atau kumpulan", examples: "lautan, sayuran, daratan, buah-buahan" },
    ],
  },
  {
    id: "kan",
    title: "Akhiran -kan dan -i (Fungsi & Perbedaan Sintaksis)",
    badge: "SUFIKS VERBA TRANSITIF",
    summary:
      "Semua kata yang berakhiran -kan dan -i (dengan atau tanpa awalan) merupakan kata kerja (verba). Tanpa awalan, -kan dan -i merupakan verba imperatif (perintah).",
    rules: [
      "Fungsi 1 (Membentuk Kata Kerja Imperatif): panas (sifat) → panaskan (kerja) / panasi (kerja).",
      "Fungsi 2 (Mengubah Taktransitif menjadi Transitif): 'Didi duduk di kursi' (taktransitif) → 'Didi menduduki kursi' (transitif lokatif) / 'Didi mendudukkan adik di kursi' (transitif kausatif).",
      "Fungsi 3 (Mengintensifkan / Mengulang Arti pada -i): 'Polisi menangkap penjahat' (satu kali) → 'Polisi menangkapi penjahat' (berulang-ulang atau objeknya banyak).",
    ],
    notes: [
      "PERBEDAAN UTAMA AKHIRAN -kan DAN -i:",
      "1. Objek Berpindah (-kan) vs. Objek Tetap/Tempat (-i): Objek setelah -kan berpindah tempat (alat/sasaran), sedangkan objek setelah -i tetap tempatnya (lokasi): 'Petani itu menanamkan benih di sawahnya' vs. 'Petani itu menanami sawahnya'.",
      "2. Objek Penderita (-kan) vs. Objek Penyerta (-i): 'Dia menawarkan pekerjaan kepada saya' (-kan diikuti objek penderita 'pekerjaan') vs. 'Dia menawari saya pekerjaan' (-i diikuti objek penyerta 'saya').",
      "3. Nuansa Makna Dekat: 'Dia menamai anaknya Alam' (memberi nama) vs. 'Dia menamakan anaknya Alam' (menyebabkan bernama).",
    ],
  },
  {
    id: "ke-an",
    title: "Apitan ke-an (Konfiks Nomina Abstrak & Keadaan)",
    badge: "APITAN / SIMULFIKS",
    summary:
      "Apitan ke-an berfungsi sebagai pembentuk kata benda abstrak (kepandaian, kecepatan, keindahan, kesehatan) maupun kata kerja/sifat keadaan.",
    meanings: [
      { label: "Menyatakan keadaan yang dialami", examples: "kedinginan, kesakitan, kehujanan, kelaparan" },
      { label: "Menyatakan intensitas (terlalu / terlampau)", examples: "kebesaran, kemahalan, kekecilan, kepagian" },
      { label: "Menyatakan agak atau menyerupai (dengan reduplikasi)", examples: "kehijau-hijauan, kebarat-baratan, kekanak-kanakan" },
    ],
  },
  {
    id: "pen-an",
    title: "Apitan peN-an (pe-an, pem-an, pen-an, peng-an, peny-an)",
    badge: "APITAN PROSES",
    summary:
      "Apitan peN-an menyatakan proses, perbuatan, hasil, alat, atau tempat yang berkaitan langsung dengan verba berawalan meN-.",
    meanings: [
      { label: "Menyatakan hal yang berhubungan dengan kata dasar", examples: "penanaman, pendidikan, pengajaran" },
      { label: "Menyatakan proses atau perbuatan", examples: "pemberontakan, pendaftaran, penulisan, pemeriksaan" },
      { label: "Menyatakan hasil perbuatan", examples: "penyamaran, pengakuan, pendapatan" },
      { label: "Menyatakan alat", examples: "penciuman, penglihatan, pendengaran" },
      { label: "Menyatakan tempat", examples: "penampungan, pemandian, penginapan, pelabuhan" },
    ],
  },
  {
    id: "per-an",
    title: "Apitan per-an (pe-an, pel-an)",
    badge: "APITAN PERIHAL / TEMPAT",
    summary:
      "Apitan per-an membentuk kata benda yang berkorespondensi dengan kata kerja berawalan ber-.",
    meanings: [
      { label: "Menyatakan tempat", examples: "perhentian, percetakan, pertokoan" },
      { label: "Menyatakan daerah atau wilayah", examples: "perkebunan, perdesaan, perkotaan, pegunungan" },
      { label: "Menyatakan hasil perbuatan", examples: "pernyataan, pertahanan, peringatan" },
      { label: "Menyatakan perihal atau urusan", examples: "peristilahan, perhukuman, perkamusan, perbintangan" },
      { label: "Menyatakan banyak atau bermacam-macam", examples: "peralatan, persyaratan, perlengkapan" },
    ],
  },
  {
    id: "se-nya",
    title: "Apitan se-nya (Superlatif Kata Ulang & Adverbia)",
    badge: "APITAN ADVERBIA",
    summary:
      "Apitan se-nya umumnya disertakan pada kata ulang untuk membentuk kata keterangan (adverbia) yang menyatakan tingkat paling tinggi (superlatif) yang dapat dicapai.",
    meanings: [
      { label: "Menyatakan superlatif / tingkat paling tinggi ('se-... mungkin')", examples: "seputih-putihnya (seputih mungkin), sepintar-pintarnya (sepintar mungkin), seindah-indahnya, sebaik-baiknya" },
      { label: "Membentuk kata keterangan modalitas (tanpa pengulangan)", examples: "sepertinya, sebaiknya, seharusnya, sebenarnya" },
    ],
  },
  {
    id: "klitika",
    title: "Klitika -ku, -mu, -nya & Fungsi Imbuhan -nya",
    badge: "KLITIKA & SUFIKS",
    summary:
      "Klitika (-ku, -mu, -nya) adalah bentuk terikat yang secara fonologis melekat pada kata di depannya. Khusus -nya, selain berfungsi sebagai klitika pronomina, juga berfungsi sebagai imbuhan.",
    rules: [
      "Fungsi Klitika 1 (Penunjuk Kepunyaan): rumahku, rumahmu, rumahnya.",
      "Fungsi Klitika 2 (Pembentuk Kata Benda dari Kelas Lain): salah (kata sifat) → salahmu (kata benda); duduk (kata kerja) → duduknya (kata benda).",
      "Fungsi Klitika 3 (Objek Penderita): 'Sudah beberapa kali ia membujukku'; 'Ia memandangnya tajam-tajam'.",
      "Fungsi Klitika 4 (Objek Penyerta): 'Surat itu telah kukirimkan kepadanya'; 'Barang-barang ini sengaja dia beli untukmu'.",
      "Fungsi Imbuhan -nya 1 (Pembentuk Kata Keterangan): 'Agaknya akan turun hujan hari ini'; 'Tidak selamanya orang menderita'.",
      "Fungsi Imbuhan -nya 2 (Penunjuk / Definit): 'Penyakit seperti ini sukar dicari obatnya'; 'Rumah kami besar, kamar-kamarnya luas'.",
      "Fungsi Imbuhan -nya 3 (Superlatif bersama se-): 'Sepandai-pandainya tupai melompat, sekali gagal juga'.",
    ],
    notes: [
      "KAIDAH KEEFEKTIFAN KALIMAT (-nya): Pemakaian -nya tidak diperlukan apabila rujukannya sudah dinyatakan secara langsung di belakang kata benda tersebut:",
      "✅ Efektif: 'Rumah paman bertingkat dua.' (atau 'Rumahnya bertingkat dua.') — hindari 'Rumahnya paman bertingkat dua.'",
      "✅ Efektif: 'Sepeda adik yang baru dibeli bercat merah.' (atau 'Sepedanya bercat merah.')",
    ],
  },
];
