# Panduan Antheng Jombang

[Beranda proyek](../README.md) · [Situs publik](https://antheng.formatra.id/) · [Sumber dan hasil uji](BUKTI.md)

## Pilih area sebelum berangkat

Ketuk ringkasan di beranda untuk melihat [kondisi lima area](https://antheng.formatra.id/#kondisi). Jam **Hingga** menunjukkan batas berlaku laporan tiap area. Jika area pilihan penuh, cari area **Longgar**. Sepuluh menit setelah diperiksa, status setiap area kembali ke **Belum dicek** kecuali staf memperbaruinya. Pilih **Tanya tempat** untuk menyiapkan pertanyaan ke staf.

Jika ingin membandingkan lagi, tutup **Tanya tempat** dengan tombol silang atau tombol Kembali di ponsel. Filter dan posisi daftar tetap tersimpan. Jika kondisi berubah selagi kamu bertanya, daftar akan mengikuti laporan terbaru.

[![Denah Jelajah dengan delapan titik pandang dari depan warung hingga ruang dalam](tampilan/denah3d.jpg)](https://antheng.formatra.id/#jelajah/denah)

Delapan nomor di [denah](https://antheng.formatra.id/#jelajah/denah) adalah titik pandang. Hanya lima area duduk yang menerima laporan staf. Pintu dan kasir membantu orientasi.

| Area duduk | Yang bisa dilihat di model |
| --- | --- |
| [Teras depan](https://antheng.formatra.id/#jelajah/teras) | Bangku panjang di dekat pintu masuk |
| [Halaman tengah](https://antheng.formatra.id/#jelajah/halaman) | Meja di ruang terbuka |
| [Teras belakang](https://antheng.formatra.id/#jelajah/teras-belakang) | Bangku di dekat jendela |
| [Selasar](https://antheng.formatra.id/#jelajah/selasar) | Deretan meja di tepi halaman |
| [Ruang dalam](https://antheng.formatra.id/#jelajah/indoor) | Meja komunal |

Gulir beranda untuk mengikuti lintasan atau buka **Jelajahi tempat**. Pada denah, pilih nomor untuk berpindah. Di HP, geser layar untuk menoleh dan tarik tuas untuk berjalan. Jika WebGL atau unduhan gagal, gunakan [daftar area](https://antheng.formatra.id/#kondisi). Gambar area tetap tersedia.

Beranda merangkum lima area. Saat semua laporan habis, sambungan gagal, atau semua area penuh atau tutup, tekan **Tanya tempat** di sebelah ringkasan. Pilih jumlah teman dan waktu datang, lalu periksa pesan sebelum mengirim sendiri.

Untuk membandingkan tempat tanpa membuka 3D, pilih **Beratap**, **Terbuka**, atau **Meja panjang**. Bagikan [pilihan beratap](https://antheng.formatra.id/#kondisi/beratap) atau [satu area](https://antheng.formatra.id/#kondisi/teras). Jika informasi belum tersedia, **Tanya tempat** menyiapkan pesan yang bisa diperiksa sebelum dikirim sendiri.

## Hitung dan bagikan patungan

1. Tekan **Hitung patungan**. Pilih 1–20 orang, bujet per orang dan selera minuman. **Ganti menu** mencari kombinasi lain sesuai bujet.
2. Cek area yang dipilih. Jika muncul saran area longgar, tekan nama area itu untuk berpindah. **Lihat 3D** membuka titik pilihan.
3. Tekan **Atur patungan** untuk mengubah porsi. Jika total melewati bujet kelompok, **Cari opsi hemat** menampilkan alternatif. Periksa sebelum mengganti catatan.
4. Gunakan **Bagi rata** atau **Sesuai menu**. Pilih nomor teman yang membayar setiap hidangan. Tombol **Semua** membagi hidangan ke seluruh kelompok. Mengubah jumlah orang mengatur ulang pembagian.
5. Periksa bagian tiap orang. **Lebih Rp1.000** berarti orang tersebut perlu menyiapkan Rp1.000 di atas batas pribadinya. Jika pembagian rata mencukupi, ketuk **Bagi rata** untuk melihat angkanya. Ubah bujet di catatan tanpa memasukkan ulang menu.
6. Pilih **Bagikan** atau **Salin tautan**. Penerima dapat menyesuaikan salinannya sendiri. Kembali ke **Lanjut patungan** untuk membuka catatan di tab yang sama jika penyimpanan sesi tersedia.

Tautan bisa dibaca siapa pun yang menerimanya. Isinya meliputi area, jumlah orang, bujet, selera serta pilihan menu. Jika pembayar ditentukan, tautan juga berisi nomor urut mereka. Aplikasi menghitung harga dari katalog dan membaca ulang laporan area. Perubahan pada satu salinan tidak menyunting salinan orang lain.

## Cara staf memperbarui laporan

Bagian ini khusus pengelola yang memiliki akses ke [panel staf](https://antheng.formatra.id/admin/). Untuk mencoba alur tanpa mengubah laporan publik, gunakan [dua tab lokal](#uji-dua-tab).

- Periksa area secara langsung. Pilih **Longgar**, **Ramai**, **Penuh**, atau **Tutup**. Tombol silang membatalkan laporan.
- Bila kondisinya sama setelah diperiksa lagi, ketuk status yang sama untuk mencatat waktu baru. Memuat ulang halaman tidak memperpanjang laporan.
- Panel menunjukkan waktu berakhir dalam WIB dan memberi pengingat menjelang dua menit terakhir. **Cek** menuju area yang belum diperiksa. **Cek ulang** menuju laporan terlama setelah semua area diperiksa. Keduanya hanya mengarahkan fokus.

Tab pengunjung yang aktif membaca pembaruan secara berkala. Laporan setiap area kedaluwarsa sendiri setelah sepuluh menit. Status **Belum dicek** berarti belum tersedia laporan yang masih berlaku. Jika permintaan ke server gagal, pengunjung dapat mencoba lagi.

## Uji dua tab

> **Data uji · Tidak memesan tempat di warung**

Setelah [memasang dependensi](../README.md#jalankan-di-komputer), jalankan `npm run dev:panggung` di folder proyek. Gunakan satu perangkat dan profil peramban yang sama.

1. Buka [panel staf lokal](http://localhost:5181/#pantau). Tekan **Muat ulang skenario**.
2. Buka [rencana empat orang](http://localhost:5181/#ngopi/v1/halaman/4/20000/campur/0) di tab kedua. Harga acuan berjumlah Rp78.000.
3. Di panel lokal, tandai Halaman tengah **Penuh**. Kembali ke tab kedua, pilih **Selasar longgar**, lalu periksa bahwa total tetap Rp78.000.
4. Tekan **Atur patungan** dan tambah satu porsi mendoan. Total menjadi Rp90.000. Kelompok melewati bujet Rp80.000 sebesar Rp10.000.

Data uji tersimpan di IndexedDB. BroadcastChannel hanya memberi tahu tab lain untuk membaca ulang data lokal. Tidak ada sinkronisasi antarperangkat atau pengiriman laporan ke warung.

## Uji otomatis

[GitHub Actions](https://github.com/afwaadzkia/antheng-jombang/actions/workflows/ci.yml) memeriksa setiap perubahan yang masuk ke `lomba` dan pull request ke cabang itu. Untuk mengulang uji navigasi dan patungan, jalankan `npm ci`, `npm run build:live`, lalu `node tests/browser/pengunjung.mjs` di komputer dengan Chrome. Uji memakai laporan contoh pada server lokal. Data staf di situs publik tetap utuh.

## Perintah proyek

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Panduan statis di [port 5180](http://localhost:5180/) |
| `npm run typecheck` | Memeriksa TypeScript aplikasi dan konfigurasi |
| `npm test` | Menguji aturan area, menu, patungan, kamera dan pemuatan model |
| `npm run build` | Memeriksa tipe, membangun `dist/` dan memeriksa hasilnya |
| `npm run preview` | Meninjau `dist/` di [port 4180](http://localhost:4180/) |
| `npm run build:panggung` | Membangun demo dua tab di `dist-panggung/` |
| `npm run preview:panggung` | Meninjau demo di [port 4181](http://localhost:4181/) dan [panel lokal](http://localhost:4181/#pantau) |
| `npm run build:live` | Membangun tampilan pengunjung dan staf di `dist-live/` untuk [layanan PHP dan MySQL](../hosting/README.md) |

Hosting statis menggunakan `dist/`. Pertahankan berkas GLB asli beserta versi gzip. Peta lokasi memerlukan koneksi internet.

Untuk cPanel yang mendukung `mod_headers`, gabungkan [aturan cache](../hosting/cpanel-assets.htaccess) ke `assets/.htaccess`. Aset dengan hash pada nama berkas dapat disimpan peramban selama setahun. Unggah aset baru lebih dulu dan `index.html` terakhir. Pertahankan aset lama bagi pengunjung yang masih membuka versi sebelumnya.
