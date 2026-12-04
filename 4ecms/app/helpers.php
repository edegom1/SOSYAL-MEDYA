<?php
/** Genel yardımcılar: yapılandırma, URL, güvenlik, şablon, önbellek, e-posta, IndexNow. */

function cfg(string $k)
{
    static $c = null;
    $c ??= require __DIR__ . '/config.php';
    return $c[$k] ?? null;
}

function e($s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

/** Türkçe karakter uyumlu SEF slug üretir: "Web Sitesi Tasarımı" -> "web-sitesi-tasarimi" */
function slugify(string $s): string
{
    $map = ['ç'=>'c','Ç'=>'c','ğ'=>'g','Ğ'=>'g','ı'=>'i','I'=>'i','İ'=>'i','ö'=>'o','Ö'=>'o','ş'=>'s','Ş'=>'s','ü'=>'u','Ü'=>'u','â'=>'a','î'=>'i','û'=>'u','&'=>' ve '];
    $s = str_replace(["'", '’', '‘', '`'], '', $s);
    $s = strtr($s, $map);
    $s = mb_strtolower($s, 'UTF-8');
    $s = preg_replace('~[^a-z0-9]+~', '-', $s);
    return trim(preg_replace('~-+~', '-', $s), '-');
}

function base_url(): string
{
    $u = cfg('site_url') ?: setting('site_url', '');
    if ($u) return rtrim($u, '/');
    $host = (string) ($_SERVER['HTTP_HOST'] ?? '');
    if (!preg_match('~^[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?(:\d{1,5})?$~i', $host)) $host = 'localhost';
    return (is_https() ? 'https' : 'http') . '://' . $host;
}

function url(string $path = '/'): string
{
    if (preg_match('~^(https?:|mailto:|tel:|#)~', $path)) return $path;
    return '/' . ltrim($path, '/');
}

function abs_url(string $path = '/'): string
{
    if (preg_match('~^https?:~', $path)) return $path;
    return base_url() . url($path);
}

function asset(string $p): string
{
    $f = __DIR__ . '/../assets/' . $p;
    $v = is_file($f) ? substr((string) filemtime($f), -6) : '1';
    return '/assets/' . $p . '?v=' . $v;
}

function media_url(?string $file): string
{
    if (!$file) return '';
    if (preg_match('~^(https?:)?/~', $file)) return $file;
    return '/uploads/' . $file;
}

function redirect_to(string $to, int $code = 302): never
{
    header('Location: ' . $to, true, $code);
    exit;
}

function request_path(): string
{
    $p = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $p = rawurldecode($p);
    return $p;
}

function is_post(): bool { return ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST'; }

/* ---------- oturum & güvenlik ---------- */

function start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $https = is_https();
    $dir = dirname(cfg('db_path')) . '/sessions'; // paylaşımlı sunucuda ortak /tmp yerine korumalı klasör
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    if (is_dir($dir) && is_writable($dir)) session_save_path($dir);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');
    ini_set('session.cookie_httponly', '1');
    ini_set('session.gc_maxlifetime', '7200');
    session_name($https ? '__Host-4esid' : '4esid');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => $https]);
    session_start();

    $now = time();
    if (!empty($_SESSION['uid'])) {
        $ua = hash('sha256', (string) ($_SERVER['HTTP_USER_AGENT'] ?? ''));
        $_SESSION['ua'] ??= $ua; $_SESSION['born'] ??= $now; $_SESSION['last'] ??= $now; $_SESSION['rot'] ??= $now;
        if ($_SESSION['ua'] !== $ua || $now - $_SESSION['last'] > 7200 || $now - $_SESSION['born'] > 43200) {
            // boşta kalma (2 sa), mutlak süre (12 sa) veya tarayıcı değişimi: oturumu bitir
            $_SESSION = []; session_regenerate_id(true);
            return;
        }
        $_SESSION['last'] = $now;
        if ($now - $_SESSION['rot'] > 900) { session_regenerate_id(true); $_SESSION['rot'] = $now; }
    }
}

