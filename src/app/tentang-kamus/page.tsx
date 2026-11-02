import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Tentang Kamus Ini — Pengertian, Rujukan Resmi & Fitur",
  description:
    "Pengertian Kamus Besar Bahasa Indonesia (KBBI), informasi kamus daring resmi Kemendikdasmen, daftar fitur unggulan kamus ini, serta kontak pelaporan masalah.",
  path: "/tentang-kamus",
});

export default function TentangKamusPage() {
  return (
    <article>
      <SearchBox />
      <Breadcrumbs items={[{ name: "Beranda", href: "/" }, { name: "Tentang Kamus" }]} />

      <h1 className="baku-banner" style={{ borderWidth: "2px" }}>
        TENTANG KAMUS INI &middot; KBBI EDISI KEENAM
      </h1>

      <section className="section-block" style={{ borderTop: "none", paddingTop: 0, marginTop: 0 }}>
        <h2 style={{ fontSize: "26px", fontWeight: 900, marginBottom: "10px" }}>
          1. Pengertian Kamus Besar Bahasa Indonesia (KBBI)
        </h2>
        <p style={{ fontSize: "16px", lineHeight: "1.7", marginBottom: "12px" }}>
          <strong>Kamus Besar Bahasa Indonesia (KBBI)</strong> adalah kamus ekabahasa resmi bahasa
          Indonesia yang menjadi rujukan tertinggi dan tolok ukur utama bagi penulisan kata baku,
          pemenggalan suku kata, pelafalan, kelas kata, etimologi, serta makna leksikal maupun
          idiomatis dalam bahasa Indonesia. Sejak pertama kali diterbitkan pada tahun 1988, KBBI
          terus diperbarui mengikuti perkembangan kosakata masyarakat, ilmu pengetahuan, teknologi,
          serta penyerapan istilah daerah dan bahasa asing hingga mencapai{" "}
          <strong>Edisi Keenam (KBBI VI)</strong> yang memuat lebih dari{" "}
          <strong>194.000 entri</strong>.
        </p>
        <p style={{ fontSize: "15px", lineHeight: "1.6", marginBottom: "12px" }}>
          <strong>Catatan afiliasi:</strong> Situs ini adalah cermin kamus independen yang
          menampilkan data KBBI VI. Situs ini <strong>bukan</strong> layanan resmi dan tidak
          berafiliasi dengan Badan Pengembangan dan Pembinaan Bahasa maupun Kemendikdasmen.
          Untuk rujukan resmi, gunakan situs pemerintah yang ditautkan di bawah.
        </p>
      </section>

      <section className="section-block">
        <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "10px" }}>
          2. Kamus Daring Resmi Kemendikdasmen
        </h2>
        <p style={{ fontSize: "16px", lineHeight: "1.7", marginBottom: "12px" }}>
          Kamus Besar Bahasa Indonesia disusun, dibina, dan dimutakhirkan secara resmi oleh{" "}
          <strong>
            Badan Pengembangan dan Pembinaan Bahasa, Kementerian Pendidikan Dasar dan Menengah
            Republik Indonesia (Kemendikdasmen)
          </strong>
          . Kamus daring resmi pemerintah dapat diakses melalui tautan berikut:
        </p>
        <div
          style={{
            border: "1px solid var(--border-soft)",
            borderRadius: "10px",
            padding: "14px 16px",
            marginBottom: "12px",
            background: "var(--bg-card)",
          }}
        >
          <strong>Situs Resmi KBBI Pemerintah (Kemendikdasmen):</strong>{" "}
          <a
            href="https://kbbi.kemendikdasmen.go.id"
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontWeight: 800 }}
          >
            https://kbbi.kemendikdasmen.go.id &nearr;
          </a>
        </div>
        <p style={{ fontSize: "15px", lineHeight: "1.6" }}>
          Aplikasi web ini adalah antarmuka pencarian dan penjelajahan bahasa Indonesia yang cepat,
          tanpa iklan, serta memudahkan penelusuran relasi morfologi dan rima.
        </p>
      </section>

      <section className="section-block">
        <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "10px" }}>
          3. Fitur Unggulan yang Dimiliki Kamus Ini
        </h2>
        <div style={{ display: "grid", gap: "12px", marginTop: "8px" }}>
          <div style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "14px 16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "4px" }}>
              A. Pencarian Instan &amp; Koreksi Salah Ketik Otomatis
            </h3>
            <p style={{ fontSize: "14px" }}>
              Pencarian instan dengan koreksi ejaan otomatis. Salah ketik seperti{" "}
              <a href="/intgritas">intgritas</a> akan diarahkan ke{" "}
              <a href="/integritas">integritas</a>.
            </p>
          </div>

          <div style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "14px 16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "4px" }}>
              B. Keterbacaan Tinggi: Penanda Kelas Kata &amp; Singkatan Terbuka
            </h3>
            <p style={{ fontSize: "14px" }}>
              Singkatan dalam KBBI yang sering membingungkan pembaca umum (seperti{" "}
              <code>yg</code>, <code>dng</code>, <code>dl</code>, <code>tt</code>, <code>dr</code>,{" "}
              <code>msl</code>) diperluas secara otomatis menjadi kata utuh, dan label kelas kata
              ditampilkan tegas agar setiap butir definisi (termasuk lema homograf seperti{" "}
              <a href="/aba">aba</a>) mudah dipindai.
            </p>
          </div>

          <div style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "14px 16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "4px" }}>
              C. Kata Baku vs. Tidak Baku
            </h3>
            <p style={{ fontSize: "14px" }}>
              Mencari bentuk tidak baku seperti <a href="/apotik">apotik</a>,{" "}
              <a href="/analisa">analisa</a>, atau <a href="/praktek">praktek</a> akan langsung
              menampilkan definisi kata bakunya (<a href="/apotek">apotek</a>,{" "}
              <a href="/analisis">analisis</a>, <a href="/praktik">praktik</a>), lengkap dengan
              halaman perbandingan.
            </p>
          </div>

          <div style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "14px 16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "4px" }}>
              D. Pohon Morfologi, Ensiklopedia Imbuhan Lengkap &amp; Pencari Rima Sajak
            </h3>
            <p style={{ fontSize: "14px" }}>
              Setiap lema terhubung dengan Kata Dasar, Kata Turunan Berimbuhan, Gabungan Kata/Frasa
              Majemuk, Peribahasa, dan Kiasan. Dilengkapi pula dengan{" "}
              <a href="/imbuhan">Ensiklopedia Kaidah Imbuhan Bahasa Indonesia</a>,{" "}
              <a href="/rima">Pencari Rima Suku Kata Akhir</a>,{" "}
              <a href="/bidang">Direktori Bidang Keilmuan</a>, dan{" "}
              <a href="/kelas">Indeks Kelas Kata</a>.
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
            border: "1px solid var(--border-soft)",
            borderRadius: "10px",
            padding: "14px 16px",
            background: "var(--bg-card)",
          }}
        >
          <p style={{ fontSize: "15px", lineHeight: "1.6", marginBottom: "10px" }}>
            Apabila Anda menemukan kendala saat menggunakan situs, halaman yang tidak berfungsi
            sebagaimana mestinya, ketidaksesuaian pemenggalan atau definisi kata, maupun ingin
            menyampaikan masukan dan saran pengembangan, silakan laporkan melalui surat elektronik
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
