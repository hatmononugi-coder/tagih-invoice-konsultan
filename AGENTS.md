# Aturan tetap proyek Invoice dan Faktur

Aturan ini berlaku untuk seluruh pekerjaan di repositori ini, termasuk templat Umum, Konsultan Pengawas, dan Konstruksi.

## 1. Komunikasi dan rencana kerja

- Selalu berkomunikasi dengan pengguna dalam Bahasa Indonesia.
- Sebelum menjalankan perintah terminal atau menulis kode, sampaikan rencana kerja singkat dalam Bahasa Indonesia.

## 2. Presisi Rupiah dan pengujian

- Semua perhitungan uang wajib presisi hingga satu Rupiah dan bebas dari galat floating-point.
- Gunakan aritmetika bilangan bulat berskala atau desimal eksak untuk nominal, volume, dan persentase. Lakukan pembulatan hanya pada tahap yang disepakati dalam `PRD.md`.
- Setiap perhitungan finansial wajib memiliki unit test otomatis dengan hasil yang diharapkan secara eksplisit. Sertakan kasus volume desimal, persentase, potongan, pembulatan, dan terbilang.
- Jalankan `npm test` setelah membuat atau mengubah logika perhitungan. Laporkan hasil **PASS** atau **FAIL** sesuai keluaran pengujian. Jika pengujian belum dapat dijalankan, jelaskan kendalanya.

## 3. Pemisahan logika dan antarmuka

- Tempatkan rumus biaya, pajak, potongan, pembulatan, dan total di `src/utils/billing.ts`.
- Tempatkan konversi nominal Rupiah menjadi terbilang Bahasa Indonesia di `src/utils/terbilang.ts`.
- Jaga kedua modul agar dapat diuji tanpa React atau DOM. Komponen editor dan cetak wajib memakai hasil dari modul yang sama. Jangan menyalin rumus ke komponen UI.

## 4. Tampilan cetak

- Gunakan `@page` untuk ukuran kertas A4 (210 × 297 mm) dan `@media print` untuk tata letak cetak.
- Sembunyikan tombol, navigasi, dan kontrol editor saat mencetak atau menyimpan sebagai PDF.
- Periksa pratinjau cetak invoice atau faktur penjualan, kwitansi, dan lampiran proyek. Pastikan teks, tabel, nominal, serta area tanda tangan tidak terpotong.