function csrf_token(): string
{
    start_session();
    return $_SESSION['csrf'] ??= bin2hex(random_bytes(16));
}

function csrf_field(): string { return '<input type="hidden" name="_csrf" value="' . e(csrf_token()) . '">'; }

function csrf_check(): void
{
    start_session();
    if (!same_origin_request()) { http_response_code(403); exit('Güvenlik denetimi: istek bu siteden gelmiyor.'); }
    if (!hash_equals($_SESSION['csrf'] ?? '', (string) ($_POST['_csrf'] ?? ''))) {
        http_response_code(419);
        exit('Oturum süresi doldu. Lütfen sayfayı yenileyip tekrar deneyin.');
    }
}

function flash(?string $msg = null, string $type = 'ok')
{
    start_session();
    if ($msg !== null) { $_SESSION['flash'][] = [$type, $msg]; return null; }
    $f = $_SESSION['flash'] ?? [];
    unset($_SESSION['flash']);
    return $f;
}

function current_user(): ?array
{
    start_session();
    if (empty($_SESSION['uid'])) return null;
    static $u = false;
    if ($u === false) {
        $st = db()->prepare('SELECT id, name, email FROM users WHERE id = ?');
        $st->execute([$_SESSION['uid']]);
        $u = $st->fetch() ?: null;
    }
    return $u;
}

/* ---------- şablon ---------- */

function view(string $tpl, array $vars = []): string
{
    extract($vars, EXTR_SKIP | EXTR_REFS); // REFS: şablonlar $seo değişikliklerini (JSON-LD) yukarı taşıyabilsin
    ob_start();
    require __DIR__ . '/../templates/' . $tpl . '.php';
    return ob_get_clean();
}

function partial(string $name, array $vars = []): void { echo view('partials/' . $name, $vars); }

function icon(string $name): string
{
    $p = [
        'web' => '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 8h18M8 21h8M12 18v3"/>',
        'mobile' => '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
        'game' => '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.2 2.2L9 15h6l1.8 2.2A3 3 0 0 0 22 15l-.7-6.4A4 4 0 0 0 17.3 5z"/>',
        'cart' => '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8a2 2 0 0 0 2-1.5L22 7H6"/>',
        'social' => '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/>',
        'tool' => '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
        'star' => '<path d="M12 2l3 6 6 .9-4.5 4.3 1 6.3L12 16.8 6.5 19.5l1-6.3L3 8.9 9 8z"/>',
        'ai' => '<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>',
        'search' => '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
        'menu' => '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
        'calendar' => '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
        'shield' => '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
        'arrow' => '<path d="M5 12h14M13 6l6 6-6 6"/>',
        'check' => '<path d="M5 12l5 5L20 7"/>',
        'x' => '<path d="M6 6l12 12M18 6L6 18"/>',
        'phone' => '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
        'mail' => '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
        'whatsapp' => '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"/>',
        'pin' => '<path d="M12 22s8-6 8-13a8 8 0 0 0-16 0c0 7 8 13 8 13z"/><circle cx="12" cy="9" r="3"/>',
        'instagram' => '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
        'up' => '<path d="M12 19V5M5 12l7-7 7 7"/>',
    ];
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' . ($p[$name] ?? $p['star']) . '</svg>';
}

/** "Başlık | açıklama" satırlarını [başlık, açıklama] dizisine çevirir. */
function pairs($lines): array
{
    $out = [];
    foreach ((array) $lines as $l) {
        $l = trim((string) $l);
        if ($l === '') continue;
        $p = array_map('trim', explode('|', $l, 2));
        $out[] = [$p[0], $p[1] ?? ''];
    }
    return $out;
}

function list_lines($v): array
{
    if (is_array($v)) return array_values(array_filter(array_map('trim', $v), 'strlen'));
    return array_values(array_filter(array_map('trim', preg_split('~\R~', (string) $v)), 'strlen'));
}

