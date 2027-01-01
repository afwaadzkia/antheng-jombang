# Mengecek kondisi warkop sebelum berangkat

[Beranda proyek](../README.md) · [Coba dua tab](PANDUAN.md#uji-dua-tab) · [Catatan pengembangan](VIBECODING.md)

**Xuki Team · 1 Januari 2027**

Pemeriksaan dilakukan pada kode [versi lomba](https://github.com/afwaadzkia/antheng-jombang/tree/2ba9192769f171672ef3138cb5374c171dec86b9) dan [rilis pengunjung fcb3448](https://github.com/afwaadzkia/antheng-jombang/tree/fcb34482402c851c0b0c2e9016eda414042fb725).

## Masalah yang ingin kami selesaikan

Kalau pelanggan baru tahu warkop ramai setelah tiba, mereka mungkin harus berpencar atau mencari tempat lain. Bagaimana staf Antheng bisa memberi tahu pelanggan lebih awal, saat mereka masih bisa mengubah rencana?

Kami memakai skenario empat teman yang ingin duduk bersama di halaman tengah dengan bujet Rp20.000 per orang. Saat halaman penuh, mereka perlu melihat alternatif yang masih longgar. Tautan yang dibagikan menyimpan **pilihan menu**, sedangkan aplikasi membaca ulang **laporan staf** saat tautan dibuka.

Skenario ini menjelaskan keputusan desain tim. Uji di bawah memeriksa perilaku aplikasi. Kami belum mengukur berapa banyak pelanggan yang terbantu di warung.

| Pertanyaan | Keputusan produk | Cara memeriksa |
| --- | --- | --- |
| Kalau pindah ke selasar, apakah harus memilih ulang menu? | Pilihan area dan isi catatan disimpan terpisah. | [Ubah kondisi di dua tab](PANDUAN.md#uji-dua-tab) dan bandingkan total. |
| Bagaimana jika staf belum memeriksa tempat? | Status kembali ke **Belum dicek**. Pengunjung bisa melihat ciri ruang dan menyiapkan pertanyaan. | [Aturan kondisi](../src/app/site/conditions.ts) · [Uji masa berlaku](../tests/unit/live.test.ts) |
| Bagaimana staf tahu area mana yang perlu diperiksa dulu? | Panel memprioritaskan area tanpa laporan lalu laporan terlama. Staf tetap memilih statusnya. | [Uji prioritas pemeriksaan](../tests/unit/conditions.test.ts) |
| Apakah semua teman cukup membawa Rp20.000? | Tandai selisih tiap orang dan tampilkan sisa grup secara terpisah. | [Perhitungan](../src/domain/plan.ts) · [Contoh hasil](https://antheng.formatra.id/#ngopi/v3/indoor/4/20000/campur/es-kopsu-es-kopsu-antheng~2~3.unjukan-es-dawet-antheng~2~c.cemilan-mendoan~2) |

## Sumber dan pemeriksaan menu

Pada 1 Januari 2027, kami mencocokkan **95 dari 95 pasangan nama dan harga** di [katalog aplikasi](../src/content/demo/katalog-menu.ts) dengan [menu daring Warkop Antheng Jombang](https://anthengwarkop.vercel.app/menu.html). Katalog aplikasi memuat sembilan kategori.

Untuk mengulang pemeriksaan, cocokkan setiap baris dengan satu entri di menu daring. Abaikan perbedaan kapitalisasi dan spasi, ubah satuan K ke rupiah, lalu tandai baris yang sudah dipakai. Nama yang muncul dua kali harus punya dua pasangan. Saat diperiksa, tidak ada baris tersisa pada kedua sisi. Pemeriksaan ini membandingkan daftar daring dengan aplikasi. Harga di kasir dan persediaan hari ini perlu dikonfirmasi kepada pengelola.

### Mengapa kopi dan dawet berbeda Rp3.000?

Dua mendoan seharga Rp12.000 per porsi dibagi empat. Setiap orang menanggung Rp6.000 untuk camilan.

| Yang dibayar | Minuman | Camilan bersama | Per orang |
| --- | ---: | ---: | ---: |
| Teman 1 dan 2, masing-masing | Rp15.000 | Rp6.000 | **Rp21.000** |
| Teman 3 dan 4, masing-masing | Rp12.000 | Rp6.000 | **Rp18.000** |

Total kelompok Rp78.000. Bila dibagi rata, setiap orang membayar Rp19.500. Bila dibagi sesuai menu, harga minuman menentukan bagian masing-masing. Menambah [satu mendoan](https://antheng.formatra.id/#ngopi/v2/halaman/4/20000/campur/es-kopsu-es-kopsu-antheng~2.unjukan-es-dawet-antheng~2.cemilan-mendoan~3) mengubah total menjadi Rp90.000.

## Hasil yang dapat diuji ulang

| Pemeriksaan | Hasil pada 1 Januari 2027 |
| --- | --- |
| [Versi lomba](https://github.com/afwaadzkia/antheng-jombang/tree/2ba9192769f171672ef3138cb5374c171dec86b9/tests/unit) | 47 dari 47 uji unit lulus pada salinan terpisah. |
| [Navigasi setelah Tanya tempat](../tests/browser/skenario.js) · 1 Januari 2027 | **75 dari 75 uji unit lulus** secara lokal. Di empat ukuran layar, filter tetap terpilih setelah panel ditutup dengan tombol silang, Escape atau Kembali. [Hasil otomatis per revisi](https://github.com/afwaadzkia/antheng-jombang/actions/workflows/ci.yml). |
| [Rilis pengunjung fcb3448](https://github.com/afwaadzkia/antheng-jombang/tree/fcb34482402c851c0b0c2e9016eda414042fb725/tests/unit) | **70 dari 70 uji unit lulus**. TypeScript serta build statis, publik dan demo lokal lulus. |
| [Ringkasan lima area](../tests/unit/conditions.test.ts) | Pukul 16.52 WIB, beranda dan panel sesuai dengan lima laporan pada API publik. Setelah laporan berakhir pada 16.54 WIB, **Tanya tempat** muncul tanpa muat ulang. |
| [Peringatan individu](../tests/unit/budget.test.ts) | Dua tautan dibuka di tab baru. Pembagian sesuai menu memberi dua peringatan. Bagi rata memberi Rp19.500 per orang. Keduanya berjumlah Rp78.000. |
| [Versi aplikasi 5b9cb7d](https://github.com/afwaadzkia/antheng-jombang/tree/5b9cb7d32d383d59c4f3e37c503ce5f268053006/tests/unit) | 63 dari 63 uji unit lulus. Pemeriksaan TypeScript lulus. |
| [Saran dan pembagian biaya](../tests/unit/plan.test.ts) | Salah satu uji mencakup 20 ukuran kelompok × 6 batas bujet × 3 pilihan minuman. Uji lain memeriksa sisa pembulatan, perubahan porsi dan tautan yang tidak valid. |
| [Dua tab lokal](PANDUAN.md#uji-dua-tab) | Pada Chrome dengan layar emulasi 390 × 844, setelah Halaman tengah menjadi Penuh, Selasar ditawarkan. Total tetap Rp78.000. Setelah satu mendoan ditambahkan, total menjadi Rp90.000. |
| [Jelajah 3D](../tests/unit/tour.test.ts) | Pengujian lintasan mencakup titik pandang, pergerakan kamera dan gambar cadangan. [Uji unduhan](../tests/unit/glb.test.ts) memeriksa pemulihan saat transfer terhenti. |

Untuk mengulang uji unit, jalankan `npm ci` dan `npm test` pada revisi yang ingin diperiksa. Lingkungan pengujian menggunakan Node.js 24.13.1 dan npm 11.8.0. Jumlah uji di atas merujuk pada revisi yang tertera.

### Berapa biaya perubahan di HP?

| Bagian yang dimuat | [Sebelum](https://github.com/afwaadzkia/antheng-jombang/tree/0ee1e872ad5b0164e88265ce30214efff0ef0ba0) | [Sesudah](https://github.com/afwaadzkia/antheng-jombang/tree/fcb34482402c851c0b0c2e9016eda414042fb725) |
| --- | ---: | ---: |
| HTML dan berkas JS/CSS yang dirujuk langsung | 124.677 byte | 125.014 byte |
| Panel kondisi | 3.256 byte | 3.231 byte |
| Patungan, termasuk komponen bujet | 4.194 byte | 5.452 byte |

Ukuran dari `npm run build:live` dengan gzip tingkat 9 per berkas. Komponen bujet dimuat bersama patungan atau catatan menu. Tabel tidak menghitung media, font atau permintaan API.

- **Tata letak lokal.** Tujuh keadaan pada enam ukuran layar, dari 320 × 568 hingga 1366 × 768, termasuk dua posisi mendatar. Seluruh 42 pemeriksaan lebar halaman dan dialog lulus.
- **Situs publik.** Satu uji Chrome 390 × 844, empat inti yang dilaporkan, CPU diperlambat empat kali dan hemat data aktif. Lima baris kondisi muncul 489 milidetik sejak awal tindakan ketuk, termasuk waktu otomatisasi. Hingga panel terbuka, tidak ada permintaan GLB, Three.js atau MP4.
- **Denah.** Setelah membuka tampilan 3D secara terpisah, pengujian menekan tombol putar selama 2,21 detik. Persentil ke-95 jarak antarpanggilan animasi sebesar 20 milidetik. Angka tersebut mengukur penjadwalan peramban. FPS pada layar HP fisik belum diukur.

### Cara memeriksa manfaat di lokasi

Jika pengelola menyetujui uji lapangan, ambil sampel pada awal, tengah dan akhir jam sibuk. Catat hanya jumlah area dengan laporan yang masih berlaku. Catat terpisah berapa kelompok yang dapat memilih alternatif dan membandingkan dua cara patungan tanpa bantuan. Laporkan jumlah keberhasilan beserta jumlah percobaan. Hindari pencatatan nama, kontak atau isi percakapan.

## Apa yang masih perlu dibuktikan di warung?

[Beranda Warkop Antheng](https://anthengwarkop.vercel.app/) mencantumkan outlet Jombang di Jalan Mayjend Sungkono No. 59. [Halaman profil](https://anthengwarkop.vercel.app/bantuan.html) menyebut Tambak Beras. Kami memakainya sebagai referensi cerita merek saja. Denah, posisi meja, figur dan antrean merupakan ilustrasi.

Belum ada hasil wawancara berizin yang kami sertakan. Untuk menilai manfaat di lokasi, pengelola perlu memeriksa pembagian lima area, mencoba pembaruan saat jam sibuk dan menilai apakah masa berlaku sepuluh menit cocok untuk ritme kerja staf. Pengujian bersama pengunjung dapat memeriksa apakah mereka memahami kapan laporan kedaluwarsa dan dapat membagi biaya tanpa bantuan.

Hasil teknis di halaman ini tidak mengukur kenaikan omzet, penghematan waktu staf, jumlah kursi yang tersedia atau performa pada HP fisik.
