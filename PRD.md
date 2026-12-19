# Aplikasi Invoice dan Faktur

## Tujuan MVP

Membantu usaha barang dan jasa, konsultan pengawas, dan pelaksana konstruksi menyusun tagihan, memantau pembayaran, serta mencetak dokumen A4. Pengguna memilih templat sesuai transaksi.

| Templat | Data yang diperlukan | Hasil cetak |
| --- | --- | --- |
| Umum | Pelanggan serta daftar barang atau jasa | Invoice atau Faktur Penjualan, serta kwitansi |
| Konsultan Pengawas | Proyek, kontrak, periode atau termin, rincian Personel dan Non-Personel | Invoice Tagihan, kwitansi, dan lampiran biaya supervisi |
| Konstruksi | Proyek, kontrak, periode atau termin, volume dan harga satuan pekerjaan | Invoice Tagihan, kwitansi, dan lampiran rincian pekerjaan |

Pada templat Umum, pilihan judul **Invoice** atau **Faktur Penjualan** menggunakan nomor, rincian, dan riwayat transaksi yang sama. Penerbitan Faktur Pajak elektronik berada di luar cakupan MVP.

## Teknologi dan penyimpanan

| Kebutuhan | Teknologi |
| --- | --- |
| Pengembangan dan build | Vite |
| Antarmuka | React, TypeScript, Tailwind CSS |
| Unit test otomatis | Vitest melalui `npm test` |
| Penyimpanan lokal di peramban | `localStorage` |
| Pencadangan dan pemulihan | Ekspor dan impor berkas JSON |

Profil, pelanggan, katalog, proyek, dan riwayat tagihan tetap tersedia setelah halaman dimuat ulang di peramban yang sama. Ekspor mencakup seluruh data tersebut, termasuk logo, templat yang dipilih, dan item tagihan. Saat impor, aplikasi memeriksa struktur data sesuai templat sebelum menyimpan. Jika berkas tidak valid, data yang sudah ada tetap utuh.

## Kebutuhan fungsional

### 1. Profil usaha

- Nama usaha atau PT/CV, alamat, dan NPWP jika tersedia.
- Unggah logo untuk kop surat.
- Rekening bank yang memuat nama bank, nomor rekening, dan nama pemilik rekening.
- Nama dan jabatan penanda tangan default.

### 2. Pelanggan dan katalog barang atau jasa

- Simpan nama, alamat, kontak, dan NPWP pelanggan jika tersedia.
- Simpan nama barang atau jasa, jenis, satuan, dan harga satuan di katalog.
- Untuk tagihan umum, pilih pelanggan dan salin item katalog atau isi baris secara manual. Data proyek, kontrak, dan termin tidak diperlukan.
- Perubahan harga katalog tidak mengubah harga yang telah disalin ke tagihan.

### 3. Master proyek dan kontrak

- Nama paket pekerjaan dan lokasi proyek.
- Identitas klien, PPK, atau pemilik pekerjaan (Owner).
- Nomor dan tanggal kontrak atau SPK serta nilai kontrak.
- Untuk Konsultan Pengawas, siapkan daftar item bawaan Personel dan Non-Personel. Untuk Konstruksi, siapkan daftar pekerjaan, satuan, dan harga satuan.

Saat membuat invoice, pengguna memperoleh salinan item bawaan proyek. Perubahan item pada invoice hanya berlaku untuk tagihan tersebut.

### 4. Editor tagihan

**Identitas tagihan**

- Profil penerbit, pelanggan atau proyek sesuai templat, nomor invoice atau faktur, dan nomor kwitansi saat diperlukan.
- Tanggal invoice dan tanggal jatuh tempo.
- Kedua templat proyek mendukung Bulanan/MC atau Termin Progres, beserta periode atau nomor termin dan nomor BAPP/BAST opsional.

**Umum — Barang dan jasa**

Setiap baris memuat jenis (Barang atau Jasa), uraian, kuantitas desimal, satuan, harga satuan, dan jumlah biaya. Barang dan jasa dapat digabung pada satu tagihan. Diskon opsional berupa nominal Rupiah untuk seluruh tagihan.

