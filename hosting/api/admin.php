<?php
declare(strict_types=1);
require_once __DIR__ . '/common.php';

if (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off') {
    fail('Buka panel melalui HTTPS.', 403);
}
$method = $_SERVER['REQUEST_METHOD'];
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST');
    fail('Metode tidak tersedia.', 405);
}
if ($method === 'POST') {
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://' . $_SERVER['HTTP_HOST']) {
        fail('Buka kembali panel dari situs Antheng.', 403);
    }
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json'
        || (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 2048) {
        fail('Format permintaan tidak sesuai.', 400);
    }
}

ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
ini_set('session.gc_maxlifetime', '28800');
session_name('__Host-anthengadmin');
session_set_cookie_params([
    'lifetime' => 0, 'path' => '/', 'secure' => true, 'httponly' => true, 'samesite' => 'Strict',
]);
session_cache_limiter('');
if (!session_start()) fail('Sesi tidak dapat dibuka.', 503);

function resetSession(int $epoch = 0): void {
    if (!session_regenerate_id(true)) fail('Gagal memperbarui sesi.', 503);
    $_SESSION = ['csrf' => bin2hex(random_bytes(32)), 'epoch' => $epoch, 'since' => time()];
}

function sessionInfo(bool $signed, bool $rotate): array {
    return ['signed' => $signed, 'rotate' => $signed && $rotate, 'csrf' => $_SESSION['csrf']];
}

// Penghitung dibatasi ke 4096 slot, tanpa menyimpan alamat IP mentah.
function checkLimit(PDO $db): int {
    $bucket = crc32($_SERVER['REMOTE_ADDR'] ?? '') & 4095;
    $now = time();
    $stmt = $db->prepare('INSERT INTO venue_limits (bucket, since, attempts) VALUES (?, ?, 1)
        ON DUPLICATE KEY UPDATE attempts = IF(since <= ?, 1, LEAST(attempts + 1, 100)),
        since = IF(since <= ?, ?, since)');
    $stmt->execute([$bucket, $now, $now - 300, $now - 300, $now]);
    $stmt = $db->prepare('SELECT attempts, since FROM venue_limits WHERE bucket = ?');
    $stmt->execute([$bucket]);
    $row = $stmt->fetch();
    if ((int) $row['attempts'] > 6) {
        header('Retry-After: ' . max(1, (int) $row['since'] + 300 - $now));
        fail('Terlalu banyak percobaan. Coba lagi dalam lima menit.', 429);
    }
    return $bucket;
}

if (!isset($_SESSION['csrf'])) resetSession();
if ($method === 'POST' && !hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) {
    fail('Sesi berubah. Muat ulang panel.', 403);
}
$db = connection();
$owner = $db->query('SELECT password_hash, epoch, must_change FROM venue_owner WHERE id = 1')->fetch();
if (!$owner) fail('Panel belum disiapkan.', 503);
$epoch = (int) $owner['epoch'];
$rotate = (bool) $owner['must_change'];
$signed = $_SESSION['epoch'] === $epoch && time() - $_SESSION['since'] < 28800;
if (!$signed && $_SESSION['epoch']) resetSession();
if ($method === 'GET') respond(sessionInfo($signed, $rotate));

$input = json_decode(file_get_contents('php://input', false, null, 0, 2049), true, 6);
if (!is_array($input)) fail('Data tidak valid.', 400);
$action = $input['action'] ?? '';
if ($action === 'logout') {
    resetSession();
    respond(sessionInfo(false, false));
}

if ($action === 'login' || $action === 'password') {
    if ($action === 'password' && !$signed) fail('Silakan masuk kembali.', 401);
    $bucket = checkLimit($db);
    $password = $input['password'] ?? null;
    if (!is_string($password) || strlen($password) > 72 || strpos($password, chr(0)) !== false
        || !password_verify($password, $owner['password_hash'])) {
        fail('Kata sandi tidak cocok.', 422);
    }
    $db->prepare('UPDATE venue_limits SET attempts = 0 WHERE bucket = ?')->execute([$bucket]);
    if ($action === 'password') {
        $next = $input['next'] ?? null;
        if (!is_string($next) || strlen(trim($next)) < 12 || strlen($next) > 72
            || strpos($next, chr(0)) !== false || $next === $password) {
            fail('Pilih kata sandi berbeda, minimal 12 karakter dan maksimal 72 byte.', 422);
        }
        $stmt = $db->prepare('UPDATE venue_owner SET password_hash = ?, epoch = epoch + 1,
            must_change = 0 WHERE id = 1 AND epoch = ?');
        $stmt->execute([password_hash($next, PASSWORD_DEFAULT), $epoch]);
        if (!$stmt->rowCount()) fail('Kata sandi sudah berubah. Silakan masuk kembali.', 401);
        $epoch++;
        $rotate = false;
    }
    resetSession($epoch);
    respond(sessionInfo(true, $rotate));
}
if (!$signed) fail('Sesi berakhir. Silakan masuk kembali.', 401);
if ($rotate) fail('Ganti kata sandi awal lebih dulu.', 403);
if ($action !== 'set') fail('Tindakan tidak tersedia.', 400);
$id = $input['id'] ?? null;
$status = $input['status'] ?? '';
$version = $input['version'] ?? null;
if (!in_array($id, AREA_IDS, true) || !in_array($status, [...STATES, 'unknown'], true)
    || !is_int($version) || $version < 0) {
    fail('Periksa area dan statusnya.', 422);
}

// Satu penulisan bersyarat mencegah panel lama menimpa hasil pemeriksaan baru.
$stmt = $db->prepare('UPDATE venue_areas SET state = ?, checked_at = ?, revision = revision + 1
    WHERE area_id = ? AND revision = ? AND EXISTS (SELECT 1 FROM venue_owner WHERE id = 1 AND epoch = ?)');
$clear = $status === 'unknown';
$stmt->execute([$clear ? null : $status, $clear ? null : time(), $id, $version, $epoch]);
if (!$stmt->rowCount()) fail('Area sudah diperbarui. Periksa kondisi terbaru.', 409);
respond(snapshot($db));
