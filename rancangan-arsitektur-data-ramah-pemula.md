# StillProblem — Rancangan Arsitektur Data & Tampilan Ramah Pemula

Dibuat 13 Desember 2026 untuk dinilai Joko. **Belum diterapkan ke situs live.**
Contoh tampilannya: `mockup-ramah-pemula.html` di folder ini (buka di browser, tidak perlu internet selain font).

Kondisi sekarang: satu file `data/problems.json`, 40 masalah, 23 negara.
Solusi teks, layanan yang sudah ada, sumber berita, dan ide bisnis semuanya
menempel di dalam tiap masalah. Untuk 40 entri itu enak. Untuk ribuan entri
hasil pendataan 100/hari, cara itu pecah: satu layanan yang sama (mis.
FixMyStreet) ditulis ulang di banyak masalah, ejaan negara/kategori bisa
bercabang, dan tidak ada cara rapi menjawab "layanan ini menyelesaikan
masalah apa saja, di negara mana saja".

Prinsip rancangan ini: **sederhana di depan, rapi di belakang.**
Pengunjung hanya melihat tiga pintu. Di belakang, data dipecah jadi entitas
kecil yang saling menunjuk dengan id, bukan menyalin teks.

---

## 1. Struktur data

### 1.1 Entitas (masing-masing satu file JSON)

| File | Isi | Contoh |
|---|---|---|
| `data/countries.json` | Daftar negara resmi | `id: "ID"`, nama "Indonesia" |
| `data/categories.json` | Kategori + sub-kategori resmi | `id: "transport"`, sub: `congestion` |
| `data/problems.json` | Masalah saja | "Macet tiap hari di Jakarta" |
| `data/services.json` | Layanan/SaaS/pemerintah/komunitas yang sudah ada | BinCheck AU, PIHPS, FixMyStreet |
| `data/solutions.json` | Usulan solusi teks dari warga | "Kartu kulkas per suburb…" |
| `data/sources.json` | Sumber berita terverifikasi | outlet, judul, tanggal, tautan, tier |
| `data/opportunities.json` | Peluang bisnis per masalah | celah, pelanggan, cara monetisasi |
| `data/links.json` | Hubungan antar entitas | masalah↔layanan, masalah↔masalah negara lain |

Kenapa dipecah: satu layanan cukup ditulis **sekali**. FixMyStreet yang
menyelesaikan lampu jalan di Meksiko dan drainase di Bangladesh cukup satu
baris di `services.json`, lalu dua baris hubungan di `links.json`. Kalau
tautannya berubah, cukup betulkan di satu tempat.

### 1.2 Skema sederhana tiap entitas

```jsonc
// problems.json — satu masalah
{
  "id": "prb-id-transport-congestion-001",
  "title": "Traffic jam every day — is there a faster way across town?",
  "country": "ID",                    // kode negara, bukan teks bebas
  "place_note": "Jakarta, main corridors",  // kota/kawasan cukup di sini (stay small)
  "category": "transport",
  "subcategory": "congestion",
  "who": "Commuters, ojol riders, bus passengers",
  "frequency": "Every weekday, morning and evening",
  "gap": "Buses sit in the same jam as cars…",
  "status": "open",                   // open | partially-solved | solved
  "votes": 0,
  "source_ids": ["src-antara-2026-12-01-xxx"],
  "created": "2026-12-12",
  "updated": "2026-12-12"
}

// services.json — layanan yang sudah ada
{
  "id": "svc-bincheck-au",
  "name": "BinCheck AU",
  "url": "https://dwijokosusilo777-ai.github.io/bincheck-au/",
  "handler": "community",             // government | private | community
  "home_country": "AU",
  "coverage_note": "88 councils, Australia",
  "checked": "2026-12-12",            // tanggal tautan terakhir dicek hidup
  "status": "proven"                  // proven | proposed | dead
}

// links.json — hubungan, ini jantung petanya
[
  { "type": "service-solves-problem",
    "service": "svc-london-congestion-charge",
    "problem": "prb-gb-transport-congestion-001",
    "note": "Proven in London since 2003" },

  { "type": "problem-copy-from",      // masalah ini bisa meniru negara lain
    "problem": "prb-id-transport-congestion-001",
    "copy_from_problem": "prb-gb-transport-congestion-001",
    "note": "Charge to drive into the centre at peak hour" },

  { "type": "problem-gap-in",         // layanan ada di negara A, masalahnya
    "service": "svc-fixmystreet",     // nyata di negara B, belum ada di B
    "problem_country": "MX",
    "note": "No verified equivalent mapped in Mexico yet" }
]
```

