# Antheng Jombang

**Mau ngopi berempat di Sengon?** Cek laporan staf, lihat tempat duduknya, lalu bagikan menu dan patungan ke teman.

[**Buka situs**](https://antheng.formatra.id/) · [Denah 3D](https://antheng.formatra.id/#jelajah/denah) · [Video demo](https://youtu.be/H8XcpkH1pvg) · [Versi lomba](https://github.com/afwaadzkia/antheng-jombang/tree/2ba9192769f171672ef3138cb5374c171dec86b9)

[![Beranda Antheng Jombang dengan es kopi susu, pintasan untuk menjelajahi tempat dan menghitung patungan](docs/tampilan/sampul.jpg)](https://antheng.formatra.id/)

Landing page Warkop Antheng di Sengon, Jombang. Karya **Xuki Team** dari SMK Telekomunikasi Darul Ulum untuk **VibeIT 2026**.

## Cukupkah Rp20.000 per orang?

[Coba rencana untuk empat teman](https://antheng.formatra.id/#ngopi/v1/halaman/4/20000/campur/0). Dua orang mau es kopi susu, dua lainnya memilih es dawet. Tambahkan dua porsi mendoan untuk dimakan bersama.

| Pilihan | Jumlah | Subtotal |
| --- | ---: | ---: |
| Es Kopsu Antheng | 2 × Rp15.000 | Rp30.000 |
| Es Dawet Antheng | 2 × Rp12.000 | Rp24.000 |
| Mendoan | 2 × Rp12.000 | Rp24.000 |
| **Total** | **4 orang** | **Rp78.000** |

**Kalau dibagi rata, cukup.** Masing-masing menyiapkan Rp19.500. Kalau [dibagi sesuai menu](https://antheng.formatra.id/#ngopi/v3/indoor/4/20000/campur/es-kopsu-es-kopsu-antheng~2~3.unjukan-es-dawet-antheng~2~c.cemilan-mendoan~2), peminum kopi perlu Rp21.000 per orang dan peminum dawet Rp18.000. Totalnya sama, tetapi dua teman melewati bujet masing-masing.

## Kalau halaman penuh, pindah ke mana?

[Cek lima area](https://antheng.formatra.id/#kondisi) · [Lihat selasar](https://antheng.formatra.id/#jelajah/selasar) · [Bagi biaya](https://antheng.formatra.id/#ngopi/v3/indoor/4/20000/campur/es-kopsu-es-kopsu-antheng~2~3.unjukan-es-dawet-antheng~2~c.cemilan-mendoan~2)

<p align="center">
  <img src="docs/tampilan/area.jpg" width="32%" alt="Daftar area dan pilihan beratap, terbuka atau meja panjang">
  <img src="docs/tampilan/jelajah.jpg" width="32%" alt="Jelajah 3D di selasar dengan status Belum dicek">
  <img src="docs/tampilan/patungan.jpg" width="32%" alt="Catatan empat teman dengan porsi dan bagian tiap orang">
</p>

Jika staf menandai halaman **Penuh**, aplikasi menawarkan area **Longgar** bila tersedia. Pindah area tidak menghapus pilihan menu. Saat teman membuka tautan, aplikasi membaca ulang kondisi tempat sehingga laporan lama tidak ikut tersebar.

- **Laporan staf berlaku 10 menit.** Setelah itu status kembali ke **Belum dicek**. Pengunjung masih bisa membandingkan area atau memilih **Tanya tempat**.
- **Figur 3D menggambarkan suasana.** Jumlah orang dan antrean di layar hanya ilustrasi. Gunakan label kondisi dan waktu pemeriksaan untuk mengambil keputusan.
- **Bagikan rencana tanpa akun.** Tautan menyimpan pilihan kelompok dan nomor pembayar tanpa nama atau nomor telepon. Tidak ada reservasi, pesanan atau pembayaran otomatis.

## Di balik layar

Aplikasi memakai React, TypeScript, Vite dan Three.js. Situs publik membaca laporan staf dari PHP dan MySQL. Panduan lokal bisa dijalankan tanpa server PHP, basis data, atau kunci API.

| Ingin memeriksa | Mulai di sini |
| --- | --- |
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

[Arsip VibeIT 2026](https://github.com/afwaadzkia/antheng-jombang/tree/2ba9192769f171672ef3138cb5374c171dec86b9) memuat Jelajah 3D, laporan lima area, saran menu, patungan rata dan tautan berbagi. Cabang `lomba-vibeit-2026` tetap pada commit `2ba9192`.

Cabang `main` dan gambar di halaman ini mencerminkan pengembangan setelah 31 Desember 2026. Pembagian per menu, animasi pengunjung dan pemulihan unduhan 3D ditambahkan setelah tenggat. [Bandingkan perubahan](https://github.com/afwaadzkia/antheng-jombang/compare/2ba9192769f171672ef3138cb5374c171dec86b9...main).