**Konstruksi — Rincian pekerjaan**

Setiap baris memuat uraian pekerjaan, volume periode ini, satuan, harga satuan kontrak, dan jumlah biaya. Masukkan volume yang ditagih pada periode berjalan agar volume dari periode sebelumnya tidak tertagih ulang.

**Konsultan Pengawas — Rincian supervisi**

**Tabel 1 — Biaya Langsung Personel**

| Jabatan | Nama | Jumlah Orang | Volume OB | Billing Rate | Jumlah Biaya |
| --- | --- | --- | --- | --- | --- |
| Jabatan dalam tim | Nama personel | Bilangan bulat | Orang-bulan, boleh desimal | Rupiah per OB | Hasil perhitungan |

**Tabel 2 — Biaya Langsung Non-Personel**

| Uraian | Volume | Satuan | Harga Satuan | Jumlah Biaya |
| --- | --- | --- | --- | --- |
| Nama item biaya | Boleh desimal | Satuan item | Rupiah per satuan | Hasil perhitungan |

Pada setiap templat, pengguna dapat menambah, mengubah, dan menghapus baris. Setiap perubahan memperbarui jumlah biaya dan ringkasan tagihan.

**Ringkasan tagihan**

- Subtotal seluruh baris. Templat Konsultan Pengawas juga menampilkan subtotal Personel dan Non-Personel secara terpisah.
- Dasar Pengenaan Pajak (DPP).
- Uang muka opsional pada semua templat. Retensi opsional pada kedua templat proyek.
- Tarif PPN yang dapat diubah dengan nilai awal 11% serta nominal PPN.
- Total Bruto beserta terbilang otomatis dalam Bahasa Indonesia baku.
- Pada templat Konsultan Pengawas, sakelar menampilkan atau menyembunyikan estimasi PPh Final Jasa Konsultansi Konstruksi. Tarif dapat diubah, misalnya 3,5%. Catatan ini bersifat informatif dan tidak mengubah Total Bruto.

### 5. Dokumen cetak A4

Dokumen sesuai templat dapat dicetak atau disimpan sebagai PDF melalui dialog cetak peramban.

| Dokumen | Isi utama |
| --- | --- |
| Invoice atau Faktur Penjualan | Kop usaha, pelanggan, identitas tagihan, barang dan jasa, diskon, pajak, total, terbilang, rekening, dan penanda tangan |
| Lembar Invoice Tagihan proyek | Kop perusahaan, penerima, identitas tagihan dan kontrak, periode atau termin, ringkasan tagihan, terbilang, rekening, dan penanda tangan |
| Lembar Kwitansi Resmi | Nomor kwitansi, pihak pembayar, nominal dan terbilang, uraian pembayaran, tanggal, dan penanda tangan |
| Lembar Lampiran Rincian Personel & Non-Personel | Identitas proyek dan invoice, kedua tabel biaya, subtotal masing-masing, dan subtotal gabungan |
| Lampiran Rincian Pekerjaan | Identitas proyek dan invoice, volume periode berjalan, harga satuan, jumlah per pekerjaan, dan subtotal |

Gunakan ukuran A4 (210 × 297 mm) dan aturan `@media print`. Setiap dokumen dimulai pada halaman baru bila dicetak bersama. Tabel panjang dapat berlanjut ke halaman berikutnya tanpa memotong isi baris. Tombol, navigasi, dan kontrol editor tidak muncul pada hasil cetak.

### 6. Dasbor dan riwayat tagihan

- Dasbor merangkum tagihan terkirim dan lunas. Draf tidak dihitung sebagai piutang.
- Riwayat dapat disaring menurut pelanggan, proyek, templat, dan status. Tampilkan nomor, tanggal, periode atau termin jika ada, nominal, dan status setiap tagihan.
- Pengguna dapat mengubah status menjadi **Draft**, **Terkirim**, atau **Lunas**.
- Tombol **Duplikasi** menyalin rincian ke Draft baru. Untuk proyek, gunakan bulan atau termin berikutnya. Nomor tagihan, nomor kwitansi, tanggal, dan referensi berita acara dapat diperbarui tanpa mengubah tagihan asal.