Tiga jenis hubungan itu yang menjawab pertanyaan bisnisnya:
**sudah ada yang menyelesaikan** (`service-solves-problem`),
**bisa ditiru dari negara lain** (`problem-copy-from`), dan
**celah: ada layanannya di sana, masalahnya di sini, belum ada di sini**
(`problem-gap-in`). Jenis ketiga lahir otomatis dari pendataan 100/hari.

### 1.3 Aturan id dan penamaan

- Id huruf kecil, pakai tanda hubung, **tidak pernah berubah** setelah terbit
  (tautan dari luar tidak boleh putus).
- Masalah: `prb-<kode negara>-<kategori>-<sub>-<nomor 3 digit>`,
  contoh `prb-id-waste-which-bin-001`. Nomor urut per kombinasi, tidak dipakai ulang.
- Layanan: `svc-<nama-slug>`, contoh `svc-pihps-bank-indonesia`.
  Kalau nama sama di dua negara: tambah kode negara, `svc-fixmystreet-gb`.
- Sumber berita: `src-<outlet-slug>-<tanggal>-<kata kunci>`.
- Negara pakai kode ISO 2 huruf (`ID`, `AU`, `GB`) dari `countries.json`;
  nama tampilannya satu ejaan resmi. Kategori/sub dari `categories.json` saja —
  tidak boleh mengarang ejaan baru di entri, usulkan dulu (aturan yang sudah jalan).
- Judul masalah ditulis sebagai keluhan warga sehari-hari, bukan istilah teknis:
  "Antre semalaman buat satu dokumen", bukan "Inefisiensi layanan administrasi".

### 1.4 Mencegah duplikat saat 100 entri/hari masuk

Pendataan harian masuk ke **antrean dulu**, bukan langsung ke data resmi:
`data/inbox/YYYY-MM-DD.json`. AI menyaring, Joko mengesahkan sebulan sekali
(aturan stay small tetap: maksimal 100 ditinjau/bulan yang tampil).

Saringan otomatis sebelum masuk antrean tinjauan:

1. **Tautan sama = layanan sama.** Normalisasi URL (buang `www.`, garis miring
   akhir, parameter pelacak) lalu cocokkan dengan `services.json`. Sama → gabung,
   jangan buat baris baru.
2. **Nama mirip = calon duplikat.** Nama layanan/masalah dinormalisasi
   (huruf kecil, buang tanda baca) dan dibandingkan; kemiripan tinggi ditandai
   "mungkin duplikat" untuk diputuskan moderator, tidak digabung otomatis.
3. **Kunci masalah:** kombinasi `negara + kategori + sub-kategori + kata kunci judul`.
   Masalah baru dengan kunci sama seperti yang sudah ada → ditandai sebagai
   "juga dirasakan di…" (menambah bukti), bukan kartu baru.
4. **Sumber berita sama = bukti tambahan**, bukan masalah baru: tautan berita
   yang sudah ada di `sources.json` menempel ke masalah lama.
5. **Wajib lolos cek bentuk:** negara/kategori harus ada di daftar resmi,
   tautan layanan harus hidup saat dicek, masalah harus punya sumber berita
   terverifikasi. Yang gagal masuk daftar tolak dengan alasannya, bukan hilang diam-diam.

Hasil moderasi bulanan diumumkan seperti sekarang: berapa masuk, lolos,
ditolak dan kenapa. Duplikat yang digabung dihitung sebagai "digabung",
bukan ditolak — itu bukti masalahnya dirasakan banyak orang.

### 1.5 Tumbuh ke ribuan entri tanpa backend

- File JSON per entitas tetap ringan: 5.000 masalah ≈ beberapa MB teks.
  Situs statis memuatnya sekali, pencarian/filter jalan di browser pengunjung.
- Halaman per negara/kategori/masalah dihasilkan dari data yang sama saat
  build (untuk SEO), bukan ditulis tangan.