function excerpt(string $html, int $len = 160): string
{
    $t = trim(preg_replace('~\s+~u', ' ', html_entity_decode(strip_tags($html), ENT_QUOTES, 'UTF-8')));
    if (mb_strlen($t) <= $len) return $t;
    $cut = mb_substr($t, 0, $len);
    $cut = preg_replace('~\s+\S*$~u', '', $cut);
    return rtrim($cut, ' ,.;:') . '…';
}

/** H2/H3 başlıklara id ekler ve içindekiler tablosu döndürür. */
function add_heading_ids(string $html, array &$toc = []): string
{
    $used = [];
    return preg_replace_callback('~<(h[23])([^>]*)>(.*?)</\1>~is', function ($m) use (&$toc, &$used) {
        if (preg_match('~\bid=~', $m[2])) return $m[0];
        $text = trim(strip_tags($m[3]));
        $id = slugify($text) ?: 'baslik';
        $base = $id; $i = 2;
        while (isset($used[$id])) $id = $base . '-' . $i++;
        $used[$id] = 1;
        $toc[] = ['level' => strtolower($m[1]), 'id' => $id, 'text' => $text];
        return "<{$m[1]}{$m[2]} id=\"$id\">{$m[3]}</{$m[1]}>";
    }, $html);
}

function tr_date(?string $d): string
{
    if (!$d) return '';
    $ay = ['', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    $t = strtotime($d);
    return date('j', $t) . ' ' . $ay[(int) date('n', $t)] . ' ' . date('Y', $t);
}

function phone_href(string $p): string
{
    $d = preg_replace('~\D~', '', $p);
    if (str_starts_with($d, '0')) $d = '90' . substr($d, 1);
    return '+' . $d;
}

function whatsapp_url(string $text = ''): string
{
    $n = ltrim(phone_href(setting('whatsapp', setting('phone'))), '+');
    return 'https://wa.me/' . $n . ($text ? '?text=' . rawurlencode($text) : '');
}

/* ---------- tam sayfa önbelleği ---------- */

function cache_file(string $path): string
{
    return cfg('cache_dir') . '/' . sha1($path) . '.html';
}

function cache_get(string $path): ?string
{
    if (setting('cache_enabled', '1') !== '1') return null;
    $f = cache_file($path);
    if (is_file($f) && filemtime($f) > time() - 86400) return file_get_contents($f);
    return null;
}

function cache_put(string $path, string $html): void
{
    if (setting('cache_enabled', '1') !== '1') return;
    if (!is_dir(cfg('cache_dir'))) mkdir(cfg('cache_dir'), 0775, true);
    @file_put_contents(cache_file($path), $html, LOCK_EX);
}

function cache_clear(): int
{
    $n = 0;
    foreach (glob(cfg('cache_dir') . '/*.html') ?: [] as $f) { @unlink($f); $n++; }
    return $n;
}

/* ---------- YouTube: kanalın son videoları (sunucu tarafında çekilir, önbelleğe alınır) ---------- */

function youtube_http(string $url): ?string
{
    $u = parse_url($url);
    if (($u['scheme'] ?? '') !== 'https' || !in_array(strtolower($u['host'] ?? ''), ['www.youtube.com', 'youtube.com'], true)) return null; // SSRF koruması
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 3, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_MAXFILESIZE => 5242880, CURLOPT_TIMEOUT => 6, CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_USERAGENT => 'Mozilla/5.0 (compatible; 4EYazilimBot/1.0)', CURLOPT_HTTPHEADER => ['Accept-Language: tr-TR,tr;q=0.9'], CURLOPT_COOKIE => 'CONSENT=YES+1; SOCS=CAI']);
        $r = curl_exec($ch); $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
        return ($r !== false && $code === 200) ? (string) $r : null;
    }
    $r = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 6, 'user_agent' => 'Mozilla/5.0 (compatible; 4EYazilimBot/1.0)']]));
    return $r === false ? null : $r;
}

