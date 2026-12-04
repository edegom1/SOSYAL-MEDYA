<?php
/**
 * 4E Yazılım CMS — Yönetim paneli (router + denetleyiciler).
 * index.php tarafından /yonetim ve /yonetim/* isteklerinde require edilir; bootstrap yüklüdür.
 */
declare(strict_types=1);

header('X-Robots-Tag: noindex, nofollow', true);
header('Cache-Control: no-store, private');
header('Pragma: no-cache');
send_security_headers(true);
start_session();

const ADMIN_MENU_TYPES = ['page', 'service', 'solution', 'project', 'post', 'package', 'faq'];

function A(string $p = ''): string { return '/' . cfg('admin_path') . ($p === '' ? '' : '/' . ltrim($p, '/')); }

function admin_view(string $tpl, array $vars = [], bool $bare = false): never
{
    $vars['_tpl'] = $tpl;
    extract($vars, EXTR_SKIP);
    ob_start();
    require __DIR__ . '/views/' . $tpl . '.php';
    $content = ob_get_clean();
    require __DIR__ . '/views/' . ($bare ? 'bare' : 'layout') . '.php';
    exit;
}

function admin_back(string $to, string $msg = '', string $type = 'ok'): never
{
    if ($msg !== '') flash($msg, $type);
    redirect_to(A($to), 303);
}

function post(string $k, $d = '') { return $_POST[$k] ?? $d; }

/** SQLite CURRENT_TIMESTAMP UTC'dir; panelde İstanbul saatiyle göster. */
function adm_dt(?string $utc, bool $withTime = true): string
{
    if (!$utc) return '';
    $t = (new DateTimeImmutable($utc, new DateTimeZone('UTC')))->setTimezone(new DateTimeZone(date_default_timezone_get()));
    return tr_date($t->format('Y-m-d')) . ($withTime ? ' ' . $t->format('H:i') : '');
}

function client_ip(): string { return (string) ($_SERVER['REMOTE_ADDR'] ?? ''); }

