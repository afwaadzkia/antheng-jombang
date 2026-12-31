# Pemasangan panel kondisi area

Satu situs, satu akun pengelola, lima area. Panel memerlukan HTTPS, PHP 8 dengan PDO MySQL dan sesi, serta MySQL atau MariaDB. Kode aplikasi pengunjung dan admin dibangun dengan Vite. Gunakan mode ini hanya untuk layanan yang dikelola staf. Demo lomba tetap dapat dijalankan dengan `npm run dev:panggung` dan IndexedDB.

## Persiapan pertama

1. Buat basis data khusus dan pengguna baru di cPanel. Beri pengguna tersebut hak SELECT, INSERT dan UPDATE hanya pada basis data ini. Impor [schema.sql](schema.sql) dengan akun pemasangan yang memiliki hak membuat tabel. Kelima area dimulai tanpa laporan.
2. Buat direktori privat `.antheng-kondisi` di folder induk dari document root, di luar seluruh direktori publik. Batasi akses untuk pemilik akun hosting. API membaca `dirname(__DIR__, 2) . '/.antheng-kondisi/config.php'` dari `api/common.php`. Jika lokasi hosting berbeda, sesuaikan jalur tersebut. Jangan simpan konfigurasi dalam Git, folder situs, atau variabel frontend.
3. Isi berkas privat `config.php` dengan struktur berikut, menggunakan nilai dari hosting.

```php
<?php
return [
    'dsn' => 'mysql:host=localhost;dbname=NAMA_DATABASE;charset=utf8mb4',
    'user' => 'PENGGUNA_DATABASE',
    'password' => 'SANDI_DATABASE',
];
```

4. Dari terminal privat, jalankan `php hosting/init-owner.php /jalur/privat/config.php` satu kali setelah impor. Jalankan di luar direktori web. Simpan sandi awal yang dicetak sekali itu di pengelola kata sandi. Skrip berhenti jika pemilik sudah ada. Jangan sertakan sandi atau keluaran terminal dalam bukti pengujian.
5. Bangun aplikasi dan pasang berkas sesuai panduan di bawah. Masuk melalui `/admin/`, isi kembali sandi awal di bagian **Kata sandi saat ini**, lalu simpan sandi baru. Mengganti sandi mengakhiri akses sesi lain.

## Rilis

- Jalankan `npm ci`, `npm test`, dan `npm run build:live`. Periksa PHP dengan `php -l` pada setiap berkas di `hosting/api/`.
- Unggah isi `hosting/api/` ke `api/` pada document root dan isi `dist-live/assets/` ke `assets/`. Pastikan server memproses PHP. Salin `hosting/admin.htaccess` sebagai `admin/.htaccess` dan `hosting/cpanel-assets.htaccess` sebagai `assets/.htaccess`. Jika sudah ada konfigurasi lain, gabungkan aturan yang dibutuhkan. Sesuaikan tujuan pengalihan HTTPS untuk domain lain.
- Unggah `dist-live/admin/index.html` dan terakhir `dist-live/index.html` ke jalur yang sama di situs. Pertahankan aset versi lama untuk tab yang masih terbuka. Simpan skrip inisialisasi dan skema SQL di luar document root.
- Periksa bahwa `GET /api/kondisi.php` mengembalikan lima area, `/admin/` meminta login, dan perubahan staf terlihat di browser tamu. Gunakan database terpisah untuk data percobaan. Jangan cache API atau halaman admin. Ketika tidak ada koneksi, tampilan kembali ke kondisi tidak diketahui.

## Perilaku layanan

Tab aktif membaca laporan setiap tiga detik setelah respons terakhir dan segera ketika kembali ke layar. Saat gagal, permintaan berikutnya diberi jeda lebih panjang. Tiap area memiliki nomor revisi. Jika laporan berubah sejak panel membacanya, server menolak kiriman yang sudah usang dengan HTTP 409. Periksa ulang sebelum menyimpan kembali.

Sesi admin berlaku maksimal delapan jam. Permintaan perubahan memerlukan sesi, asal situs yang sama dan token CSRF. Batas percobaan sandi berlaku selama lima menit per kelompok alamat jaringan. Kode PHP menulis waktu di server dan mengabaikan laporan yang berumur 600 detik atau lebih. API pengunjung hanya mengirim waktu server, ID area, kondisi, waktu pengecekan dan nomor revisi.
