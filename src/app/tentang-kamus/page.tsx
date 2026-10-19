import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";

export const metadata: Metadata = {
  title: "Tentang Kamus Ini — Pengertian KBBI, Rujukan Resmi & Fitur",
  description:
    "Pengertian Kamus Besar Bahasa Indonesia (KBBI), informasi kamus daring resmi Kemendikdasmen, daftar fitur unggulan kamus monokrom ultra-cepat ini, serta kontak pelaporan masalah.",
};

export default function TentangKamusPage() {
  return (
    <article>
      <SearchBox />

      <div className="baku-banner" style={{ borderWidth: "2px" }}>
        TENTANG KAMUS INI &middot; RUJUKAN LEKSIKAL BAHASA INDONESIA EDISI KEENAM (KBBI VI v6.1.0)
      </div>

      <section className="section-block" style={{ borderTop: "none", paddingTop: 0, marginTop: 0 }}>
        <h1 style={{ fontSize: "26px", fontWeight: 900, marginBottom: "10px" }}>
          1. Pengertian Kamus Besar Bahasa Indonesia (KBBI)
        </h1>
        <p style={{ fontSize: "16px", lineHeight: "1.7", marginBottom: "12px" }}>
          <strong>Kamus Besar Bahasa Indonesia (KBBI)</strong> adalah kamus ekabahasa resmi bahasa
          Indonesia yang menjadi rujukan tertinggi dan tolok ukur utama bagi penulisan kata baku,
          pemenggalan suku kata, pelafalan, kelas kata, etimologi, serta makna leksikal maupun
          idiomatis dalam bahasa Indonesia. Sejak pertama kali diterbitkan pada tahun 1988, KBBI
          terus diperbarui mengikuti perkembangan kosakata masyarakat, ilmu pengetahuan, teknologi,
          serta penyerapan istilah daerah dan bahasa asing hingga mencapai{" "}
          <strong>Edisi Keenam (KBBI VI v6.1.0)</strong> yang memuat lebih dari{" "}
          <strong>194.000 entri</strong>.
        </p>
      </section>

      <section className="section-block">
        <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "10px" }}>
          2. Kamus Daring Resmi Kemendikdasmen
        </h2>
        <p style={{ fontSize: "16px", lineHeight: "1.7", marginBottom: "12px" }}>
          Basis data otoritatif Kamus Besar Bahasa Indonesia disusun, dibina, dan dimutakhirkan
          secara resmi oleh{" "}
          <strong>
            Badan Pengembangan dan Pembinaan Bahasa, Kementerian Pendidikan Dasar dan Menengah
            Republik Indonesia (Kemendikdasmen)
          </strong>
          . Masyarakat dapat mengakses layanan kamus daring resmi pemerintah secara langsung melalui
          tautan berikut:
        </p>
        <div
          style={{
            border: "2px solid #000",
            padding: "12px 16px",
            marginBottom: "12px",
            background: "#FFF",
          }}
        >
          <strong>Situs Resmi KBBI Pemerintah (Kemendikdasmen):</strong>{" "}
          <a
            href="https://kbbi.kemendikdasmen.go.id"
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontWeight: 800 }}
          >
            https://kbbi.kemendikdasmen.go.id;
          </a>
        </div>
        <p style={{ fontSize: "15px", lineHeight: "1.6" }}>
          Aplikasi web ini hadir sebagai antarmuka pencarian dan penjelajahan linguistik pendamping
          yang dirancang untuk memberikan kecepatan akses instan (&lt;15 milidetik di jaringan Edge),
          tipografi monokrom berdaya baca tinggi tanpa gangguan iklan, serta penjelajahan relasi
          morfologi dan rima secara langsung.
        </p>
      </section>

      <section className="section-block">
        <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "10px" }}>
          3. Fitur Unggulan yang Dimiliki Kamus Ini
        </h2>
        <div style={{ display: "grid", gap: "12px", marginTop: "8px" }}>
          <div style={{ border: "1px solid #000", padding: "12px 14px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "4px" }}>
              A. Pencarian Instan Edge Shards (&lt;5ms) &amp; Koreksi Salah Ketik Otomatis
            </h3>
            <p style={{ fontSize: "14px" }}>
              Menggunakan arsitektur hibrida <em>Static Prefix Shards</em> (0 pembacaan baris SQL
              untuk <em>autocomplete</em>) yang dipadukan dengan pencarian Trigram + jarak
              Levenshtein di Cloudflare D1 (1 pembacaan baris per halaman kata = ~0,3ms) sehingga
              salah ketik seperti <a href="/intgritas">intgritas</a> otomatis diarahkan ke{" "}
              <a href="/integritas">integritas</a>.
            </p>
          </div>

          <div style={{ border: "1px solid #000", padding: "12px 14px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "4px" }}>
              B. Keterbacaan Tinggi: Penanda Kelas Kata Berwarna Merah &amp; Singkatan Terbuka
            </h3>
            <p style={{ fontSize: "14px" }}>
              Seluruh singkatan leksikografis KBBI yang sering membingungkan pembaca umum (seperti{" "}
              <code>yg</code>, <code>dng</code>, <code>dl</code>, <code>tt</code>, <code>dr</code>,{" "}
              <code>msl</code>) diperluas secara otomatis menjadi kata utuh, dan label{" "}
              <span className="tag-kelas" style={{ fontSize: "11px", padding: "1px 6px" }}>
                [Nomina / Kata Benda]
              </span>{" "}
              diberi penanda warna merah tegas agar setiap butir definisi (termasuk lema homograf
              seperti <a href="/aba">aba</a>) sangat mudah dipindai.
            </p>
          </div>

          <div style={{ border: "1px solid #000", padding: "12px 14px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "4px" }}>
              C. Resolusi Dua Arah Kata Baku vs. Tidak Baku
            </h3>
            <p style={{ fontSize: "14px" }}>
              Mencari bentuk tidak baku seperti <a href="/apotik">apotik</a>,{" "}
              <a href="/analisa">analisa</a>, atau <a href="/praktek">praktek</a> akan langsung
              menampilkan definisi kata bakunya (<a href="/apotek">apotek</a>,{" "}
              <a href="/analisis">analisis</a>, <a href="/praktik">praktik</a>) tanpa klik tambahan,
              lengkap dengan halaman perbandingan di <a href="/baku">/baku</a>.
            </p>
          </div>

          <div style={{ border: "1px solid #000", padding: "12px 14px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "4px" }}>
              D. Pohon Morfologi, Ensiklopedia Imbuhan Lengkap &amp; Pencari Rima Sajak
            </h3>
            <p style={{ fontSize: "14px" }}>
              Setiap lema terhubung secara dua arah dengan Kata Dasar, Kata Turunan Berimbuhan,
              Gabungan Kata/Frasa Majemuk, Peribahasa, dan Kiasan. Dilengkapi pula dengan{" "}
              <a href="/imbuhan">Ensiklopedia Kaidah Imbuhan Bahasa Indonesia (/imbuhan)</a>,{" "}
              <a href="/rima">Pencari Rima Suku Kata Akhir (/rima)</a>,{" "}
              <a href="/bidang">Direktori Bidang Keilmuan (/bidang)</a>, dan{" "}
              <a href="/kelas">Indeks Kelas Kata (/kelas)</a> dengan paginasi terstruktur.
            </p>
          </div>
        </div>
      </section>

      <section className="section-block">
        <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "10px" }}>
          4. Pelaporan Masalah, Koreksi Data &amp; Kontak
        </h2>
        <div
          style={{
            border: "2px solid #000",
            padding: "14px 16px",
            background: "#FFF",
          }}
        >
          <p style={{ fontSize: "15px", lineHeight: "1.6", marginBottom: "10px" }}>
            Apabila Anda menemukan kendala teknis, halaman yang tidak berfungsi sebagaimana
            mestinya, ketidaksesuaian pemenggalan atau definisi kata, maupun ingin menyampaikan
            masukan dan saran pengembangan, silakan laporkan langsung melalui surat elektronik
            (email) ke:
          </p>
          <p style={{ fontSize: "16px", fontWeight: 800 }}>
            Email Pelaporan &amp; Masukan:{" "}
            <a
              href="mailto:bint.rahmatullah@gmail.com?subject=Laporan%20Masalah%20/%20Masukan%20KBBI%20VI"
              className="tag-kelas"
              style={{ fontSize: "15px", padding: "4px 10px" }}
            >
              bint.rahmatullah@gmail.com
            </a>
          </p>
        </div>
      </section>
    </article>
  );
}
