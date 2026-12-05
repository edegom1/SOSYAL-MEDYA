<?php
/**
 * 4E Yazılım CMS — güvenlik katmanı.
 * Başlıklar (CSP, HSTS…), host doğrulama, aynı-kaynak (Origin) denetimi, TOTP ile iki adımlı doğrulama,
 * parola ilkesi ve kurulum kodu burada toplanır.
 */

function is_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || (($_SERVER['SERVER_PORT'] ?? '') === '443');
}

/** Geçerli bir Host başlığı değilse isteği reddeder (host-header zehirlenmesi). */
function security_boot(): void
{
    if (PHP_SAPI === 'cli') return;
    $h = (string) ($_SERVER['HTTP_HOST'] ?? '');
    if ($h !== '' && !preg_match('~^(\[[0-9a-f:.]+\]|[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?)(:\d{1,5})?$~i', $h)) {
        http_response_code(400);
        exit('Bad Request');
    }
    header_remove('X-Powered-By');
    send_security_headers(false);
}

function csp_nonce(): string
{
    static $n = null;
    return $n ??= rtrim(strtr(base64_encode(random_bytes(16)), '+/', '-_'), '=');
}

/** Ön yüz: satır içi betik yok (GA4 dahil harici dosyadan yüklenir). Yönetim: nonce'lu. */
function send_security_headers(bool $admin): void
{
    if (headers_sent()) return;
    $ga = 'https://www.googletagmanager.com';
    $gaImg = 'https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com';
    if ($admin) {
        $csp = "default-src 'self'; script-src 'self' 'nonce-" . csp_nonce() . "'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            . "font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self'; "
            . "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
    } else {
        $csp = "default-src 'self'; script-src 'self' $ga; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            . "font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https://i.ytimg.com $gaImg; "
            . "connect-src 'self' $gaImg; media-src 'self'; frame-src 'self' https://www.youtube-nocookie.com; manifest-src 'self'; "
            . "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
    }
    if (is_https()) {
        $csp .= '; upgrade-insecure-requests';
        header('Strict-Transport-Security: max-age=31536000');
    }
    header('Content-Security-Policy: ' . $csp);
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
    header('Cross-Origin-Opener-Policy: same-origin');
    header('Cross-Origin-Resource-Policy: same-site');
    header('X-Permitted-Cross-Domain-Policies: none');
}

/** POST isteği aynı siteden mi geliyor? (Origin / Referer denetimi, CSRF'e ikinci katman.) */
function same_origin_request(): bool
{
    $src = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($src === '') $src = (string) ($_SERVER['HTTP_REFERER'] ?? '');
    if ($src === '') return true; // eski tarayıcı / gizlilik eklentisi: jeton denetimi yine de yapılır
    if ($src === 'null') return false;
    $h = strtolower((string) parse_url($src, PHP_URL_HOST));
    if ($h === '') return false;
    $own = strtolower(preg_replace('~:\d+$~', '', (string) ($_SERVER['HTTP_HOST'] ?? '')));
    $cfg = strtolower((string) parse_url(base_url(), PHP_URL_HOST));
    $alt = preg_replace('~^www\.~', '', $cfg);
    return $h === $own || $h === $cfg || $h === $alt || $h === 'www.' . $alt;
}

/* ---------- parola ilkesi ---------- */

function password_problem(string $pw): string
{
    if (mb_strlen($pw) < 12) return 'Şifre en az 12 karakter olmalı.';
    if (!preg_match('~[a-zçğıöşü]~u', $pw) || !preg_match('~[A-ZÇĞİÖŞÜ0-9]~u', $pw)) return 'Şifre küçük harf ile birlikte büyük harf veya rakam içermeli.';
    if (preg_match('~^(.)\1+$~u', $pw) || in_array(mb_strtolower($pw), ['123456789012', 'passwordpassword', 'qwertyuiop12', '4eyazilim1234'], true)) return 'Bu şifre çok kolay tahmin edilir.';
    return '';
}

/* ---------- kurulum kodu (ilk yönetici hesabının ele geçirilmesini önler) ---------- */

function setup_code_file(): string { return dirname(cfg('db_path')) . '/kurulum-kodu.txt'; }

function setup_code(): string
{
    $f = setup_code_file();
    if (!is_dir(dirname($f))) @mkdir(dirname($f), 0750, true);
    if (!is_file($f)) { @file_put_contents($f, strtoupper(bin2hex(random_bytes(5))) . "\n", LOCK_EX); @chmod($f, 0640); }
    return trim((string) @file_get_contents($f));
}