function users_count(): int { return (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn(); }

function unread_count(): int { return (int) db()->query('SELECT COUNT(*) FROM messages WHERE is_read = 0')->fetchColumn(); }

/* ---------- SEO puanı ---------- */

function tr_lower(string $s): string { return mb_strtolower(strtr($s, ['I' => 'ı', 'İ' => 'i']), 'UTF-8'); }

/**
 * İçerik için SEO kontrol listesi ve 0–100 puan.
 * Dönüş: ['score' => int|null, 'checks' => [[etiket, bool, ipucu], ...]]
 */
function seo_score(array $r): array
{
    $t = ctype($r['type'] ?? '');
    if (!$t || !$t['routable']) return ['score' => null, 'checks' => []];
    $title = (string) ($r['title'] ?? '');
    $mt = (string) (($r['meta_title'] ?? '') ?: $title);
    $md = (string) (($r['meta_description'] ?? '') ?: ($r['summary'] ?? ''));
    $body = (string) ($r['body'] ?? '');
    $kw = trim(tr_lower((string) ($r['focus_keyword'] ?? '')));
    $text = trim(preg_replace('~\s+~u', ' ', html_entity_decode(strip_tags($body), ENT_QUOTES, 'UTF-8')));
    $words = $text === '' ? 0 : count(preg_split('~\s+~u', $text));
    $first = '';
    if (preg_match('~<p[^>]*>(.*?)</p>~is', $body, $m)) $first = strip_tags($m[1]); else $first = mb_substr($text, 0, 300);
    $h2s = [];
    preg_match_all('~<h2[^>]*>(.*?)</h2>~is', $body, $hm);
    foreach ($hm[1] ?? [] as $h) $h2s[] = tr_lower(strip_tags($h));
    preg_match_all('~<a\s[^>]*href=["\']([^"\']+)["\']~i', $body, $lm);
    $internal = 0;
    $host = parse_url(base_url(), PHP_URL_HOST);
    foreach ($lm[1] ?? [] as $href) if (str_starts_with($href, '/') || ($host && str_contains($href, $host))) $internal++;
    $imgsNoAlt = preg_match_all('~<img(?![^>]*\balt=["\'][^"\']+)[^>]*>~i', $body);
    $hasImg = !empty($r['image']);
    $imgOk = (!$hasImg || trim((string) ($r['image_alt'] ?? '')) !== '') && !$imgsNoAlt;
    $kwSlug = $kw !== '' ? slugify($kw) : '';
    $mtl = mb_strlen($mt); $mdl = mb_strlen($md);

    $checks = [
        ['Meta başlık uzunluğu (30–60)', $mtl >= 30 && $mtl <= 60, "$mtl karakter"],
        ['Meta açıklama uzunluğu (120–158)', $mdl >= 120 && $mdl <= 158, "$mdl karakter"],
        ['Odak anahtar kelime belirlendi', $kw !== '', ''],
        ['Anahtar kelime başlıkta', $kw !== '' && (str_contains(tr_lower($mt), $kw) || str_contains(tr_lower($title), $kw)), ''],
        ['Anahtar kelime URL\'de (slug)', $kwSlug !== '' && str_contains((string) ($r['slug'] ?? ''), $kwSlug), ''],
        ['Anahtar kelime meta açıklamada', $kw !== '' && str_contains(tr_lower($md), $kw), ''],
        ['Anahtar kelime ilk paragrafta', $kw !== '' && str_contains(tr_lower($first), $kw), ''],
        ['Anahtar kelime en az bir H2\'de', $kw !== '' && (bool) array_filter($h2s, fn($h) => str_contains($h, $kw)), count($h2s) . ' H2'],
        ['İçerik en az 300 kelime', $words >= 300, "$words kelime"],
        ['Görsellerde alt metin var', $imgOk, $hasImg ? '' : 'öne çıkan görsel yok'],
        ['En az 1 iç bağlantı', $internal >= 1, "$internal iç bağlantı"],
    ];
    $ok = count(array_filter($checks, fn($c) => $c[1]));
    return ['score' => (int) round($ok / count($checks) * 100), 'checks' => $checks];
}

function score_badge(?int $s): string
{
    if ($s === null) return '<span class="score na">—</span>';
    $cls = $s >= 80 ? 'good' : ($s >= 50 ? 'mid' : 'bad');
    return '<span class="score ' . $cls . '" title="SEO puanı">' . $s . '</span>';
}

/* ---------- içerik yardımcıları ---------- */

/** Bir türün tüm içeriklerini ağaç sırasıyla (derinlik bilgisiyle) döndürür. */
function content_tree(string $type, string $q = '', string $status = '', string $seo = ''): array
{
    $rows = db()->prepare('SELECT * FROM contents WHERE type = ? ORDER BY sort, id');
    $rows->execute([$type]);
    $all = array_map('content_decode', $rows->fetchAll());
    $filtered = $q !== '' || $status !== '' || $seo !== '';
    if ($filtered) {
        $qq = tr_lower($q);
        $all = array_values(array_filter($all, function ($r) use ($qq, $status, $seo) {
            if ($qq !== '' && !str_contains(tr_lower($r['title'] . ' ' . $r['path']), $qq)) return false;
            if ($status !== '' && $r['status'] !== $status) return false;
            if ($seo === 'nodesc' && trim($r['meta_description']) !== '') return false;
            if ($seo === 'longtitle' && mb_strlen($r['meta_title'] ?: $r['title']) <= 60) return false;
            if ($seo === 'noimage' && $r['image'] !== '') return false;
            return true;
        }));
        foreach ($all as &$r) $r['_depth'] = 0;
        return $all;
    }
    $by = [];
    $ids = array_column($all, 'id');
    foreach ($all as $r) $by[(in_array($r['parent_id'], $ids) ? (int) $r['parent_id'] : 0)][] = $r;
    $out = [];
    $walk = function (int $pid, int $d) use (&$walk, &$by, &$out) {
        foreach ($by[$pid] ?? [] as $r) { $r['_depth'] = $d; $out[] = $r; $walk((int) $r['id'], $d + 1); }
    };
    $walk(0, 0);
    return $out;
}

function descendant_ids(int $id): array
{
    $ids = [];
    $st = db()->prepare('SELECT id FROM contents WHERE parent_id = ?');
    $st->execute([$id]);
    foreach ($st->fetchAll() as $r) { $ids[] = (int) $r['id']; $ids = array_merge($ids, descendant_ids((int) $r['id'])); }
    return $ids;
}

function type_index_path(string $type): ?string
{
    $t = ctype($type);
    return ($t && $t['base']) ? '/' . $t['base'] : null;
}

function routable_options(): array
{
    return db()->query("SELECT title, path, type FROM contents WHERE status='published' AND path IS NOT NULL ORDER BY CASE type WHEN 'page' THEN 0 WHEN 'service' THEN 1 WHEN 'solution' THEN 2 WHEN 'project' THEN 3 ELSE 4 END, path")->fetchAll();
}

/* ---------- kimlik doğrulama ---------- */

$path = substr(request_path(), strlen(A()));
$path = '/' . trim((string) $path, '/');
$seg = array_values(array_filter(explode('/', $path), 'strlen'));
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') csrf_check();

// Kurulum: kullanıcı yoksa
if (users_count() === 0) {
    if (($seg[0] ?? '') !== 'kurulum') redirect_to(A('kurulum'));
    if ($method === 'POST') {
        $name = trim(post('name')); $email = trim(post('email')); $pw = (string) post('password');
        $err = '';
        if (mb_strlen($name) < 2) $err = 'Adınızı yazın.';
        elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) $err = 'Geçerli bir e-posta yazın.';
        elseif ($p = password_problem($pw)) $err = $p;
        elseif ($pw !== post('password2')) $err = 'Şifreler eşleşmiyor.';
        elseif (!setup_code_valid((string) post('code'))) { $err = 'Kurulum kodu hatalı.'; security_log('kurulum-kod-hatali'); }
        if (!$err) {
            db()->prepare('INSERT INTO users (name, email, password_hash) VALUES (?,?,?)')->execute([$name, $email, password_hash($pw, PASSWORD_DEFAULT)]);
            session_regenerate_id(true);
            $_SESSION['uid'] = (int) db()->lastInsertId();
            @unlink(setup_code_file());
            security_log('kurulum-tamam', $email);
            admin_back('', 'Kurulum tamamlandı. Hoş geldiniz! Güvenliğiniz için Hesabım sayfasından iki adımlı doğrulamayı açmanızı öneririz.');
        }
        admin_view('setup', ['error' => $err, 'old' => $_POST], true);
    }
    setup_code(); // kodu oluştur (storage/kurulum-kodu.txt)
    admin_view('setup', ['error' => '', 'old' => []], true);
}