/** RSS metninden [['id'=>, 'title'=>, 'date'=>], ...] çıkarır. */
function youtube_parse_feed(string $xml, int $limit = 6): array
{
    $out = [];
    $prev = libxml_use_internal_errors(true);
    if (stripos($xml, '<!DOCTYPE') !== false || stripos($xml, '<!ENTITY') !== false) return [];
    $x = simplexml_load_string($xml, 'SimpleXMLElement', LIBXML_NONET);
    libxml_use_internal_errors($prev);
    if (!$x) return [];
    $ns = $x->getNamespaces(true);
    foreach ($x->entry as $en) {
        $yt = isset($ns['yt']) ? $en->children($ns['yt']) : null;
        $id = $yt ? (string) $yt->videoId : '';
        if (!preg_match('~^[A-Za-z0-9_-]{11}$~', $id)) continue;
        $out[] = ['id' => $id, 'title' => trim((string) $en->title), 'date' => substr((string) $en->published, 0, 10)];
        if (count($out) >= $limit) break;
    }
    return $out;
}

/**
 * https://www.youtube.com/@kullaniciadi adresinden son videoları döndürür. Başarısızlıkta [] verir (sayfa yine çalışır).
 * Sonuç storage/cache/yt-*.json içinde 6 saat (başarısızlıkta 20 dk) saklanır.
 */
function youtube_latest(string $channelUrl, int $limit = 6): array
{
    if (!preg_match('~^https?://(?:www\.|m\.)?youtube\.com/(@[A-Za-z0-9._-]+|channel/UC[A-Za-z0-9_-]{22})/?~', trim($channelUrl), $m)) return [];
    $key = $m[1];
    $dir = cfg('cache_dir');
    $f = $dir . '/yt-' . sha1($key) . '.json';
    if (is_file($f)) {
        $c = json_decode((string) file_get_contents($f), true);
        if (is_array($c) && ($c['t'] ?? 0) > time() - (empty($c['videos']) ? 1200 : 21600)) {
            if (empty($c['videos'])) $GLOBALS['no_page_cache'] = true;
            return array_slice($c['videos'], 0, $limit);
        }
    }
    $videos = [];
    $cid = str_starts_with($key, 'channel/') ? substr($key, 8) : '';
    if (!$cid) {
        $html = youtube_http('https://www.youtube.com/' . $key);
        if ($html && (preg_match('~"(?:channelId|externalId)":"(UC[A-Za-z0-9_-]{22})"~', $html, $mm) || preg_match('~youtube\.com/channel/(UC[A-Za-z0-9_-]{22})~', $html, $mm))) $cid = $mm[1];
    }
    if ($cid) {
        $xml = youtube_http('https://www.youtube.com/feeds/videos.xml?channel_id=' . $cid);
        if ($xml) $videos = youtube_parse_feed($xml, 12);
    }
    if (!is_dir($dir)) @mkdir($dir, 0775, true);
    @file_put_contents($f, json_encode(['t' => time(), 'videos' => $videos], JSON_UNESCAPED_UNICODE), LOCK_EX);
    if (!$videos) $GLOBALS['no_page_cache'] = true;
    return array_slice($videos, 0, $limit);
}

/* ---------- hızlı indeksleme: IndexNow (Bing, Yandex, Seznam, Naver) ---------- */

function indexnow_key(): string
{
    $k = setting('indexnow_key');
    if (!$k) { $k = bin2hex(random_bytes(16)); set_setting('indexnow_key', $k); }
    return $k;
}

