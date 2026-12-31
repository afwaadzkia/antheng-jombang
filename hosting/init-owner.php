<?php
declare(strict_types=1);

// Khusus terminal privat saat pemasangan awal. Jangan unggah ke document root.
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
if ($argc !== 2 || !is_file($argv[1])) {
    fwrite(STDERR, "Berikan jalur berkas konfigurasi privat.\n");
    exit(1);
}
try {
    $config = require $argv[1];
    $db = new PDO($config['dsn'], $config['user'], $config['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    ]);
    if ($db->query('SELECT id FROM venue_owner WHERE id = 1')->fetchColumn()) {
        fwrite(STDERR, "Akun sudah ada. Pengaturan dipertahankan.\n");
        exit(1);
    }
    $initial = implode('-', str_split(bin2hex(random_bytes(12)), 4));
    $stmt = $db->prepare('INSERT INTO venue_owner (id, password_hash, must_change) VALUES (1, ?, 1)');
    $stmt->execute([password_hash($initial, PASSWORD_DEFAULT)]);
    fwrite(STDOUT, "Simpan sandi awal ini secara privat dan ganti setelah masuk.\n" . $initial . "\n");
} catch (Throwable $e) {
    fwrite(STDERR, "Gagal membuat akun. Periksa koneksi, hak akses dan tabel.\n");
    exit(1);
}