- Kalau nanti melewati ±20.000 entri atau butuh akun pengguna, barulah
  backend dipertimbangkan — sesuai rencana backend yang sudah ada.
  Struktur id di atas pindah ke database tanpa berubah bentuk.

---

## 2. Tampilan ramah pemula

Masalah tampilan sekarang: pengunjung pertama disambut 7 filter, dua kotak
aturan panjang, dan formulir — sebelum melihat satu pun masalah. Untuk pemula
itu terasa seperti formulir pemerintah. Rancangan barunya membalik urutan:
**lihat dulu, paham dulu, baru ikut serta.**

### 2.1 Aturan 5 detik

Dalam 5 detik pertama pengunjung harus bisa menjawab tiga hal:
ini papan apa, untuk siapa, dan saya klik apa. Karena itu layar pertama
hanya berisi: nama papan, satu kalimat sederhana, dan **tiga pintu besar**.

### 2.2 Tiga pintu (bahasa sehari-hari, tanpa istilah teknis)

1. **"Masalah di negaraku"** — pilih negara (bendera + nama), lihat masalahnya.
   Untuk warga.
2. **"Sudah ada yang menyelesaikan"** — layanan pemerintah/swasta/komunitas
   yang terbukti jalan, per negara. Untuk yang mencari contoh.
3. **"Belum ada yang menggarap"** — masalah tanpa layanan terpetakan =
   peluang bisnis. Untuk pebisnis. Ini pintu yang menjual.

Di bawahnya satu baris kepercayaan, pendek: "Setiap masalah bersumber dari
berita terverifikasi. Open source. Dikelola kecil-kecilan, moderasi sebulan sekali."
Aturan lengkap pindah ke halaman "Cara papan ini bekerja", tidak menghadang di depan.

### 2.3 Kartu masalah versi pemula

Satu kartu menjawab empat pertanyaan dalam urutan baca alami:

1. **Apa masalahnya?** Judul keluhan + negara/kota.
2. **Siapa yang merasakan?** Satu baris.
3. **Sudah ada solusinya?** Lencana besar yang jujur:
   hijau "Sudah ada: [nama layanan]" atau merah "Belum ada yang menggarap".
4. **Bisa ditiru dari mana?** "Di London masalah ini diatasi dengan…" bila ada.

Detail (sumber berita, celah, ide bisnis, vote, formulir usul) terbuka
saat kartu diklik — tidak semua ditumpahkan di muka kartu.

### 2.4 Prinsip yang dijaga

- **Desain papan pengumuman tetap**: kertas krem bertitik, masthead Archivo Black,
  selotip kuning, stempel merah, kartu sedikit miring. Itu identitas pilihan Joko,
  bukan diganti gaya generik.
- **Satu filter utama: negara.** Kategori jadi chip sederhana di bawah pintu,
  bukan tujuh dropdown. Pencarian tetap ada, kecil, di atas papan.
- **Bahasa sehari-hari**: "Belum ada yang menggarap", bukan "supply gap";
  "Sudah ada yang menyelesaikan", bukan "existing solutions mapped".
  Istilah bisnis tetap boleh muncul di dalam detail kartu untuk pebisnis.
- **Tombol ikut serta di bawah, bukan di atas**: "Punya masalah di jalanmu?
  Tempel di papan" dan "Tahu layanan yang menyelesaikan ini?" — setelah
  pengunjung paham papannya.
- **Ponsel dulu**: tiga pintu bertumpuk besar, kartu satu kolom, target sentuh besar.

---

## 3. Urutan penerapan yang disarankan (setelah Joko menilai contoh)

1. Joko menilai `mockup-ramah-pemula.html` — pintu, bahasa, kartu.
2. Pecah `problems.json` jadi entitas di atas dengan skrip migrasi sekali jalan;
   id lama `p01…p40` dipertahankan sebagai alias agar tautan lama tidak putus.
3. Terapkan tampilan baru ke `index.html` (graf tetap, bahasanya disamakan).
4. Pendataan harian 100/hari mulai menulis ke `data/inbox/` dengan saringan duplikat.
5. Moderasi 1 Januari 2027: angkatan pertama dari antrean baru diumumkan.