/** Değişen URL'leri arama motorlarına anında bildirir. Hata olursa sessizce geçer. */
function indexnow_ping(array $paths): bool
{
    if (setting('indexnow_enabled', '1') !== '1' || !$paths) return false;
    $host = parse_url(base_url(), PHP_URL_HOST);
    if (!$host || in_array($host, ['localhost', '127.0.0.1'], true)) return false;
    $payload = json_encode([
        'host' => $host,
        'key' => indexnow_key(),
        'keyLocation' => base_url() . '/' . indexnow_key() . '.txt',
        'urlList' => array_values(array_map('abs_url', $paths)),
    ]);
    $ctx = stream_context_create(['http' => [
        'method' => 'POST', 'timeout' => 4, 'ignore_errors' => true,
        'header' => "Content-Type: application/json; charset=utf-8\r\n", 'content' => $payload,
    ]]);
    $ok = @file_get_contents('https://api.indexnow.org/indexnow', false, $ctx) !== false;
    set_setting('indexnow_last', date('Y-m-d H:i') . ' — ' . count($paths) . ' URL' . ($ok ? '' : ' (yanıt alınamadı)'));
    return $ok;
}

/* ---------- e-posta ---------- */

function send_mail(string $to, string $subject, string $body, string $replyTo = ''): bool
{
    if (!$to) return false;
    $from = 'noreply@' . (parse_url(base_url(), PHP_URL_HOST) ?: 'localhost');
    $fromName = preg_replace('~[\r\n<>"]+~', ' ', (string) setting('site_name', '4E Yazılım'));
    $to = preg_replace('~[\r\n,;]+~', '', $to);
    $headers = "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nFrom: $fromName <$from>\r\n";
    if ($replyTo && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) $headers .= "Reply-To: $replyTo\r\n";
    return @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers);
}

/* ---------- görsel yükleme ---------- */

/** Yüklenen görseli doğrular, WebP'ye çevirir (gd varsa), uploads/YYYY/MM altına kaydeder. */
function handle_upload(array $f, string $alt = ''): ?string
{
    if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) return null;
    if ($f['size'] > cfg('max_upload_mb') * 1024 * 1024) throw new RuntimeException('Dosya çok büyük.');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
    $ok = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif', 'image/svg+xml' => 'svg'];
    if (!isset($ok[$mime])) throw new RuntimeException('Sadece JPG, PNG, WebP, GIF veya SVG yükleyebilirsiniz.');
    if ($mime !== 'image/svg+xml') {
        $info = @getimagesize($f['tmp_name']);
        if (!$info || $info[0] < 1 || $info[1] < 1 || $info[0] * $info[1] > 50000000) throw new RuntimeException('Geçersiz veya çok büyük görsel.');
    }
    $dir = date('Y/m');
    $abs = cfg('upload_dir') . '/' . $dir;
    if (!is_dir($abs)) mkdir($abs, 0775, true);
    $name = slugify(pathinfo($f['name'], PATHINFO_FILENAME)) ?: 'gorsel';
    $name .= '-' . substr(bin2hex(random_bytes(3)), 0, 6);
    $w = $h = null;
    if ($mime === 'image/svg+xml') {
        $svg = file_get_contents($f['tmp_name']);
        if (preg_match('~<\s*(script|foreignObject|iframe|embed|object|audio|video|animate|set|handler|listener)\b|<!(DOCTYPE|ENTITY)|\bon\w+\s*=|(java|vb)script:|data:\s*text/html|(href|src)\s*=\s*["\']\s*(https?:|//|data:)|@import|url\(\s*["\']?\s*(https?:|//|data:)~i', $svg))
            throw new RuntimeException('Güvensiz SVG (betik, harici bağlantı veya gömülü içerik içeriyor).');
        $file = "$dir/$name.svg";
        file_put_contents(cfg('upload_dir') . '/' . $file, $svg);
        @chmod(cfg('upload_dir') . '/' . $file, 0644);
    } elseif (function_exists('imagewebp') && $mime !== 'image/gif') {
        $src = match ($mime) { 'image/jpeg' => @imagecreatefromjpeg($f['tmp_name']), 'image/png' => @imagecreatefrompng($f['tmp_name']), default => @imagecreatefromwebp($f['tmp_name']) };
        if (!$src) throw new RuntimeException('Görsel okunamadı veya bozuk.');
        $w = imagesx($src); $h = imagesy($src);
        if ($w > 1920) { $nw = 1920; $nh = (int) round($h * 1920 / $w); $dst = imagecreatetruecolor($nw, $nh); imagealphablending($dst, false); imagesavealpha($dst, true); imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h); $src = $dst; $w = $nw; $h = $nh; }
        imagepalettetotruecolor($src); imagealphablending($src, true); imagesavealpha($src, true);
        $file = "$dir/$name.webp";
        imagewebp($src, cfg('upload_dir') . '/' . $file, 82);
    } else {
        $file = "$dir/$name." . $ok[$mime];
        move_uploaded_file($f['tmp_name'], cfg('upload_dir') . '/' . $file);
        [$w, $h] = @getimagesize(cfg('upload_dir') . '/' . $file) ?: [null, null];
    }
    db()->prepare('INSERT INTO media (file, alt, width, height, size) VALUES (?,?,?,?,?)')
        ->execute([$file, $alt, $w, $h, @filesize(cfg('upload_dir') . '/' . $file)]);
    return $file;
}

