# Iseeyou Journal

Jurnal kerja pribadi berbahasa Indonesia. Tulis beberapa catatan pada satu tanggal, cari istilah lintas proyek, buat tugas dari baris terpilih, lalu susun rekap dan ekspor Excel. Layar lebar memakai panel samping dan dua kolom. Layar sentuh memakai navigasi mengambang, pemilih minggu yang bisa digeser, dan panel dari bawah.

## Demo lokal

Gunakan Node.js 26 dan npm. Jalankan `npm ci` lalu `npm run dev`. Buka [demo lokal](http://127.0.0.1:4379). Demo memakai database sementara yang kosong. Gunakan data contoh saja. Browser dapat menyimpan salinan data demo di IndexedDB.

## Verifikasi

- `npm test` menguji tanggal, penelusuran teks, penyamaran, cadangan dan ekspor Excel.
- `npm run test:cloud` menguji izin tabel di PostgreSQL lokal, sesi dan konflik pembaruan.
- `npm run build:cloud` menghasilkan paket Vercel dalam folder `.cloud`, dengan antarmuka statis dan fungsi server.

## Konfigurasi produksi

Deploy hanya folder hasil build cloud. Aplikasi produksi memerlukan tabel dari `cloud/schema.sql`, fungsi Supabase `journal-gateway` dari `cloud/edge.ts` dengan verifikasi JWT aktif dan sidik kunci khusus server, serta inisialisasi data oleh pemilik. Nilai rahasia harus dipasang secara terpisah di lingkungan server. Jangan menyimpan data jurnal, cadangan, kredensial atau berkas konfigurasi pribadi di Git.

Repositori ini hanya berisi kode sumber dan aset visual. Demo tidak memberikan akses ke jurnal produksi.
