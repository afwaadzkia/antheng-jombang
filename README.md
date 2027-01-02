# Antheng Jombang

[![Uji Antheng](https://github.com/afwaadzkia/antheng-jombang/actions/workflows/ci.yml/badge.svg?branch=lomba)](https://github.com/afwaadzkia/antheng-jombang/actions/workflows/ci.yml)

**Lagi ramai? Cek sebelum berangkat.** Sudah janjian ngopi berempat, tapi baru tahu tempatnya penuh saat tiba? Di Antheng, pelanggan bisa melihat laporan staf untuk lima area dan memilih tempat cadangan sebelum berangkat.

[**Situs**](https://antheng.formatra.id/) · [Cek kondisi](https://antheng.formatra.id/#kondisi) · [Denah 3D](https://antheng.formatra.id/#jelajah/denah) · [Proses VibeCoding](docs/VIBECODING.md) · [Video](https://youtu.be/H8XcpkH1pvg) · [Versi saat tenggat](https://github.com/afwaadzkia/antheng-jombang/tree/2ba9192769f171672ef3138cb5374c171dec86b9)

[![Beranda Antheng Jombang dengan ringkasan kondisi lima area sebelum berangkat](docs/tampilan/sampul.jpg)](https://antheng.formatra.id/)

Landing page Warkop Antheng di Sengon, Jombang. Karya **Xuki Team** dari SMK Telekomunikasi Darul Ulum untuk **VibeIT 2026**. Halaman ini mencakup pengembangan setelah tenggat.

## Kalau halaman penuh, pindah ke mana?

Staf bisa memperbarui kondisi tiap area dari HP. Misalnya, saat halaman tengah penuh, empat teman yang ingin duduk bersama bisa mencari pilihan lain.

1. **[Cek kondisi](https://antheng.formatra.id/#kondisi)** langsung dari beranda, tanpa membuka denah 3D. Laporan staf berlaku **10 menit**. Tanpa laporan aktif, beranda menampilkan **Belum dicek** dan pintasan **Tanya tempat**.
2. **[Lihat selasar](https://antheng.formatra.id/#jelajah/selasar)** jika halaman penuh dan staf melaporkan selasar longgar. Jelajah 3D memperlihatkan letak dan suasana ruang. Figur pengunjung dan antrean hanya ilustrasi.
3. **[Bagikan rencana](https://antheng.formatra.id/#ngopi/v3/selasar/4/20000/campur/es-kopsu-es-kopsu-antheng~2~3.unjukan-es-dawet-antheng~2~c.cemilan-mendoan~2)** ke grup. Teman bisa mengganti area tanpa kehilangan pilihan menu. Saat tautan dibuka, aplikasi membaca ulang kondisi tempat.

<p align="center">
  <img src="docs/tampilan/area.jpg" width="32%" alt="Lima laporan dengan waktu pemeriksaan dan pilihan Ruang dalam">
  <img src="docs/tampilan/jelajah.jpg" width="32%" alt="Jelajah 3D di selasar dengan status Belum dicek">
  <img src="docs/tampilan/patungan.jpg" width="32%" alt="Dua orang melewati bujet meski sisa grup Rp2.000">
</p>

Gambar di atas diambil saat pengujian. [Laporan terbaru](https://antheng.formatra.id/#kondisi) bisa berubah selama perjalanan. Memilih area tidak memesan meja atau menjamin kursi tersedia.

## Cukupkah Rp20.000 per orang?

[Coba rencana untuk empat teman](https://antheng.formatra.id/#ngopi/v1/halaman/4/20000/campur/0). Dua orang mau es kopi susu, dua lainnya memilih es dawet. Tambahkan dua porsi mendoan untuk dimakan bersama.

| Pilihan | Jumlah | Subtotal |
| --- | ---: | ---: |
| Es Kopsu Antheng | 2 × Rp15.000 | Rp30.000 |
| Es Dawet Antheng | 2 × Rp12.000 | Rp24.000 |
| Mendoan | 2 × Rp12.000 | Rp24.000 |
| **Total** | **4 orang** | **Rp78.000** |

**Kalau dibagi rata, cukup.** Masing-masing menyiapkan Rp19.500. Kalau [dibagi sesuai menu](https://antheng.formatra.id/#ngopi/v3/selasar/4/20000/campur/es-kopsu-es-kopsu-antheng~2~3.unjukan-es-dawet-antheng~2~c.cemilan-mendoan~2), peminum kopi perlu Rp21.000 per orang dan peminum dawet Rp18.000. Dua teman melewati bujet masing-masing sebesar **Rp1.000**, meski grup masih punya sisa Rp2.000. Ketuk **Bagi rata** untuk membandingkan, lalu kembali ke pembagian awal kapan saja sebelum membagikan tautan.

Tautan patungan menyimpan pilihan kelompok dan nomor pembayar tanpa nama atau nomor telepon. Tidak ada pesanan atau pembayaran otomatis.

## Di balik layar

Aplikasi memakai React, TypeScript, Vite dan Three.js. Situs publik membaca laporan staf dari PHP dan MySQL. Panduan lokal bisa dijalankan tanpa server PHP, basis data, atau kunci API.

| Ingin memeriksa | Mulai di sini |
| --- | --- |
| Beranda dan patungan sebelum dan sesudah diperbaiki | [Catatan keputusan dan hasil uji](docs/VIBECODING.md#dua-keputusan-sebelum-berangkat) · [Uji bujet per orang](tests/unit/budget.test.ts) |
| Dasar harga dan kebutuhan pengunjung | [Sumber, pemeriksaan 95 item dan batas validasi](docs/BUKTI.md) |
| Perhitungan yang bisa diulang | [Logika patungan](src/domain/plan.ts) · [Uji 360 kombinasi](tests/unit/plan.test.ts) |
| Mengapa total pernah berubah setelah dibagikan | [Proses pengembangan dengan AI dan uji ulang](docs/VIBECODING.md) |
| Cara mencoba denah, laporan staf dan dua tab lokal | [Panduan penggunaan](docs/PANDUAN.md) · [Pemasangan PHP dan MySQL](hosting/README.md) |
| Asal model, material, ikon dan huruf | [Kredit dan lisensi aset](KREDIT.md) |

## Jalankan di komputer

Gunakan Node.js 24 dan npm 11. Dari terminal baru, jalankan perintah berikut.

```sh
git clone https://github.com/afwaadzkia/antheng-jombang.git
cd antheng-jombang
npm ci
npm run dev
```

Buka [localhost:5180](http://localhost:5180/). Mode ini menampilkan **Belum dicek** tanpa laporan staf. Untuk menguji perubahan kondisi sendiri, ikuti [skenario dua tab](docs/PANDUAN.md#uji-dua-tab). Jalankan `npm test` untuk uji unit dan `npm run build` untuk membuat situs statis.

## Versi lomba dan pengembangan lanjutan

[Arsip VibeIT 2026](https://github.com/afwaadzkia/antheng-jombang/tree/2ba9192769f171672ef3138cb5374c171dec86b9) memuat Jelajah 3D, laporan lima area, saran menu, patungan rata dan tautan berbagi. Cabang [`arsip-vibeit-2026`](https://github.com/afwaadzkia/antheng-jombang/tree/arsip-vibeit-2026) menyimpan versi saat tenggat 31 Desember 2026 pukul 23.00 WIB pada commit `2ba9192`.

Cabang utama `lomba` dan gambar di halaman ini menampilkan pengembangan terbaru. Pembagian per menu, peringatan bujet per orang, pintasan untuk bertanya, animasi pengunjung dan pemulihan unduhan 3D ditambahkan setelah tenggat. [Bandingkan perubahan](https://github.com/afwaadzkia/antheng-jombang/compare/2ba9192769f171672ef3138cb5374c171dec86b9...lomba).
