# Bagaimana tim menguji hasil kerja AI?

[Beranda proyek](../README.md) · [Bukti pengujian](BUKTI.md) · [Panduan](PANDUAN.md)

Tim menentukan masalah yang ingin dicoba, memeriksa kesesuaian denah dan memilih perubahan yang dipertahankan. Codex membantu menulis kode, menelusuri masalah, menyiapkan pengujian dan memeriksa hasilnya di peramban. Kami juga menggunakan bantuan AI dalam pengolahan adegan Blender dan ilustrasi menu. [Kredit aset](../KREDIT.md) mencatat sumber dan adaptasi materi pihak ketiga.

## Dua keputusan sebelum berangkat

**1 Januari 2027 · Pengembangan setelah lomba** · [Perubahan kode](https://github.com/afwaadzkia/antheng-jombang/commit/fcb34482402c851c0b0c2e9016eda414042fb725) · [Hasil pengujian](BUKTI.md#hasil-yang-dapat-diuji-ulang)

**Arahan Xuki Team, diringkas dari percakapan.** Perjelas kondisi tempat dan biaya patungan di HP. Pertahankan tampilan ringkas dan jelaskan bagaimana hasil kerja AI diperiksa.

### 1. Masih ada tempat untuk kami?

Saat laporan lima area tersedia, versi sebelumnya bisa menampilkan “2 area longgar” dan “1 area penuh”. Dua area yang ramai hilang dari ringkasan. Ketika semua laporan habis, pengunjung harus membuka panel dahulu untuk bertanya.

| Tahap | Apa yang berubah |
| --- | --- |
| Penelusuran oleh Codex | Urutan kondisi pada ringkasan hanya memilih satu keterangan tambahan. Daftar lengkap di panel sudah memuat lima baris. |
| Perubahan | [Pengelompokan status](../src/app/site/summary.ts) menghitung tiap area satu kali. Saat semua laporan habis, sambungan putus atau semua tempat penuh atau tutup, **Tanya tempat** muncul di sebelah ringkasan. |
| Pemeriksaan | Di [situs publik](https://antheng.formatra.id/), lima laporan tercermin dalam tiga hitungan. Pada pukul 16.54 WIB, laporan habis satu per satu. Tombol **Tanya tempat** muncul tanpa memuat ulang halaman. |
| Batas | Angka berasal dari laporan pada waktu uji. Kami tidak mengukur jumlah kursi atau menerka kondisi dari figur 3D. Tidak ada pesan yang dikirim dalam pengujian. |

<p align="center">
  <img src="tampilan/beranda.jpg" width="32%" alt="Dua area longgar, dua ramai dan satu penuh">
  <img src="tampilan/area.jpg" width="32%" alt="Rincian kelima area dan jam pemeriksaan">
  <img src="tampilan/tanya.jpg" width="32%" alt="Tanya tempat muncul setelah laporan terakhir berakhir">
</p>

### 2. Kenapa uang grup cukup, tetapi dua teman masih perlu menambah uang?

Pada [versi sebelumnya](https://github.com/afwaadzkia/antheng-jombang/tree/0ee1e872ad5b0164e88265ce30214efff0ef0ba0), empat orang membawa Rp80.000 untuk membayar Rp78.000. Teks hijau “Sisa bujet Rp2.000” bisa membuat semua orang merasa aman. Padahal dua peminum kopi masing-masing perlu Rp21.000, lewat Rp1.000 dari bujet pribadi.

**Evaluasi dan revisi.** Codex menelusuri dua tampilan yang membandingkan total dengan bujet grup. [Perhitungan baru](../src/domain/budget.ts) memeriksa tagihan tiap orang setelah pembulatan. Di layar kecil, peringatan dipindahkan ke bawah judul agar terbaca sebelum menggulir. Selisih diletakkan di samping nomor teman sehingga angka total di kanan tetap sejajar.

**Pilihan pengunjung.** Aplikasi tidak mengganti pembayar dengan sendirinya. Jika total mencukupi, grup bisa membandingkan dua cara membayar dan membagikan cara yang dipilih. Menutup pertanyaan tentang tempat mengembalikan pengunjung ke rencana tadi.

<p align="center">
  <img src="tampilan/patungan.jpg" width="39%" alt="Dua orang lewat bujet Rp1.000. Sisa grup Rp2.000">
  <img src="tampilan/rata.jpg" width="39%" alt="Empat orang membayar Rp19.500 setelah mencoba bagi rata">
</p>

**Ulangi di peramban.** Buka [catatan empat orang](https://antheng.formatra.id/#ngopi/v3/selasar/4/20000/campur/es-kopsu-es-kopsu-antheng~2~3.unjukan-es-dawet-antheng~2~c.cemilan-mendoan~2). Bandingkan “Sesuai menu” dengan “Bagi rata”. Buka salinan tautan tiap pilihan di tab baru. Total keduanya harus Rp78.000. Hanya pembagian sesuai menu yang memunculkan dua peringatan. Naikkan porsi mendoan menjadi tiga. Grup kekurangan Rp10.000 sehingga opsi hemat lebih relevan.

**Ulangi perhitungan dari kode** dengan Node.js 24 setelah memasang dependensi proyek.

~~~sh
node --test tests/unit/budget.test.ts tests/unit/conditions.test.ts tests/unit/live.test.ts tests/unit/plan.test.ts
~~~

[Uji bujet](../tests/unit/budget.test.ts) juga mencakup grup yang menghabiskan bujet tepat, satu anggota tanpa tagihan dan selisih satu rupiah. [Uji kondisi](../tests/unit/conditions.test.ts) mencakup laporan campuran, laporan sebagian, serta batas sepuluh menit.

## Mengapa patungan sempat kembali ke Rp78.000?

Xuki Team · 31 Desember 2026

Empat teman memilih minuman dan camilan seharga Rp78.000. Menjelang berangkat, mereka menambahkan satu porsi mendoan. Di catatan, totalnya sudah Rp90.000. Saat membuka Ngopi bareng lagi, mereka melihat angka lama. Jumlah mana yang akan diterima teman saat tautan dibagikan?

### Dari temuan ke perubahan

**Arahan tim, diringkas.** Pertahankan perubahan porsi ketika pengunjung kembali ke rencana, buat fungsi utama mudah ditemukan, dan jaga agar beranda ringan di HP.

**Temuan saat menguji [versi awal](https://github.com/afwaadzkia/antheng-jombang/tree/7dc581afbd55098f052d73767a6963190261f607).** Kode rekomendasi menghitung ulang saran dari bujet. Tautan awal juga hanya menyimpan aturan rekomendasi. Perubahan jumlah porsi ada di catatan terpisah.

**Peran Codex.** Menelusuri alur, membantu membuat [format tautan yang menyimpan porsi](https://github.com/afwaadzkia/antheng-jombang/commit/4de58f4d46c64f6771265be984c00b345ef37243), menyusun uji otomatis, dan menjalankan pengujian di Chrome. Tim menentukan prioritas desain, pilihan area dan batas cara menggunakan data warung.

**Keputusan desain.** Lanjut patungan membuka catatan terakhir. Saran baru dan catatan teman perlu persetujuan sebelum menggantinya. Tautan lama masih bisa dibuka. Harga selalu dihitung dari katalog. Panel catatan dan kredit baru dimuat ketika diminta.

### Coba dengan dua tab

> Data uji · Tidak memesan tempat di warung

Setelah [menyiapkan proyek](../README.md#jalankan-di-komputer), jalankan `npm run dev:panggung` dan buka kedua tab pada profil peramban yang sama.

1. Buka [panel staf lokal](http://localhost:5181/#pantau), tekan **Muat ulang skenario**, lalu buka [rencana empat orang](http://localhost:5181/#ngopi/v1/halaman/4/20000/campur/0) di tab lain.
2. Di panel staf, ubah Halaman tengah menjadi **Penuh**. Di tab pengunjung, pilih **Selasar longgar**. Total tetap Rp78.000.
3. Tekan **Atur patungan**, tambah satu mendoan lalu kembali lewat **Ngopi bareng**. Buka **Lihat 3D** dan kembali. Selasar tetap terpilih. Total Rp90.000 berarti Rp22.500 per orang, melebihi bujet kelompok sebesar Rp10.000.
4. Bagikan tautan baru. Penerima melihat tiga porsi mendoan dan dapat menyesuaikan salinannya. Membuka tautan tidak mengubah catatan penerima.

| Halaman tengah penuh | Setelah pindah dan menambah porsi |
| --- | --- |
| ![Uji lokal area penuh dan saran selasar](penuh.jpg) | ![Uji lokal catatan setelah kembali dari 3D](kembali.jpg) |

## Kembali dari Tanya tempat

Saat pengunjung memilih **Beratap** dan **Longgar** lalu menutup **Tanya tempat**, pilihan sebelumnya bisa hilang. Kami mempertahankan panel asal di balik formulir. Tombol Kembali di ponsel menutup formulir dan mengembalikan fokus ke tombol pemicu.

Menyimpan salinan daftar berisiko membuat laporan yang sudah kedaluwarsa tetap terlihat. Karena itu kami hanya menyimpan pilihan pengunjung. Daftar mengikuti laporan terbaru. [Uji filter](../tests/unit/seat-options.test.ts) dan [alur Chrome](../tests/browser/skenario.js) dijalankan lewat [GitHub Actions](https://github.com/afwaadzkia/antheng-jombang/actions/workflows/ci.yml).

## Saat kondisi tempat berubah

Tim meminta agar tujuan situs langsung terbaca di HP. Beranda versi lomba menjelaskan dua kegunaan utama dalam satu kalimat, yaitu mengecek tempat duduk dan biaya ngopi. Ketika staf belum melapor, pengunjung masih bisa memilih area beratap atau terbuka dan menyiapkan pertanyaan untuk warung.

Codex membantu menguji tautan yang dibuka setelah area berubah dari longgar menjadi penuh. Tautan hanya menyimpan pilihan area. Pengunjung membaca laporan terbaru dan dapat berpindah ke alternatif yang longgar. [Uji kondisi](../tests/unit/conditions.test.ts) juga memeriksa urutan area dan prioritas pemeriksaan staf. [Uji batas waktu](../tests/unit/live.test.ts) memastikan satu laporan bisa kedaluwarsa ketika respons berikutnya terlambat tanpa menghapus laporan lain.

Pada emulasi HP dengan pengaturan kurangi gerakan, tombol alternatif sempat bergeser dua piksel berulang kali saat penunjuk berada di tepinya. Efek angkat kini hanya aktif untuk penunjuk presisi ketika pengguna mengizinkan animasi. Perpindahan area diuji ulang dengan data lokal.

### Pengujian versi lomba

- `npm test` menjalankan 47 uji pada [arsip lomba](https://github.com/afwaadzkia/antheng-jombang/tree/2ba9192769f171672ef3138cb5374c171dec86b9). [Uji patungan](../tests/unit/plan.test.ts) memeriksa 360 kombinasi, pembagian rupiah, seluruh item katalog, dan penolakan porsi ganda atau harga sisipan.
- Chrome dalam emulasi layar 320 hingga 1366 piksel menguji perubahan porsi dan pembukaan ulang catatan. Pada layar 390 piksel, bingkai gelas sempat melewati tepi layar 4 piksel. Lebarnya kini dibatasi hingga 90% lebar layar.
- Dalam pengujian dua tab, pita penanda data uji menutupi sebagian judul. Jarak atas dialog disesuaikan dan diuji ulang. Gambar di atas diambil saat pengujian lokal.
- Pada keluaran produksi, berkas JS dan CSS yang dirujuk langsung oleh halaman awal turun dari 122.891 menjadi 116.791 byte setelah kompresi gzip lokal pada revisi patungan. Setelah revisi kondisi tempat, ukurannya 116.756 byte. Pengukuran ini tidak mencakup media, model, atau waktu unduh di jaringan seluler.

Kondisi di situs publik hanya berasal dari laporan pengelola yang masih berlaku. Uji di atas memakai data lokal dan tidak mengubah laporan warung.

## Mengapa 3D perlu aktif saat digulir?

Pada versi awal, pengunjung perlu mengetuk gambar sebelum bisa bergerak. Tim melihat bahwa tampilan itu mudah dianggap sebagai foto. Arahan berikut merangkum permintaan tim sebelum tenggat.

> Saat halaman sampai di bagian Jelajah, langsung tampilkan ruang yang bisa dijelajahi. Pastikan pengguna HP tetap dapat melihat tempat saat model belum siap.

[Perubahan Jelajah](https://github.com/afwaadzkia/antheng-jombang/commit/78b05a2c5dc30ca785880fee12f36e5d3d9dab9d) memakai satu model untuk denah dan perjalanan. Gambar mengisi layar selama WebGL disiapkan. [Uji lintasan](../tests/unit/tour.test.ts) memeriksa posisi kamera, gerak saat digulir dan gambar cadangan. Tim juga mengoreksi arah tangga dan posisi kasir berdasarkan referensi lokasi.

## Perbaikan lain setelah lomba

### Harga minuman berbeda dalam satu kelompok

Jika kopi seharga Rp15.000 dan dawet Rp12.000 dibagi rata, peminum dawet menanggung sebagian harga kopi. Tim meminta cara memilih pembayar tiap menu sekaligus mempertahankan pilihan bagi rata.

[Perubahan pembagian biaya](https://github.com/afwaadzkia/antheng-jombang/commit/c7780a4bbc761bcd41e44579188d13100c6f8713) menyimpan nomor urut pembayar per menu. Kode membagi sisa rupiah secara bergiliran. [Uji unit](../tests/unit/plan.test.ts) memeriksa agar jumlah semua bagian tetap sama dengan total hingga 20 orang. Tautan versi sebelumnya masih bisa dibuka.

### Pengunjung 3D terlambat tampil

Satu uji melewati batas tunggu 16 detik. Penyebab tunggal kejadian itu belum dapat dipastikan. Pemeriksaan urutan pemuatan menunjukkan bahwa berkas figur sempat menunggu kode animasi.

**Arahan tim, diringkas.** Pulihkan unduhan yang tersendat dan ringankan animasi di HP dengan tetap mempertahankan ketajaman gambar.

Codex membantu mengubah urutan permintaan, memisahkan sinyal pembatalan untuk berkas cadangan dan menyusun skenario gangguan. Tim mempertahankan gambar area sebagai cadangan. [Perubahan kode](https://github.com/afwaadzkia/antheng-jombang/commit/5b9cb7d32d383d59c4f3e37c503ce5f268053006) dan [uji pemulihan](../tests/unit/glb.test.ts) membedakan unduhan yang lambat tetapi terus berjalan dari unduhan yang berhenti mengirim data.

| Skenario Selasar, data uji Penuh | Sebelum | Sesudah |
| --- | ---: | ---: |
| Waktu dari membuka halaman hingga figur pertama tergambar | 5,80 detik | 3,72 detik |
| Median waktu antarbingkai saat kamera diam | 150 ms | 50 ms |
| Ukuran kanvas | 706 × 1528 | 720 × 1558 |

Pengukuran terdahulu menggunakan Chrome tanpa jendela, SwiftShader, layar emulasi 390 × 844, empat inti yang dilaporkan peramban dan CPU diperlambat tiga kali. Uji memberi jeda buatan pada berkas bangunan (1,9 detik), modul jalan (0,6 detik), modul pengunjung lama (1,2 detik) dan figur (0,8 detik). Interval animasi diukur selama 4,4 detik. Masing-masing skenario dijalankan satu kali.

Dalam uji terpisah pada jaringan 4 Mbps dan latensi 120 ms, figur pertama tampil setelah 9,90 detik. Angka di atas menggambarkan kondisi uji tersebut. Performa HP fisik masih perlu diukur.

Pada pemeriksaan sebelumnya, [versi aplikasi 5b9cb7d](https://github.com/afwaadzkia/antheng-jombang/tree/5b9cb7d32d383d59c4f3e37c503ce5f268053006) lulus 63 uji unit. Hasil tiap revisi dicatat terpisah di [halaman bukti](BUKTI.md).