/* ---------- oynanabilir oyun yükleme (HTML5 / WebGL) ---------- */

/**
 * .zip (HTML5/Unity WebGL/Godot/Construct çıktısı) veya tek .html dosyasını /oyunlar/{slug}/ altına kurar.
 * Yalnızca güvenli uzantılar açılır, PHP vb. dosyalar atlanır. Başarıda oyunun adresini döndürür.
 */
function install_game(array $f, string $slug): string
{
    if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        $max = ini_get('upload_max_filesize');
        throw new RuntimeException(in_array($f['error'] ?? 0, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)
            ? "Dosya sunucunun izin verdiği boyuttan ($max) büyük. Hosting panelinden upload_max_filesize ve post_max_size değerlerini artırın." : 'Dosya yüklenemedi.');
    }
    $slug = slugify($slug) ?: 'oyun';
    $root = dirname(__DIR__) . '/oyunlar';
    if (!is_dir($root)) mkdir($root, 0775, true);
    if (!is_file("$root/.htaccess")) file_put_contents("$root/.htaccess", "Options -Indexes\n<FilesMatch \"\\.(php|phtml|phar|php[0-9]|cgi|pl|py|sh)$\">\n  Require all denied\n</FilesMatch>\nAddType application/wasm .wasm\nAddType application/octet-stream .data .unityweb\n<IfModule mod_headers.c>\n  <FilesMatch \"\\.(js|wasm|data|unityweb)\\.gz$\">\n    Header set Content-Encoding gzip\n  </FilesMatch>\n  <FilesMatch \"\\.(js|wasm|data|unityweb)\\.br$\">\n    Header set Content-Encoding br\n  </FilesMatch>\n</IfModule>\n");
    $tmp = "$root/.$slug-" . bin2hex(random_bytes(4));
    mkdir($tmp, 0775, true);
    $name = strtolower($f['name'] ?? '');
    try {
        if (preg_match('~\.html?$~', $name)) {
            move_uploaded_file($f['tmp_name'], "$tmp/index.html") || copy($f['tmp_name'], "$tmp/index.html");
        } elseif (str_ends_with($name, '.zip')) {
            if (!class_exists('ZipArchive')) throw new RuntimeException('Sunucuda PHP zip eklentisi yok.');
            $zip = new ZipArchive();
            if ($zip->open($f['tmp_name']) !== true) throw new RuntimeException('Zip dosyası açılamadı.');
            $ok = '~\.(html?|js|mjs|css|json|map|wasm|data|unityweb|mem|symbols|png|jpe?g|gif|webp|svg|ico|bmp|mp3|ogg|wav|m4a|aac|mp4|webm|ttf|otf|woff2?|txt|xml|atlas|fnt|bin|pck|glb|gltf|gz|br)$~i';
            $total = 0; $files = 0;
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $st = $zip->statIndex($i);
                $n = str_replace('\\', '/', $st['name']);
                if (str_ends_with($n, '/') || str_contains($n, '__MACOSX') || str_contains($n, '/.') || str_starts_with($n, '.')) continue;
                if (str_contains($n, '..') || str_starts_with($n, '/') || preg_match('~^[a-z]:~i', $n)) throw new RuntimeException('Zip içinde geçersiz dosya yolu var.');
                if (!preg_match($ok, $n)) continue; // izin verilmeyen uzantılar sessizce atlanır
                $total += $st['size'];
                if ($total > 300 * 1024 * 1024) throw new RuntimeException('Oyun dosyaları 300 MB sınırını aşıyor.');
                if (++$files > 5000) throw new RuntimeException('Zip içinde çok fazla dosya var.');
                $dest = "$tmp/$n";
                if (!is_dir(dirname($dest))) mkdir(dirname($dest), 0775, true);
                $in = $zip->getStream($st['name']);
                $out = fopen($dest, 'wb'); stream_copy_to_stream($in, $out); fclose($out); fclose($in);
            }
            $zip->close();
            // index.html'i bul (kök veya tek klasör içinde); en sığ olanı kök kabul et
            $best = null;
            $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($tmp, FilesystemIterator::SKIP_DOTS));
            foreach ($it as $file) if (strtolower($file->getFilename()) === 'index.html') {
                $rel = substr($file->getPath(), strlen($tmp));
                if ($best === null || substr_count($rel, '/') < substr_count($best, '/')) $best = $rel;
            }
            if ($best === null) throw new RuntimeException('Zip içinde index.html bulunamadı. Oyunu "HTML5 / Web" olarak dışa aktarın.');
            if ($best !== '') { // alt klasördeki oyunu köke taşı
                $inner = $tmp . $best; $tmp2 = $tmp . '-k';
                rename($inner, $tmp2); rrmdir($tmp); rename($tmp2, $tmp);
            }
        } else {
            throw new RuntimeException('Sadece .zip veya .html yükleyebilirsiniz.');
        }
        $dir = "$root/$slug";
        if (is_dir($dir)) rrmdir($dir);
        rename($tmp, $dir);
    } catch (Throwable $e) {
        if (is_dir($tmp)) rrmdir($tmp);
        throw $e;
    }
    return "/oyunlar/$slug/index.html";
}