if (($seg[0] ?? '') === 'giris') {
    if (current_user()) redirect_to(A());
    $error = ''; $step = 'pw'; $email = '';
    $ip = client_ip();
    $DUMMY = '$2y$10$2sp0d7RYSbwMxFjgnIe4cudt.g4TfGsog1M4S32yZIhLmxvJD3zwC'; // var olmayan hesapta da parola doğrulama süresini eşitler
    $locked = function (string $key, int $max): bool {
        $st = db()->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND at > ?');
        $st->execute([$key, time() - 900]);
        return (int) $st->fetchColumn() >= $max;
    };
    $fail = fn(string $key) => db()->prepare('INSERT INTO login_attempts (ip, at) VALUES (?, ?)')->execute([$key, time()]);
    $finish = function (array $u) use ($ip) {
        session_regenerate_id(true);
        unset($_SESSION['pre2fa']);
        $_SESSION['uid'] = (int) $u['id']; $_SESSION['born'] = time(); $_SESSION['last'] = time(); $_SESSION['rot'] = time();
        $_SESSION['ua'] = hash('sha256', (string) ($_SERVER['HTTP_USER_AGENT'] ?? ''));
        db()->prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?')->execute([$u['id']]);
        db()->prepare('DELETE FROM login_attempts WHERE ip = ? OR ip = ?')->execute([$ip, 'u:' . sha1(mb_strtolower($u['email']))]);
        security_log('giris-basarili', $u['email']);
        $next = (string) ($_SESSION['after_login'] ?? A());
        unset($_SESSION['after_login']);
        redirect_to(str_starts_with($next, A()) && !str_contains($next, '//') ? $next : A(), 303);
    };
    $pre = $_SESSION['pre2fa'] ?? null;
    if ($pre && time() - (int) $pre['t'] > 300) { unset($_SESSION['pre2fa']); $pre = null; }
    if ($pre) $step = '2fa';
    if ($method === 'POST') {
        db()->prepare('DELETE FROM login_attempts WHERE at < ?')->execute([time() - 900]);
        usleep(random_int(150000, 350000)); // kaba kuvvet hızını ve zamanlama farklarını düşürür
        if (post('step') === '2fa' && $pre) {
            $st = db()->prepare('SELECT * FROM users WHERE id = ?'); $st->execute([(int) $pre['uid']]); $u = $st->fetch();
            $ukey = 'u:' . sha1(mb_strtolower((string) ($u['email'] ?? '')));
            if (!$u || $locked($ip, 8) || $locked($ukey, 10)) { unset($_SESSION['pre2fa']); $error = 'Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar deneyin.'; $step = 'pw'; }
            else {
                $code = (string) post('code'); $ok = false;
                if (preg_match('~^\s*\d{3}\s?\d{3}\s*$~', $code) && $u['totp_secret'] && ($c = totp_verify($u['totp_secret'], $code, (int) $u['totp_last']))) {
                    db()->prepare('UPDATE users SET totp_last = ? WHERE id = ?')->execute([$c, $u['id']]); $ok = true;
                } elseif (recovery_code_use((int) $u['id'], $code)) { $ok = true; security_log('kurtarma-kodu-kullanildi', $u['email']); }
                if ($ok) $finish($u);
                $fail($ip); $fail($ukey); security_log('2fa-hatali', $u['email']);
                $error = 'Doğrulama kodu hatalı.';
            }
        } else {
            $email = mb_strtolower(trim((string) post('email'))); $ukey = 'u:' . sha1($email);
            if ($locked($ip, 8) || $locked($ukey, 10)) {
                $error = 'Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar deneyin.';
            } else {
                $st = db()->prepare('SELECT * FROM users WHERE lower(email) = ?'); $st->execute([$email]); $u = $st->fetch();
                $pw = (string) post('password');
                $valid = password_verify($pw, $u ? $u['password_hash'] : $DUMMY) && $u;
                if ($valid) {
                    if (password_needs_rehash($u['password_hash'], PASSWORD_DEFAULT))
                        db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($pw, PASSWORD_DEFAULT), $u['id']]);
                    if (!empty($u['totp_secret'])) {
                        session_regenerate_id(true);
                        $_SESSION['pre2fa'] = ['uid' => (int) $u['id'], 't' => time()];
                        $step = '2fa';
                    } else $finish($u);
                } else {
                    $fail($ip); $fail($ukey); security_log('giris-hatali', $email);
                    $error = 'E-posta veya şifre hatalı.';
                }
            }
        }
    }
    admin_view($step === '2fa' ? 'login2fa' : 'login', ['error' => $error, 'email' => $email], true);
}

if (($seg[0] ?? '') === 'cikis') {
    if ($method === 'POST') { $_SESSION = []; session_regenerate_id(true); session_destroy(); }
    redirect_to(A('giris'), 303);
}

$user = current_user();
if (!$user) {
    if ($method === 'GET') $_SESSION['after_login'] = request_path();
    redirect_to(A('giris'));
}

/* ---------- rotalar ---------- */

$s0 = $seg[0] ?? '';

