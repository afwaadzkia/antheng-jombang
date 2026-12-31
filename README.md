# Antheng Jombang

**Xuki Team · SMK Telekomunikasi Darul Ulum · VibeIT 2026**

Sebelum berangkat ngopi, pengunjung bisa menjelajahi lima area Warkop Antheng Jombang, melihat menu, dan membagi perkiraan biaya bersama teman. Situs ini dibuat sebagai proyek kompetisi untuk UMKM.

![Denah 3D Antheng Jombang](src/assets/site/ringan/denah.webp)

## Kondisi tempat di situs publik

Di [Antheng Jombang](https://antheng.formatra.id/), pengunjung dapat melihat hasil pemeriksaan lima area. Pengelola masuk ke [panel staf](https://antheng.formatra.id/admin/) melalui HTTPS. Ketuk **Longgar**, **Ramai**, **Penuh**, atau **Tutup** untuk memperbarui satu area. Ketuk pilihan yang sama untuk memperbarui waktu setelah memeriksa kembali. Tanda silang membatalkan laporan.

Pembaruan muncul otomatis pada tab aktif, biasanya dalam beberapa detik. Waktu diperiksa oleh server dan ditampilkan dalam WIB. Setelah 10 menit tanpa pemeriksaan, area kembali berstatus **Belum dicek**. Status berasal dari laporan manual pengelola. Pengunjung tetap perlu mengonfirmasi tempat ke pengelola.

[Petunjuk pemasangan PHP dan MySQL](hosting/README.md) menjelaskan mode layanan lintas perangkat. Panduan statis dan simulasi dua tab tetap tersedia terpisah.

## Jalankan panduan statis di komputer

Gunakan Node.js 24 dan npm 11. Proyek ini memakai React, TypeScript, Vite, CSS, Three.js dan Leaflet. Tidak perlu akun, kunci API, atau server aplikasi.

```sh
git clone https://github.com/afwaadzkia/antheng-jombang.git
cd antheng-jombang
npm ci
npm run dev
```

Buka [halaman pengunjung](http://localhost:5180/). Di ponsel, es kopi dituang otomatis sekali saat beranda dibuka. Ketuk **Putar gelas** untuk memuat versi 3D yang bisa diputar. Jika pemutaran otomatis diblokir atau pengaturan kurangi gerakan aktif, gelas tampil sebagai gambar. **Cek kondisi 5 area** menampilkan suasana dan status setiap area. Dalam mode live, laporan staf berlaku 10 menit. Untuk melihat tempat, mulai dari **Tur 3D**, pilih satu titik di denah dan geser panorama untuk melihat sekeliling. Buka **Menu & patungan** untuk mencari hidangan, mencatat pilihan dan menghitung patungan. Peta interaktif di bagian lokasi membutuhkan internet.

## Mengapa tur di ponsel dimuat saat dipilih

Tim meminta tuangan es kopi berjalan saat halaman dibuka dan guliran tetap lancar di HP. Pengukuran dengan bantuan Codex menunjukkan bahwa versi awal ikut memuat model saat pengunjung hanya menggulir ke menu. Tim mempertahankan tuangan otomatis dan memisahkan pratinjau denah dari tur interaktif.

Logo tampil singkat saat beranda dibuka. Pada jaringan yang memadai, aplikasi mulai mengambil model terkompresi di latar belakang dan memakai hasil yang sama untuk denah serta jelajah. Jaringan 2G, 3G dan mode hemat data yang terdeteksi menunggu permintaan pengguna. Saat digulir, pratinjau denah cukup memakai gambar. Ketuk **Tur 3D** di beranda atau **Buka denah 3D** di pratinjau untuk memuat model. Perangkat dengan sedikit memori, empat inti atau kurang, atau penghemat data aktif memperoleh klip 219 KB dan bayangan lebih ringan. Foto panorama 360° asli tetap dipakai. Uji Chrome dengan layar sentuh virtual 390 × 844, empat inti yang dilaporkan dan RAM 2 GB memeriksa bahwa mesin 3D belum dijalankan saat denah dilewati. Hasil setiap perangkat fisik bisa berbeda.

## Coba demo dua tab

> **Simulasi · Tidak memesan tempat di warung**

Jalankan `npm run dev:panggung`. Gunakan dua tab pada profil peramban dan perangkat yang sama.

1. Buka [halaman pengunjung](http://localhost:5181/#area) dan [panel staf](http://localhost:5181/#pantau).
2. Ubah kondisi salah satu area di panel staf. Kembali ke tab pengunjung untuk melihat pembaruan.
3. Laporan berlaku sepuluh menit. Klik **Muat ulang skenario** untuk mengembalikan data contoh.

Skenario memakai IndexedDB lokal. BroadcastChannel hanya memberi tahu tab lain untuk membaca ulang data. Tidak ada pemantauan langsung, pemesanan meja atau sinkronisasi antarperangkat. Versi panduan statis tidak memuat panel staf dan menampilkan **Belum dicek** ketika tidak ada laporan.

## Uji dan bangun

| Perintah | Hasil |
| --- | --- |
| `npm test` | Uji navigasi, panorama, denah, kondisi area, menu dan tautan |
| `npm run build` | Pemeriksaan TypeScript, pembuatan situs pengunjung di `dist/` dan pemeriksaan berkas |
| `npm run preview` | Pratinjau pengunjung di [port 4180](http://localhost:4180/) |
| `npm run build:live` | Tampilan pengunjung dan panel staf di `dist-live/` untuk layanan PHP dan MySQL |
| `npm run build:panggung` | Demo terpisah di `dist-panggung/` |
| `npm run preview:panggung` | Demo dua tab di [port 4181](http://localhost:4181/) dan [panel staf](http://localhost:4181/#pantau) |

Untuk hosting statis gunakan keluaran `dist/`. Pertahankan berkas GLB asli dan versi gzip. Pengunjung dapat melihat gambar area ketika WebGL tidak tersedia.

Untuk cPanel dengan dukungan `mod_headers`, salin [aturan cache](hosting/cpanel-assets.htaccess) sebagai `assets/.htaccess` di dalam folder situs. Jika berkas itu sudah ada, gabungkan aturannya. Aset dengan hash di nama berkas dapat disimpan peramban selama setahun. Saat merilis perubahan, unggah aset baru lebih dulu dan `index.html` terakhir. Biarkan aset versi sebelumnya tersedia bagi pengunjung yang masih membuka halaman lama.

## Sumber dan batasan

Alamat dan harga merujuk pada [beranda](https://anthengwarkop.vercel.app/) dan [menu Antheng](https://anthengwarkop.vercel.app/menu.html). Harga adalah acuan. Profil di bagian Tentang mengacu pada [Antheng Tambak Beras](https://anthengwarkop.vercel.app/bantuan.html). Denah serta suasana warung merupakan ilustrasi untuk tur virtual. Konfirmasi harga dan kondisi aktual kepada pengelola.

Proyek menggunakan bantuan AI untuk penulisan dan pengujian kode, perancangan antarmuka, pengolahan adegan Blender dan ilustrasi makanan serta minuman. Tim menyesuaikan arah tangga, posisi kasir, pembagian area dan tampilan situs berdasarkan referensi yang dikumpulkan selama pengembangan.

Lihat [kredit model, material, ikon dan huruf](KREDIT.md).