function remove_game(string $url): void
{
    if (preg_match('~^/oyunlar/([a-z0-9-]+)/~', $url, $m)) {
        $dir = dirname(__DIR__) . '/oyunlar/' . $m[1];
        if (is_dir($dir)) rrmdir($dir);
    }
}

function rrmdir(string $d): void
{
    if (!is_dir($d)) return;
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($d, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($it as $f) $f->isDir() ? @rmdir($f->getPathname()) : @unlink($f->getPathname());
    @rmdir($d);
}

/** Hizmet sayfası illüstrasyonu: sayfanın kendi görseli yoksa dalın kök hizmetine göre seçilir. */
function service_art(array $c): ?string
{
    if ($c['type'] !== 'service') return null;
    $root = ancestors($c)[0] ?? $c;
    $p = $root['path'] ?? '';
    $map = ['web-sitesi' => 'web', 'mobil' => 'mobile', 'e-ticaret' => 'cart', 'oyun' => 'game', 'seo' => 'search', 'sosyal' => 'social'];
    foreach ($map as $needle => $file) if (str_contains($p, $needle)) return "/assets/img/hizmet/$file.svg";
    $ic = $root['data']['icon'] ?? '';
    return in_array($ic, ['web', 'mobile', 'cart', 'game', 'search', 'social'], true) ? "/assets/img/hizmet/$ic.svg" : null;
}