switch ($s0) {

case '':
case 'panel':
    $counts = [];
    foreach (ADMIN_MENU_TYPES as $t) {
        $st = db()->prepare("SELECT COUNT(*) FROM contents WHERE type = ?");
        $st->execute([$t]);
        $counts[$t] = (int) $st->fetchColumn();
    }
    $pub = "status='published' AND path IS NOT NULL";
    $health = [
        'nodesc' => (int) db()->query("SELECT COUNT(*) FROM contents WHERE $pub AND TRIM(meta_description) = ''")->fetchColumn(),
        'longtitle' => (int) db()->query("SELECT COUNT(*) FROM contents WHERE $pub AND length(CASE WHEN meta_title<>'' THEN meta_title ELSE title END) > 60")->fetchColumn(),
        'noimage' => (int) db()->query("SELECT COUNT(*) FROM contents WHERE $pub AND image = ''")->fetchColumn(),
    ];
    $scores = [];
    foreach (db()->query("SELECT * FROM contents WHERE $pub") as $r) { $s = seo_score($r)['score']; if ($s !== null) $scores[] = $s; }
    $avg = $scores ? (int) round(array_sum($scores) / count($scores)) : null;
    $latest = db()->query('SELECT * FROM messages ORDER BY id DESC LIMIT 5')->fetchAll();
    admin_view('dashboard', compact('counts', 'health', 'latest', 'avg') + ['unread' => unread_count()]);

case 'onbellek':
    if ($method !== 'POST') redirect_to(A());
    $n = cache_clear();
    admin_back(trim((string) post('back', ''), '/'), "Önbellek temizlendi ($n sayfa).");

/* ---------- içerik ---------- */
case 'icerik':
    $type = $seg[1] ?? 'page';
    $T = ctype($type);
    if (!$T) admin_back('', 'Bilinmeyen içerik türü.', 'err');
    $id = $seg[2] ?? null;
    $action = $seg[3] ?? '';

    if ($id === null) {
        $q = trim((string) ($_GET['q'] ?? '')); $status = (string) ($_GET['durum'] ?? ''); $seo = (string) ($_GET['seo'] ?? '');
        $rows = content_tree($type, $q, $status, $seo);
        foreach ($rows as &$r) $r['_seo'] = seo_score($r)['score'];
        unset($r);
        admin_view('content_list', compact('type', 'T', 'rows', 'q', 'status', 'seo'));
    }

    if ($method === 'POST' && $id !== 'yeni' && $action !== '') {
        $c = content_by_id((int) $id);
        if (!$c || $c['type'] !== $type) admin_back("icerik/$type", 'İçerik bulunamadı.', 'err');
        if ($action === 'sil') {
            if ($c['path'] === '/') admin_back("icerik/$type", 'Ana sayfa silinemez.', 'err');
            $target = $c['parent_id'] && ($p = content_by_id((int) $c['parent_id'])) && $p['path'] ? $p['path'] : (type_index_path($type) ?? '/');
            // alt öğeler bir üst seviyeye taşınır
            db()->prepare('UPDATE contents SET parent_id = ? WHERE parent_id = ?')->execute([$c['parent_id'], $c['id']]);
            db()->prepare('DELETE FROM contents WHERE id = ?')->execute([$c['id']]);
            if ($c['path']) add_redirect($c['path'], $target);
            foreach (db()->query('SELECT id FROM contents WHERE parent_id ' . ($c['parent_id'] ? '= ' . (int) $c['parent_id'] : 'IS NULL') . " AND type = " . db()->quote($type)) as $ch) refresh_path((int) $ch['id']);
            cache_clear();
            admin_back("icerik/$type", '"' . $c['title'] . '" silindi' . ($c['path'] ? " ve {$c['path']} adresi $target adresine yönlendirildi." : '.'));
        }
        if ($action === 'kopyala') {
            $slug = ($c['slug'] ?: slugify($c['title'])) . '-kopya';
            db()->prepare("INSERT INTO contents (type, parent_id, title, slug, summary, body, data, image, image_alt, meta_title, meta_description, focus_keyword, canonical, noindex, status, sort, published_at)
                SELECT type, parent_id, title || ' (kopya)', ?, summary, body, data, image, image_alt, meta_title, meta_description, focus_keyword, '', noindex, 'draft', sort + 1, published_at FROM contents WHERE id = ?")->execute([$slug, $c['id']]);
            $nid = (int) db()->lastInsertId();
            refresh_path($nid);
            admin_back("icerik/$type/$nid", 'Kopya taslak olarak oluşturuldu.');
        }
        if ($action === 'tasi') {
            $dir = post('dir') === 'up' ? -1 : 1;
            $st = db()->prepare('SELECT id, sort FROM contents WHERE type = ? AND ' . ($c['parent_id'] ? 'parent_id = ?' : 'parent_id IS NULL') . ' ORDER BY sort, id');
            $st->execute($c['parent_id'] ? [$type, $c['parent_id']] : [$type]);
            $sib = $st->fetchAll();
            $i = array_search((int) $c['id'], array_map('intval', array_column($sib, 'id')), true);
            $j = $i + $dir;
            if ($i !== false && isset($sib[$j])) { [$sib[$i], $sib[$j]] = [$sib[$j], $sib[$i]]; }
            $up = db()->prepare('UPDATE contents SET sort = ? WHERE id = ?');
            foreach ($sib as $k => $s) $up->execute([$k, $s['id']]);
            cache_clear();
            admin_back("icerik/$type");
        }
        admin_back("icerik/$type");
    }

    // form (yeni / düzenle)
    $c = $id === 'yeni' ? null : content_by_id((int) $id);
    if ($id !== 'yeni' && (!$c || $c['type'] !== $type)) admin_back("icerik/$type", 'İçerik bulunamadı.', 'err');
    $errors = [];

    if ($method === 'POST') {
        $isHome = $c && $c['path'] === '/';
        $title = trim((string) post('title'));
        $noApos = fn(string $x) => str_replace(["'", '’', '`'], '', $x); // "Samsun'da" -> "samsunda"
        $slug = $isHome ? '' : slugify($noApos((string) post('slug')));
        if (!$isHome && $slug === '') $slug = slugify($noApos($title));
        $parent = (int) post('parent_id', 0) ?: null;
        if ($parent && $c && ($parent === (int) $c['id'] || in_array($parent, descendant_ids((int) $c['id']), true))) $parent = null;
        if (!$T['nestable']) $parent = null;
        if ($title === '') $errors[] = 'Başlık zorunludur.';

        $data = $c['data'] ?? [];
        foreach ($T['fields'] as $k => $f) {
            if ($f['type'] === 'game') { // oyun dosyası: yükle / kaldır / koru
                $cur = (string) ($data[$k] ?? '');
                if (!empty($_POST['game_remove'][$k])) { if ($cur) remove_game($cur); $cur = ''; }
                if (!empty($_FILES['game_file']['name'][$k])) {
                    $gf = ['name' => $_FILES['game_file']['name'][$k], 'tmp_name' => $_FILES['game_file']['tmp_name'][$k], 'error' => $_FILES['game_file']['error'][$k], 'size' => $_FILES['game_file']['size'][$k]];
                    try { $cur = install_game($gf, $slug ?: slugify($title)); }
                    catch (Throwable $ex) { $errors[] = 'Oyun yüklenemedi: ' . $ex->getMessage(); }
                }
                $data[$k] = $cur;
                continue;
            }
            $v = $_POST['data'][$k] ?? null;
            $data[$k] = match ($f['type']) {
                'bool' => !empty($v),
                'number' => $v === '' || $v === null ? null : (int) $v,
                'list' => list_lines((string) $v),
                default => trim((string) $v),
            };
            if ($f['type'] === 'select' && $data[$k] !== '' && !isset($f['options'][$data[$k]])) $data[$k] = '';
        }

        $image = trim((string) post('image'));
        if (!empty($_FILES['image_file']['name'])) {
            try { $image = handle_upload($_FILES['image_file'], trim((string) post('image_alt'))) ?? $image; }
            catch (Throwable $ex) { $errors[] = 'Görsel yüklenemedi: ' . $ex->getMessage(); }
        }
        $status = post('status') === 'draft' ? 'draft' : 'published';
        $pub = trim((string) post('published_at'));
        $pubAt = $pub ? date('Y-m-d H:i:s', strtotime($pub) ?: time()) : ($c['published_at'] ?? date('Y-m-d H:i:s'));
        $body = (string) post('body');
        // editörün ürettiği gereksiz sarmalayıcıları temizle
        $body = preg_replace(['~<p>\s*(<br\s*/?>)?\s*</p>~i', '~\sstyle="[^"]*"~i'], ['', ''], $body);

        $row = [
            'type' => $type, 'parent_id' => $parent, 'title' => $title, 'slug' => $slug,
            'summary' => trim((string) post('summary')), 'body' => $body,
            'data' => json_encode($data, JSON_UNESCAPED_UNICODE), 'image' => $image, 'image_alt' => trim((string) post('image_alt')),
            'meta_title' => trim((string) post('meta_title')), 'meta_description' => trim((string) post('meta_description')),
            'focus_keyword' => trim((string) post('focus_keyword')), 'canonical' => trim((string) post('canonical')),
            'noindex' => post('noindex') ? 1 : 0, 'status' => $isHome ? 'published' : $status,
            'sort' => (int) post('sort', 0), 'published_at' => $pubAt,
        ];

        if (!$errors) {
            $cols = array_keys($row);
            if ($c) {
                $set = implode(', ', array_map(fn($k) => "$k = :$k", $cols)) . ', updated_at = CURRENT_TIMESTAMP';
                db()->prepare("UPDATE contents SET $set WHERE id = :id")->execute($row + ['id' => $c['id']]);
                $cid = (int) $c['id'];
            } else {
                db()->prepare('INSERT INTO contents (' . implode(',', $cols) . ') VALUES (:' . implode(', :', $cols) . ')')->execute($row);
                $cid = (int) db()->lastInsertId();
            }
            refresh_path($cid);
            $saved = content_by_id($cid);
            cache_clear();
            $ping = '';
            if ($saved['status'] === 'published' && $saved['path'] && !$saved['noindex']) {
                $paths = [$saved['path']];
                if ($ip = type_index_path($type)) $paths[] = $ip;
                if ($saved['parent_id'] && ($p = content_by_id((int) $saved['parent_id'])) && $p['path']) $paths[] = $p['path'];
                indexnow_ping(array_values(array_unique($paths)));
            }
            $msg = 'Kaydedildi.';
            if ($c && $c['path'] && $saved['path'] !== $c['path']) $msg .= " Adres değişti: {$c['path']} → {$saved['path']} (301 yönlendirmesi eklendi).";
            if (post('_view') && $saved['path']) { flash($msg); redirect_to($saved['path'] . ($saved['status'] === 'draft' ? '?onizle=1' : ''), 303); }
            admin_back("icerik/$type/$cid", $msg);
        }
        // hata: formu girilen verilerle yeniden göster
        $c = array_merge($c ?? ['id' => null, 'path' => null, 'created_at' => null, 'updated_at' => null], $row, ['data' => $data]);
    }

    $parents = [];
    if ($T['nestable']) {
        $ex = $c && $c['id'] ? array_merge([(int) $c['id']], descendant_ids((int) $c['id'])) : [];
        foreach (content_tree($type) as $p) if (!in_array((int) $p['id'], $ex, true)) $parents[] = $p;
    }
    $score = $c ? seo_score($c) : seo_score(['type' => $type]);
    admin_view('content_form', compact('type', 'T', 'c', 'parents', 'errors', 'score'));

/* ---------- menü ---------- */
case 'menu':
    $menus = ['main' => 'Ana menü', 'footer' => 'Alt bilgi (Kurumsal)', 'legal' => 'Yasal bağlantılar'];
    $menu = isset($menus[$_GET['m'] ?? '']) ? $_GET['m'] : 'main';
    if ($method === 'POST') {
        $menu = isset($menus[post('menu')]) ? post('menu') : 'main';
        $act = post('act');
        $label = trim((string) post('label'));
        $url = trim((string) post('url')) ?: trim((string) post('url_pick'));
        $parent = (int) post('parent_id', 0) ?: null;
        if ($act === 'add' || $act === 'update') {
            if ($label === '' || $url === '') admin_back("menu?m=$menu", 'Etiket ve bağlantı zorunlu.', 'err');
            if ($parent) { // tek seviye: üst öğe kök olmalı
                $st = db()->prepare('SELECT parent_id FROM menu_items WHERE id = ?'); $st->execute([$parent]);
                if ($st->fetchColumn()) $parent = null;
            }
        }
        if ($act === 'add') {
            $st = db()->prepare('SELECT COALESCE(MAX(sort), -1) + 1 FROM menu_items WHERE menu = ? AND ' . ($parent ? 'parent_id = ?' : 'parent_id IS NULL'));
            $st->execute($parent ? [$menu, $parent] : [$menu]);
            db()->prepare('INSERT INTO menu_items (menu, parent_id, label, url, sort) VALUES (?,?,?,?,?)')->execute([$menu, $parent, $label, $url, (int) $st->fetchColumn()]);
            $m = 'Menü öğesi eklendi.';
        } elseif ($act === 'update') {
            $iid = (int) post('id');
            if ($parent === $iid) $parent = null;
            db()->prepare('UPDATE menu_items SET label = ?, url = ?, parent_id = ?, sort = ? WHERE id = ?')->execute([$label, $url, $parent, (int) post('sort', 0), $iid]);
            $m = 'Menü öğesi güncellendi.';
        } elseif ($act === 'delete') {
            db()->prepare('DELETE FROM menu_items WHERE id = ?')->execute([(int) post('id')]);
            $m = 'Menü öğesi silindi.';
        } elseif ($act === 'move') {
            $iid = (int) post('id');
            $st = db()->prepare('SELECT * FROM menu_items WHERE id = ?'); $st->execute([$iid]); $it = $st->fetch();
            if ($it) {
                $st = db()->prepare('SELECT id FROM menu_items WHERE menu = ? AND ' . ($it['parent_id'] ? 'parent_id = ?' : 'parent_id IS NULL') . ' ORDER BY sort, id');
                $st->execute($it['parent_id'] ? [$it['menu'], $it['parent_id']] : [$it['menu']]);
                $ids = array_map('intval', array_column($st->fetchAll(), 'id'));
                $i = array_search($iid, $ids, true); $j = $i + (post('dir') === 'up' ? -1 : 1);
                if (isset($ids[$j])) [$ids[$i], $ids[$j]] = [$ids[$j], $ids[$i]];
                $up = db()->prepare('UPDATE menu_items SET sort = ? WHERE id = ?');
                foreach ($ids as $k => $x) $up->execute([$k, $x]);
            }
            $m = '';
        } else $m = '';
        cache_clear();
        admin_back("menu?m=$menu", $m);
    }
    $tree = menu_tree($menu);
    $options = routable_options();
    $edit = null;
    if (!empty($_GET['duzenle'])) { $st = db()->prepare('SELECT * FROM menu_items WHERE id = ?'); $st->execute([(int) $_GET['duzenle']]); $edit = $st->fetch() ?: null; }
    admin_view('menu', compact('menus', 'menu', 'tree', 'options', 'edit'));

/* ---------- mesajlar ---------- */
case 'mesajlar':
    $mid = $seg[1] ?? null;
    if ($mid === 'csv') {
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="teklif-talepleri-' . date('Y-m-d') . '.csv"');
        $out = fopen('php://output', 'w');
        fwrite($out, "\xEF\xBB\xBF");
        fputcsv($out, ['ID', 'Tarih', 'Ad Soyad', 'E-posta', 'Telefon', 'Konu', 'Bütçe', 'Mesaj', 'Sayfa', 'Okundu'], ';');
        foreach (db()->query('SELECT * FROM messages ORDER BY id DESC') as $r)
            fputcsv($out, [$r['id'], $r['created_at'], $r['name'], $r['email'], $r['phone'], $r['subject'], $r['budget'], $r['message'], $r['source'], $r['is_read'] ? 'Evet' : 'Hayır'], ';');
        exit;
    }
    if ($mid !== null) {
        $st = db()->prepare('SELECT * FROM messages WHERE id = ?'); $st->execute([(int) $mid]);
        $msg = $st->fetch();
        if (!$msg) admin_back('mesajlar', 'Mesaj bulunamadı.', 'err');
        if ($method === 'POST') {
            $act = $seg[2] ?? post('act');
            if ($act === 'sil') { db()->prepare('DELETE FROM messages WHERE id = ?')->execute([$msg['id']]); admin_back('mesajlar', 'Mesaj silindi.'); }
            if ($act === 'okunmadi') { db()->prepare('UPDATE messages SET is_read = 0 WHERE id = ?')->execute([$msg['id']]); admin_back('mesajlar', 'Okunmadı olarak işaretlendi.'); }
            admin_back("mesajlar/{$msg['id']}");
        }
        if (!$msg['is_read']) db()->prepare('UPDATE messages SET is_read = 1 WHERE id = ?')->execute([$msg['id']]);
        admin_view('message', compact('msg'));
    }
    if ($method === 'POST' && post('act') === 'tumunu_okundu') {
        db()->exec('UPDATE messages SET is_read = 1');
        admin_back('mesajlar', 'Tüm mesajlar okundu olarak işaretlendi.');
    }
    $rows = db()->query('SELECT * FROM messages ORDER BY id DESC LIMIT 500')->fetchAll();
    admin_view('messages', compact('rows'));

/* ---------- medya ---------- */
case 'medya':
    $mid = $seg[1] ?? null;
    if ($mid === 'json') {
        header('Content-Type: application/json; charset=utf-8');
        $rows = db()->query('SELECT id, file, alt, width, height FROM media ORDER BY id DESC LIMIT 300')->fetchAll();
        foreach ($rows as &$r) $r['url'] = media_url($r['file']);
        echo json_encode($rows, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
    if ($method === 'POST') {
        $ajax = !empty($_POST['_ajax']);
        if ($mid === null) {
            $ok = 0; $errs = []; $last = null;
            $files = $_FILES['files'] ?? null;
            if ($files && is_array($files['name'])) {
                foreach ($files['name'] as $i => $n) {
                    if ($n === '') continue;
                    $one = ['name' => $n, 'type' => $files['type'][$i], 'tmp_name' => $files['tmp_name'][$i], 'error' => $files['error'][$i], 'size' => $files['size'][$i]];
                    try { if ($last = handle_upload($one, trim((string) post('alt')))) $ok++; } catch (Throwable $ex) { $errs[] = "$n: " . $ex->getMessage(); }
                }
            }
            if ($ajax) { header('Content-Type: application/json'); echo json_encode(['ok' => $ok, 'errors' => $errs, 'file' => $last, 'url' => $last ? media_url($last) : null]); exit; }
            if ($errs) flash(implode(' ', $errs), 'err');
            admin_back('medya', $ok ? "$ok dosya yüklendi." : '');
        }
        $st = db()->prepare('SELECT * FROM media WHERE id = ?'); $st->execute([(int) $mid]);
        $m = $st->fetch();
        if (!$m) admin_back('medya', 'Dosya bulunamadı.', 'err');
        if (($seg[2] ?? '') === 'sil') {
            $abs = realpath(cfg('upload_dir') . '/' . $m['file']);
            $root = realpath(cfg('upload_dir'));
            if ($abs && $root && str_starts_with($abs, $root)) @unlink($abs);
            db()->prepare('DELETE FROM media WHERE id = ?')->execute([$m['id']]);
            admin_back('medya', 'Dosya silindi.');
        }
        db()->prepare('UPDATE media SET alt = ? WHERE id = ?')->execute([trim((string) post('alt')), $m['id']]);
        admin_back('medya', 'Alt metin güncellendi.');
    }
    $rows = db()->query('SELECT * FROM media ORDER BY id DESC')->fetchAll();
    admin_view('media', compact('rows'));

/* ---------- yönlendirmeler ---------- */
case 'yonlendirmeler':
    if ($method === 'POST') {
        if (($seg[2] ?? '') === 'sil') {
            db()->prepare('DELETE FROM redirects WHERE id = ?')->execute([(int) ($seg[1] ?? 0)]);
            admin_back('yonlendirmeler', 'Yönlendirme silindi.');
        }
        $from = '/' . trim((string) parse_url(trim((string) post('from_path')), PHP_URL_PATH), '/');
        $to = trim((string) post('to_path'));
        if (!preg_match('~^https?://~', $to)) $to = '/' . ltrim($to, '/');
        $code = post('code') === '302' ? 302 : 301;
        if ($from === '/' || $to === '' || $from === $to) admin_back('yonlendirmeler', 'Geçerli bir kaynak ve hedef yazın (kaynak ana sayfa olamaz).', 'err');
        if (content_by_path($from, false)) admin_back('yonlendirmeler', "$from adresinde mevcut bir içerik var; önce o içeriğin adresini değiştirin.", 'err');
        add_redirect($from, $to, $code);
        cache_clear();
        admin_back('yonlendirmeler', 'Yönlendirme eklendi.');
    }
    $rows = db()->query('SELECT * FROM redirects ORDER BY id DESC')->fetchAll();
    admin_view('redirects', compact('rows'));

/* ---------- ayarlar ---------- */
case 'ayarlar':
    $fields = [
        'genel' => ['Genel', [
            'site_name' => ['Site adı', 'text'], 'site_tagline' => ['Slogan / ana sayfa başlık eki', 'text'],
            'default_meta_description' => ['Varsayılan meta açıklama', 'textarea'], 'footer_text' => ['Alt bilgi metni', 'textarea'],
            'cta_label' => ['Üst menü buton yazısı', 'text'], 'cta_url' => ['Üst menü buton bağlantısı', 'text'],
            'site_url' => ['Site adresi (ör. https://4eyazilim.com) — boşsa otomatik', 'text'],
        ]],
        'iletisim' => ['İletişim', [
            'email' => ['E-posta (form bildirimleri buraya gelir)', 'text'], 'phone' => ['Telefon', 'text'], 'whatsapp' => ['WhatsApp numarası', 'text'],
            'founder' => ['Kurucu / yetkili', 'text'], 'instagram' => ['Instagram kullanıcı adı', 'text'], 'linkedin' => ['LinkedIn adresi', 'text'],
            'youtube' => ['YouTube adresi', 'text'], 'city' => ['Şehir', 'text'], 'address' => ['Açık adres (yapılandırılmış veri için)', 'text'],
            'address_display' => ['Sitede görünen adres', 'text'],
        ]],
        'seo' => ['SEO & İndeksleme', [
            'google_verification' => ['Google Search Console doğrulama kodu', 'text'], 'yandex_verification' => ['Yandex Webmaster doğrulama kodu', 'text'],
            'bing_verification' => ['Bing Webmaster doğrulama kodu', 'text'], 'ga4_id' => ['Google Analytics 4 ölçüm kimliği (G-XXXX)', 'text'],
            'og_image' => ['Paylaşım görseli (Open Graph)', 'image'], 'robots_extra' => ['robots.txt ek satırları', 'textarea'],
            'indexnow_enabled' => ['IndexNow ile anında bildirim (Bing, Yandex)', 'bool'],
        ]],
        'gelismis' => ['Gelişmiş', [
            'cache_enabled' => ['Sayfa önbelleği (hız için önerilir)', 'bool'],
            'head_code' => ['<head> içine eklenecek kod', 'code'], 'body_code' => ['</body> öncesine eklenecek kod', 'code'],
        ]],
    ];
    $tab = isset($fields[$_GET['sekme'] ?? '']) ? $_GET['sekme'] : 'genel';
    if ($method === 'POST') {
        if (($seg[1] ?? '') === 'indexnow') {
            $paths = array_column(db()->query("SELECT path FROM contents WHERE status='published' AND path IS NOT NULL AND noindex = 0")->fetchAll(), 'path');
            $ok = indexnow_ping($paths);
            admin_back('ayarlar?sekme=seo', $ok ? count($paths) . ' adres IndexNow\'a bildirildi.' : 'Bildirim gönderilemedi (canlı alan adında ve IndexNow açıkken çalışır). Son durum: ' . setting('indexnow_last', '—'), $ok ? 'ok' : 'err');
        }
        $tab = isset($fields[post('tab')]) ? post('tab') : 'genel';
        foreach ($fields[$tab][1] as $k => [$label, $kind]) {
            $v = $kind === 'bool' ? (post($k) ? '1' : '0') : trim((string) post($k));
            if ($k === 'site_url') $v = rtrim($v, '/');
            if ($k === 'instagram') $v = ltrim($v, '@');
            set_setting($k, $v);
        }
        cache_clear();
        admin_back("ayarlar?sekme=$tab", 'Ayarlar kaydedildi.');
    }
    admin_view('settings', compact('fields', 'tab'));

/* ---------- hesap ---------- */
case 'hesap':
    $st = db()->prepare('SELECT * FROM users WHERE id = ?'); $st->execute([$user['id']]);
    $u = $st->fetch();
    if ($method === 'POST') {
        $act = (string) post('act', 'profil');
        if ($act === 'totp_start') {
            $_SESSION['totp_pending'] = totp_new_secret();
            admin_back('hesap');
        }
        if ($act === 'totp_enable') {
            $sec = (string) ($_SESSION['totp_pending'] ?? '');
            $c = $sec ? totp_verify($sec, (string) post('code')) : null;
            if (!$c) admin_back('hesap', 'Kod hatalı. Uygulamadaki güncel 6 haneli kodu girin.', 'err');
            [$plain, $hash] = recovery_codes_new();
            db()->prepare('UPDATE users SET totp_secret = ?, totp_recovery = ?, totp_last = ? WHERE id = ?')->execute([$sec, $hash, $c, $u['id']]);
            unset($_SESSION['totp_pending']);
            $_SESSION['recovery_show'] = $plain;
            security_log('2fa-acildi', $u['email']);
            admin_back('hesap', 'İki adımlı doğrulama açıldı. Kurtarma kodlarını güvenli bir yere kaydedin.');
        }
        if (!password_verify((string) post('current'), $u['password_hash'])) admin_back('hesap', 'Mevcut şifre hatalı.', 'err');
        if ($act === 'totp_disable') {
            db()->prepare('UPDATE users SET totp_secret = NULL, totp_recovery = NULL, totp_last = 0 WHERE id = ?')->execute([$u['id']]);
            security_log('2fa-kapatildi', $u['email']);
            admin_back('hesap', 'İki adımlı doğrulama kapatıldı.');
        }
        $name = trim((string) post('name')); $email = trim((string) post('email'));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) admin_back('hesap', 'Geçerli bir e-posta yazın.', 'err');
        $pw = (string) post('password');
        if ($pw !== '') {
            if ($p = password_problem($pw)) admin_back('hesap', $p, 'err');
            if ($pw !== post('password2')) admin_back('hesap', 'Yeni şifre tekrarı eşleşmiyor.', 'err');
        }
        db()->prepare('UPDATE users SET name = ?, email = ? WHERE id = ?')->execute([$name, $email, $u['id']]);
        if ($pw !== '') {
            db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($pw, PASSWORD_DEFAULT), $u['id']]);
            session_regenerate_id(true);
            security_log('sifre-degisti', $email);
        }
        admin_back('hesap', 'Hesap bilgileri güncellendi.');
    }
    $recovery = $_SESSION['recovery_show'] ?? null; unset($_SESSION['recovery_show']);
    admin_view('account', ['u' => $u, 'totp_pending' => $_SESSION['totp_pending'] ?? null, 'recovery' => $recovery]);

default:
    http_response_code(404);
    admin_view('notfound');
}
