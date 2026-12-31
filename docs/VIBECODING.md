# Mengapa patungan sempat kembali ke Rp78.000?

Xuki Team · 31 Desember 2026 · Antheng Jombang

Empat teman memilih minuman dan camilan seharga Rp78.000. Menjelang berangkat, mereka menambahkan satu porsi mendoan. Di catatan, totalnya sudah Rp90.000. Saat membuka Ngopi bareng lagi, mereka melihat angka lama. Jumlah mana yang akan diterima teman saat tautan dibagikan?

## Dari temuan ke perubahan

**Arahan tim, diringkas.** Pertahankan perubahan porsi ketika pengunjung kembali ke rencana, buat fungsi utama mudah ditemukan, dan jaga agar beranda ringan di HP.

**Temuan saat menguji [versi awal](https://github.com/afwaadzkia/antheng-jombang/tree/7dc581afbd55098f052d73767a6963190261f607).** Kode rekomendasi menghitung ulang saran dari bujet. Tautan awal juga hanya menyimpan aturan rekomendasi. Perubahan jumlah porsi ada di catatan terpisah.

**Peran Codex.** Menelusuri alur, membantu membuat [format tautan baru](../src/domain/plan.ts), menyusun uji otomatis, dan menjalankan pengujian di Chrome. Tim menentukan prioritas desain, pilihan area dan batas cara menggunakan data warung.

**Keputusan desain.** Lanjut patungan membuka catatan terakhir. Saran baru dan catatan teman perlu persetujuan sebelum menggantinya. Tautan lama masih bisa dibuka. Harga selalu dihitung dari katalog. Panel catatan dan kredit baru dimuat ketika diminta.

## Coba dengan dua tab

> Simulasi · Tidak memesan tempat di warung

Setelah [menyiapkan proyek](../README.md#jalankan-panduan-statis-di-komputer), jalankan `npm run dev:panggung` dan buka kedua tab pada profil peramban yang sama.

1. Buka [panel staf lokal](http://localhost:5181/#pantau), tekan **Muat ulang skenario**, lalu buka [rencana empat orang](http://localhost:5181/#ngopi/v1/halaman/4/20000/campur/0) di tab lain.
2. Di panel staf, ubah Halaman tengah menjadi **Penuh**. Di tab pengunjung, pilih **Selasar longgar**. Total tetap Rp78.000.
3. Tekan **Atur patungan**, tambah satu mendoan lalu kembali lewat **Ngopi bareng**. Buka **Lihat 3D** dan kembali. Selasar tetap terpilih. Total Rp90.000 berarti Rp22.500 per orang, melebihi bujet kelompok sebesar Rp10.000.
4. Bagikan tautan baru. Penerima melihat tiga porsi mendoan dan dapat menyesuaikan salinannya. Membuka tautan tidak mengubah catatan penerima.

| Halaman tengah penuh | Setelah pindah dan menambah porsi |
| --- | --- |
| ![Simulasi area penuh dan saran selasar](penuh.jpg) | ![Simulasi catatan setelah kembali dari 3D](kembali.jpg) |

## Saat kondisi tempat berubah

Tim meminta agar tujuan situs langsung terbaca di HP. Beranda kini menjelaskan dua kegunaan utama dalam satu kalimat, yaitu mengecek tempat duduk dan biaya ngopi. Ketika staf belum melapor, pengunjung masih bisa memilih area beratap atau terbuka dan menyiapkan pertanyaan untuk warung.

Codex membantu menguji tautan yang dibuka setelah area berubah dari longgar menjadi penuh. Tautan hanya menyimpan pilihan area. Pengunjung membaca laporan terbaru dan dapat berpindah ke alternatif yang longgar. [Uji kondisi](../tests/unit/conditions.test.ts) juga memeriksa urutan area dan prioritas pemeriksaan staf. [Uji batas waktu](../tests/unit/live.test.ts) memastikan satu laporan bisa kedaluwarsa ketika respons berikutnya terlambat tanpa menghapus laporan lain.

Pada emulasi HP dengan pengaturan kurangi gerakan, tombol alternatif sempat bergeser dua piksel berulang kali saat penunjuk berada di tepinya. Efek angkat kini hanya aktif untuk penunjuk presisi ketika pengguna mengizinkan animasi. Perpindahan area diuji ulang dengan data lokal.

## Yang diuji

- `npm test` menjalankan 47 uji. [Uji patungan](../tests/unit/plan.test.ts) memeriksa 360 kombinasi, pembagian rupiah, seluruh item katalog, dan penolakan porsi ganda atau harga sisipan.
- Chrome dalam emulasi layar 320 hingga 1366 piksel menguji perubahan porsi dan pembukaan ulang catatan. Pada layar 390 piksel, bingkai gelas sempat melewati tepi layar 4 piksel. Lebarnya kini dibatasi hingga 90% lebar layar.
- Dalam simulasi dua tab, pemeriksaan visual menemukan pita simulasi menutupi sebagian judul. Jarak atas dialog disesuaikan dan diuji ulang. Gambar di atas diambil dari simulasi lokal.
- Pada keluaran produksi, berkas JS dan CSS yang dirujuk langsung oleh halaman awal turun dari 122.891 menjadi 116.791 byte setelah kompresi gzip lokal pada revisi patungan. Setelah revisi kondisi tempat, ukurannya 116.756 byte. Pengukuran ini tidak mencakup media, model, atau waktu unduh di jaringan seluler.

Kondisi di situs publik hanya berasal dari laporan pengelola yang masih berlaku. Uji di atas memakai data lokal dan tidak mengubah laporan warung.