function setup_code_valid(string $given): bool
{
    $real = setup_code();
    return $real !== '' && hash_equals(strtoupper($real), strtoupper(trim($given)));
}

/* ---------- TOTP (RFC 6238) — Google Authenticator / Microsoft Authenticator / Authy ---------- */

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function b32_encode(string $bin): string
{
    $bits = ''; foreach (str_split($bin) as $c) $bits .= str_pad(decbin(ord($c)), 8, '0', STR_PAD_LEFT);
    $out = ''; foreach (str_split($bits, 5) as $chunk) $out .= B32[bindec(str_pad($chunk, 5, '0'))];
    return $out;
}

function b32_decode(string $s): string
{
    $s = strtoupper(preg_replace('~[^A-Z2-7]~i', '', $s));
    $bits = ''; foreach (str_split($s) as $c) $bits .= str_pad(decbin(strpos(B32, $c)), 5, '0', STR_PAD_LEFT);
    $out = ''; foreach (str_split($bits, 8) as $byte) if (strlen($byte) === 8) $out .= chr(bindec($byte));
    return $out;
}

function totp_new_secret(): string { return b32_encode(random_bytes(20)); }

function totp_code(string $secret, int $counter): string
{
    $h = hash_hmac('sha1', pack('J', $counter), b32_decode($secret), true);
    $o = ord($h[19]) & 15;
    $n = ((ord($h[$o]) & 0x7f) << 24) | (ord($h[$o + 1]) << 16) | (ord($h[$o + 2]) << 8) | ord($h[$o + 3]);
    return str_pad((string) ($n % 1000000), 6, '0', STR_PAD_LEFT);
}

/** Kod doğruysa kullanılan zaman adımını döndürür (tekrar kullanımı engellemek için), değilse null. ±1 adım toleranslı. */
function totp_verify(string $secret, string $code, int $lastUsed = 0): ?int
{
    $code = preg_replace('~\D~', '', $code);
    if (strlen($code) !== 6) return null;
    $now = intdiv(time(), 30);
    for ($i = -1; $i <= 1; $i++) {
        $c = $now + $i;
        if ($c > $lastUsed && hash_equals(totp_code($secret, $c), $code)) return $c;
    }
    return null;
}

function totp_uri(string $secret, string $account): string
{
    $issuer = setting('site_name', '4E Yazılım');
    return 'otpauth://totp/' . rawurlencode($issuer . ':' . $account) . '?secret=' . $secret . '&issuer=' . rawurlencode($issuer) . '&algorithm=SHA1&digits=6&period=30';
}

/** 8 adet tek kullanımlık kurtarma kodu üretir: [düz metin liste, saklanacak hash JSON]. */
function recovery_codes_new(): array
{
    $plain = []; $hash = [];
    for ($i = 0; $i < 8; $i++) {
        $c = strtoupper(bin2hex(random_bytes(2))) . '-' . strtoupper(bin2hex(random_bytes(2)));
        $plain[] = $c; $hash[] = hash('sha256', $c);
    }
    return [$plain, json_encode($hash)];
}

function recovery_code_use(int $uid, string $given): bool
{
    $given = strtoupper(trim($given));
    if (!preg_match('~^[0-9A-F]{4}-[0-9A-F]{4}$~', $given)) return false;
    $st = db()->prepare('SELECT totp_recovery FROM users WHERE id = ?'); $st->execute([$uid]);
    $list = json_decode((string) $st->fetchColumn(), true) ?: [];
    $h = hash('sha256', $given);
    foreach ($list as $i => $x) if (hash_equals($x, $h)) {
        unset($list[$i]);
        db()->prepare('UPDATE users SET totp_recovery = ? WHERE id = ?')->execute([json_encode(array_values($list)), $uid]);
        return true;
    }
    return false;
}

/** Güvenlik olaylarını storage/logs/guvenlik.log dosyasına yazar (giriş, hata, 2FA değişikliği). */
function security_log(string $event, string $detail = ''): void
{
    $dir = dirname(cfg('db_path')) . '/logs';
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $f = $dir . '/guvenlik.log';
    if (is_file($f) && filesize($f) > 1048576) @rename($f, $f . '.1');
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '-');
    $line = date('Y-m-d H:i:s') . "\t$ip\t$event\t" . preg_replace('~[\r\n\t]+~', ' ', mb_substr($detail, 0, 200)) . "\n";
    @file_put_contents($f, $line, FILE_APPEND | LOCK_EX);
}
