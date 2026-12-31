<?php
declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");

const AREA_IDS = ['teras', 'halaman', 'teras-belakang', 'selasar', 'indoor'];
const STATES = ['open', 'limited', 'full', 'closed'];
const TTL_SECONDS = 600;

function respond(array $body, int $code = 200): void {
    http_response_code($code);
    echo json_encode($body, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $code): void {
    respond(['error' => $message], $code);
}

set_exception_handler(static function (Throwable $error): void {
    error_log('Antheng status service: ' . get_class($error) . ' ' . $error->getCode());
    fail('Layanan kondisi sedang tidak tersedia. Coba lagi sebentar.', 503);
});

function connection(): PDO {
    $settings = require dirname(__DIR__, 2) . '/.antheng-kondisi/config.php';
    return new PDO($settings['dsn'], $settings['user'], $settings['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
}

// Jangan kirim status kedaluwarsa, identitas pengguna, atau data sesi ke pengunjung.
function snapshot(PDO $db): array {
    $items = $db->query('SELECT area_id, state, checked_at, revision FROM venue_areas')->fetchAll();
    $now = time();
    $rows = [];
    foreach ($items as $item) {
        if (!in_array($item['area_id'], AREA_IDS, true)) continue;
        $checked = (int) $item['checked_at'];
        $valid = $checked > 0 && $checked <= $now && $now - $checked < TTL_SECONDS
            && in_array($item['state'], STATES, true);
        $rows[] = [
            'id' => $item['area_id'],
            'status' => $valid ? $item['state'] : null,
            'at' => $valid ? $checked : null,
            'version' => (int) $item['revision'],
        ];
    }
    return ['now' => $now, 'areas' => $rows];
}