## Aturan perhitungan

Tarif pada editor merupakan parameter yang dapat disesuaikan pengguna. Semua templat memakai aturan pembulatan yang sama.

| Komponen | Perhitungan |
| --- | --- |
| Barang atau jasa | Kuantitas × harga satuan |
| Pekerjaan konstruksi | Volume yang ditagih periode ini × harga satuan kontrak |
| Biaya per baris Personel | Jumlah orang × volume OB per orang × billing rate |
| Biaya per baris Non-Personel | Volume × harga satuan |
| Subtotal | Jumlah biaya semua baris pada templat yang dipilih |
| DPP Umum | Subtotal − diskon nominal. Nilai diskon antara nol dan subtotal. |
| DPP proyek | Subtotal sebelum uang muka dan retensi |
| PPN | DPP × tarif PPN |
| Total Bruto | DPP + PPN |
| Nilai setelah potongan | Total Bruto − nominal uang muka − nominal retensi. Potongan yang tidak aktif bernilai nol. |
| Estimasi PPh Final | DPP × tarif PPh pada templat Konsultan Pengawas saat catatan aktif |
| Terbilang | Konversi Total Bruto dalam Rupiah |

Gunakan aritmetika eksak untuk volume dan tarif desimal. Bulatkan biaya setiap baris dan nominal masing-masing pajak ke Rupiah terdekat, dengan pecahan Rp0,50 dibulatkan ke atas. Jumlahkan biaya baris yang sudah dibulatkan agar subtotal sama dengan penjumlahan rincian yang tercetak.

**Contoh uji umum**

Dua barang seharga Rp150.000 per unit dan jasa 1,5 jam seharga Rp100.000 per jam menghasilkan subtotal Rp450.000. Diskon Rp50.000 menghasilkan DPP Rp400.000. Dengan PPN 11%, Total Bruto Rp444.000. Setelah uang muka Rp100.000, sisa tagihan Rp344.000.

**Contoh uji konstruksi**

Volume pekerjaan periode ini 12,5 m² dengan harga Rp80.000 per m² menghasilkan subtotal Rp1.000.000. Dengan PPN 11%, Total Bruto Rp1.110.000. Setelah retensi Rp50.000, sisa tagihan Rp1.060.000.

**Contoh uji konsultan pengawas**

Biaya Personel untuk 2 orang × 0,75 OB × Rp4.000.000 adalah Rp6.000.000. Biaya Non-Personel untuk 2 unit × Rp250.000 adalah Rp500.000. Dengan DPP Rp6.500.000 dan PPN 11% sebesar Rp715.000, Total Bruto menjadi **Rp7.215.000**. Terbilangnya adalah **tujuh juta dua ratus lima belas ribu rupiah**. Jika catatan PPh diaktifkan dengan tarif 3,5%, estimasinya Rp227.500.

## Kriteria penerimaan MVP

- Pengguna dapat membuat tagihan umum untuk pelanggan tanpa proyek. Mengganti judul Invoice menjadi Faktur Penjualan mempertahankan nomor dan total tagihan.
- Pengguna dapat membuat invoice Bulanan/MC atau Termin Progres dari item bawaan proyek supervisi atau konstruksi.
- Unit test `npm test` menghasilkan **PASS** untuk ketiga templat, volume desimal, pembulatan Rupiah, diskon, pajak, potongan, total, dan terbilang.
- Nilai yang sama pada editor, invoice, kwitansi, dan lampiran selalu konsisten. Perubahan tarif dan status catatan PPh tercermin pada dokumen yang relevan.
- Semua dokumen sesuai templat dapat dicetak atau disimpan sebagai PDF ukuran A4 tanpa kontrol antarmuka atau isi yang terpotong.
- Riwayat dapat ditelusuri per pelanggan dan per proyek. Duplikasi menghasilkan Draft baru dan mempertahankan isi serta status tagihan asal.
- Data bertahan setelah halaman dimuat ulang dan dapat dipulihkan dari cadangan JSON. Impor berkas yang tidak valid tidak merusak data tersimpan.
