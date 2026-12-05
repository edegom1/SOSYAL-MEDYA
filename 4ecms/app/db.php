<?php
/** Veritabanı bağlantısı, şema ve içerik yolu (path) yönetimi. */

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $path = cfg('db_path');
    $fresh = !file_exists($path);
    if (!is_dir(dirname($path))) mkdir(dirname($path), 0750, true);
    $pdo = new PDO('sqlite:' . $path, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    if ($fresh) @chmod($path, 0640);
    $pdo->exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');
    migrate($pdo);
    if ($fresh || !(int) $pdo->query('SELECT COUNT(*) FROM contents')->fetchColumn()) {
        require_once __DIR__ . '/seed.php';
        seed_database($pdo);
    }
    data_migrate($pdo);
    data_migrate_v3($pdo);
    data_migrate_v4($pdo);
    data_migrate_v5($pdo);
    data_migrate_v6($pdo);
    data_migrate_v7($pdo);
    data_migrate_v8($pdo);
    data_migrate_v9($pdo);
    return $pdo;
}

function migrate(PDO $pdo): void
{
    $pdo->exec(<<<SQL
    CREATE TABLE IF NOT EXISTS contents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        parent_id INTEGER REFERENCES contents(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        slug TEXT NOT NULL DEFAULT '',
        path TEXT UNIQUE,
        summary TEXT DEFAULT '',
        body TEXT DEFAULT '',
        data TEXT DEFAULT '{}',
        image TEXT DEFAULT '',
        image_alt TEXT DEFAULT '',
        meta_title TEXT DEFAULT '',
        meta_description TEXT DEFAULT '',
        focus_keyword TEXT DEFAULT '',
        canonical TEXT DEFAULT '',
        noindex INTEGER DEFAULT 0,
        status TEXT DEFAULT 'published',
        sort INTEGER DEFAULT 0,
        published_at TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_contents_type ON contents(type, status, sort);
    CREATE INDEX IF NOT EXISTS idx_contents_parent ON contents(parent_id);

    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);

    CREATE TABLE IF NOT EXISTS menu_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        menu TEXT NOT NULL DEFAULT 'main',
        parent_id INTEGER REFERENCES menu_items(id) ON DELETE CASCADE,
        label TEXT NOT NULL,
        url TEXT NOT NULL,
        sort INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT, email TEXT, phone TEXT, subject TEXT, budget TEXT,
        message TEXT, source TEXT, ip TEXT,
        is_read INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS redirects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        from_path TEXT UNIQUE NOT NULL,
        to_path TEXT NOT NULL,
        code INTEGER DEFAULT 301,
        hits INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS media (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file TEXT NOT NULL, alt TEXT DEFAULT '', width INTEGER, height INTEGER, size INTEGER,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
        last_login TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT, at INTEGER);
    SQL);
    // iki adımlı doğrulama sütunları (mevcut kurulumlarda otomatik eklenir)
    $cols = array_column($pdo->query('PRAGMA table_info(users)')->fetchAll(), 'name');
    foreach (['totp_secret' => 'TEXT', 'totp_recovery' => 'TEXT', 'totp_last' => 'INTEGER DEFAULT 0'] as $c => $t)
        if (!in_array($c, $cols, true)) $pdo->exec("ALTER TABLE users ADD COLUMN $c $t");
}

/**
 * Canlı sitedeki içerik güncellemeleri. Dosyalar yüklendikten sonraki ilk istekte bir kez çalışır.
 * v2 (Aralık 2026): WolfValley -> 4EMUSIC (301 ile), KurgumTv ve CRM projeleri, metinlerdeki eski bağlantılar.
 */
function data_migrate(PDO $pdo): void
{
    $v = (int) ($pdo->query("SELECT value FROM settings WHERE key = 'data_version'")->fetchColumn() ?: 1);
    if ($v >= 2) return;
    require_once __DIR__ . '/seed.php';
    $new = require __DIR__ . '/seed-data/projects-v2.php';
    $pdo->beginTransaction();
    try {
        $maxSort = (int) $pdo->query("SELECT COALESCE(MAX(sort), 0) FROM contents WHERE type = 'project'")->fetchColumn();
        $wolf = content_by_path('/projeler/wolfvalley', false);
        if ($wolf && !content_by_path('/projeler/4emusic', false)) {
            $m = $new['4emusic'];
            $pdo->prepare('UPDATE contents SET title = ?, slug = ?, summary = ?, body = ?, data = ?, meta_title = ?, meta_description = ?, focus_keyword = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
                ->execute([$m['title'], $m['slug'], $m['summary'], $m['body'], json_encode($m['data'], JSON_UNESCAPED_UNICODE), $m['meta_title'], $m['meta_description'], $m['focus_keyword'], $wolf['id']]);
            refresh_path((int) $wolf['id']); // /projeler/wolfvalley -> /projeler/4emusic (301)
        }
        foreach ($new as $key => $item) {
            if (content_by_path('/projeler/' . $item['slug'], false)) continue;
            $item['sort'] = ++$maxSort;
            seed_insert_items($pdo, [$item], null);
        }
        $rep = json_decode((string) @file_get_contents(__DIR__ . '/seed-data/v2-replacements.json'), true) ?: [];
        $st = $pdo->prepare('UPDATE contents SET body = REPLACE(body, ?, ?), meta_description = REPLACE(meta_description, ?, ?)');
        foreach ($rep as [$a, $b]) $st->execute([$a, $b, $a, $b]);
        $pdo->prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('data_version', '2')")->execute();
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        error_log('4E veri güncellemesi başarısız: ' . $e->getMessage());
        return;
    }
    setting('__reset');
    if (function_exists('cache_clear')) cache_clear();
}

/** v3 (Aralık 2026): 4EMUSIC, KurgumTv ve HumaFall kapak görselleri (yalnızca görseli boş olanlara). */
function data_migrate_v3(PDO $pdo): void
{
    $v = (int) ($pdo->query("SELECT value FROM settings WHERE key = 'data_version'")->fetchColumn() ?: 1);
    if ($v < 2 || $v >= 3) return;
    $covers = [
        '/projeler/4emusic'  => ['/assets/img/projeler/4emusic.webp', '4EMUSIC — Müziğin 4 Yüzü: Edo Demir, Ego Demir, Ebo ve Emo'],
        '/projeler/kurgumtv' => ['/assets/img/projeler/kurgumtv.webp', 'KurgumTV logosu ve sosyal medya hesapları'],
        '/projeler/humafall' => ['/assets/img/projeler/humafall.webp', 'HumaFall karakterleri: Serçe, forma giymiş Serçe, Papağan ve Kartal'],
    ];
    $st = $pdo->prepare("UPDATE contents SET image = ?, image_alt = ?, updated_at = CURRENT_TIMESTAMP WHERE path = ? AND (image IS NULL OR image = '')");
    foreach ($covers as $path => [$img, $alt]) $st->execute([$img, $alt, $path]);
    $pdo->prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('data_version', '3')")->execute();
    setting('__reset');
    if (function_exists('cache_clear')) cache_clear();
}

/** v4 (Aralık 2026): CRM Uygulaması yayında -> durum "Aktif", canlı bağlantı crm.4eyazilim.com (panelden elle değiştirilmişse dokunmaz). */
function data_migrate_v4(PDO $pdo): void
{
    $v = (int) ($pdo->query("SELECT value FROM settings WHERE key = 'data_version'")->fetchColumn() ?: 1);
    if ($v < 3 || $v >= 4) return;
    $crm = content_by_path('/projeler/crm-uygulamasi', false);
    if ($crm) {
        $d = $crm['data'];
        if (($d['status'] ?? '') === 'dev') $d['status'] = 'active';
        if (empty($d['link'])) $d['link'] = 'https://crm.4eyazilim.com';
        $pdo->prepare('UPDATE contents SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $crm['id']]);
    }
    $pdo->prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('data_version', '4')")->execute();
    setting('__reset');
    if (function_exists('cache_clear')) cache_clear();
}

/** v5 (Aralık 2026): HumaFall tarayıcıda oynanabilir (/oyunlar/humafall/), dikey 9:16 ekran. Panelden elle ayarlanmışsa dokunmaz. */
function data_migrate_v5(PDO $pdo): void
{
    $v = (int) ($pdo->query("SELECT value FROM settings WHERE key = 'data_version'")->fetchColumn() ?: 1);
    if ($v < 4 || $v >= 5) return;
    $huma = content_by_path('/projeler/humafall', false);
    if ($huma && is_file(dirname(__DIR__) . '/oyunlar/humafall/index.html')) {
        $d = $huma['data'];
        if (empty($d['game']) && empty($d['game_url'])) { $d['game'] = '/oyunlar/humafall/index.html'; $d['game_ratio'] = '9/16'; }
        $pdo->prepare('UPDATE contents SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $huma['id']]);
    }
    $pdo->prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('data_version', '5')")->execute();
    setting('__reset');
    if (function_exists('cache_clear')) cache_clear();
}

/** v6 (Aralık 2026): HumaFall artık oynanabilir ve indirilebilir -> durum "Prototip" yerine "Aktif". */
function data_migrate_v6(PDO $pdo): void
{
    $v = (int) ($pdo->query("SELECT value FROM settings WHERE key = 'data_version'")->fetchColumn() ?: 1);
    if ($v < 5 || $v >= 6) return;
    $huma = content_by_path('/projeler/humafall', false);
    if ($huma && ($huma['data']['status'] ?? '') === 'proto') {
        $d = $huma['data']; $d['status'] = 'active';
        $pdo->prepare('UPDATE contents SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $huma['id']]);
    }
    $pdo->prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('data_version', '6')")->execute();
    setting('__reset');
    if (function_exists('cache_clear')) cache_clear();
}

/** v7 (Aralık 2026): KurgumTV ve 4EMUSIC proje sayfalarında YouTube kanallarından son videolar. */
function data_migrate_v7(PDO $pdo): void
{
    $v = (int) ($pdo->query("SELECT value FROM settings WHERE key = 'data_version'")->fetchColumn() ?: 1);
    if ($v < 6 || $v >= 7) return;
    foreach (['/projeler/kurgumtv' => 'https://www.youtube.com/@KurgumTV', '/projeler/4emusic' => 'https://www.youtube.com/@4emusicTr'] as $path => $yt) {
        $c = content_by_path($path, false);
        if (!$c || !empty($c['data']['youtube'])) continue;
        $d = $c['data']; $d['youtube'] = $yt;
        $pdo->prepare('UPDATE contents SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $c['id']]);
    }
    $pdo->prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('data_version', '7')")->execute();
    setting('__reset');
    if (function_exists('cache_clear')) cache_clear();
}

/**
 * v8 (Aralık 2026): Issız Ada oyunu eklenir; Instagram kullanıcı adı "4eajans" ise "4eyazilim", marka adı "4E Ajans" ise "4E Yazılım" olur.
 * Oyun dosyaları /oyunlar/issiz-ada/ klasörüne (index.html ile) yüklenince sayfada otomatik oynanır.
 */
function data_migrate_v8(PDO $pdo): void
{
    $v = (int) ($pdo->query("SELECT value FROM settings WHERE key = 'data_version'")->fetchColumn() ?: 1);
    if ($v < 7 || $v >= 8) return;
    $pdo->prepare("UPDATE settings SET value = '4eyazilim' WHERE key = 'instagram' AND lower(replace(value, '@', '')) = '4eajans'")->execute();
    // marka adı "4E Ajans" -> "4E Yazılım" (başlık, gövde, özet, SEO alanları, veriler, menü ve ayarlar)
    $pdo->exec("UPDATE contents SET title = REPLACE(title, '4E Ajans', '4E Yazılım'), body = REPLACE(body, '4E Ajans', '4E Yazılım'), summary = REPLACE(summary, '4E Ajans', '4E Yazılım'), meta_title = REPLACE(meta_title, '4E Ajans', '4E Yazılım'), meta_description = REPLACE(meta_description, '4E Ajans', '4E Yazılım'), data = REPLACE(data, '4E Ajans', '4E Yazılım') WHERE title LIKE '%4E Ajans%' OR body LIKE '%4E Ajans%' OR summary LIKE '%4E Ajans%' OR meta_title LIKE '%4E Ajans%' OR meta_description LIKE '%4E Ajans%' OR data LIKE '%4E Ajans%'");
    $pdo->exec("UPDATE settings SET value = REPLACE(value, '4E Ajans', '4E Yazılım') WHERE value LIKE '%4E Ajans%'");
    try { $pdo->exec("UPDATE menu_items SET label = REPLACE(label, '4E Ajans', '4E Yazılım') WHERE label LIKE '%4E Ajans%'"); } catch (Throwable $e) {}
    // metinlerdeki eski kullanıcı adı (gövde, özet, SEO alanları, proje verileri)
    $pdo->exec("UPDATE contents SET body = REPLACE(body, '4eajans', '4eyazilim'), summary = REPLACE(summary, '4eajans', '4eyazilim'), meta_description = REPLACE(meta_description, '4eajans', '4eyazilim'), data = REPLACE(data, '4eajans', '4eyazilim') WHERE body LIKE '%4eajans%' OR summary LIKE '%4eajans%' OR meta_description LIKE '%4eajans%' OR data LIKE '%4eajans%'");
    if (!content_by_path('/projeler/issiz-ada', false)) {
        require_once __DIR__ . '/seed.php';
        $new = require __DIR__ . '/seed-data/projects-v8.php';
        $maxSort = (int) $pdo->query("SELECT COALESCE(MAX(sort), 0) FROM contents WHERE type = 'project'")->fetchColumn();
        foreach ($new as $item) { $item['sort'] = ++$maxSort; seed_insert_items($pdo, [$item], null); }
    }
    $pdo->prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('data_version', '8')")->execute();
    setting('__reset');
    if (function_exists('cache_clear')) cache_clear();
}

/** v9: Issız Ada oyunu yayında (tarayıcıda oynanır, APK + iOS PWA) → durum "Aktif". */
function data_migrate_v9(PDO $pdo): void
{
    $v = (int) ($pdo->query("SELECT value FROM settings WHERE key = 'data_version'")->fetchColumn() ?: 1);
    if ($v < 8 || $v >= 9) return;
    $c = content_by_path('/projeler/issiz-ada', false);
    if ($c) {
        $d = $c['data']; $d['status'] = 'active';
        $pdo->prepare('UPDATE contents SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $c['id']]);
    }
    $pdo->prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('data_version', '9')")->execute();
    setting('__reset');
    if (function_exists('cache_clear')) cache_clear();
}

/* ---------- içerik sorguları ---------- */

function content_decode(?array $row): ?array
{
    if (!$row) return null;
    $row['data'] = json_decode($row['data'] ?: '{}', true) ?: [];
    return $row;
}

function content_by_path(string $path, bool $onlyPublished = true): ?array
{
    $sql = 'SELECT * FROM contents WHERE path = ?' . ($onlyPublished ? " AND status = 'published'" : '');
    $st = db()->prepare($sql);
    $st->execute([$path]);
    return content_decode($st->fetch() ?: null);
}

function content_by_id(int $id): ?array
{
    $st = db()->prepare('SELECT * FROM contents WHERE id = ?');
    $st->execute([$id]);
    return content_decode($st->fetch() ?: null);
}

/** Belirli türdeki yayınlanmış içerikler. $parent: null = tümü, 0 = sadece kök, n = o üstün çocukları */
function contents(string $type, ?int $parent = null, int $limit = 0, array $where = []): array
{
    $sql = "SELECT * FROM contents WHERE type = ? AND status = 'published'";
    $args = [$type];
    if ($parent === 0) $sql .= ' AND parent_id IS NULL';
    elseif ($parent !== null) { $sql .= ' AND parent_id = ?'; $args[] = $parent; }
    foreach ($where as $k => $v) { $sql .= " AND json_extract(data, '$.$k') = ?"; $args[] = $v; }
    $sql .= $type === 'post' ? ' ORDER BY COALESCE(published_at, created_at) DESC' : ' ORDER BY sort, id';
    if ($limit) $sql .= ' LIMIT ' . (int) $limit;
    $st = db()->prepare($sql);
    $st->execute($args);
    return array_map('content_decode', $st->fetchAll());
}

function children_of(int $id): array
{
    $st = db()->prepare("SELECT * FROM contents WHERE parent_id = ? AND status = 'published' ORDER BY sort, id");
    $st->execute([$id]);
    return array_map('content_decode', $st->fetchAll());
}

/** Kökten bu içeriğe kadar olan zincir (breadcrumb için). */
function ancestors(array $c): array
{
    $chain = [];
    $guard = 0;
    while (!empty($c['parent_id']) && $guard++ < 20) {
        $c = content_by_id((int) $c['parent_id']);
        if (!$c) break;
        array_unshift($chain, $c);
    }
    return $chain;
}

/** Bir içeriğin SEF yolunu hesaplar: /{base}/{üst-slug}/{slug} */
function compute_path(array $c): ?string
{
    $t = ctype($c['type']);
    if (!$t || !$t['routable']) return null;
    $parts = [];
    $guard = 0;
    $cur = $c;
    while ($cur && $guard++ < 20) {
        if ($cur['slug'] !== '') array_unshift($parts, $cur['slug']);
        $cur = !empty($cur['parent_id']) ? content_by_id((int) $cur['parent_id']) : null;
    }
    if ($t['base']) array_unshift($parts, $t['base']);
    return '/' . implode('/', $parts);
}

/**
 * Yolu yeniden hesaplar; değiştiyse eski yoldan 301 yönlendirmesi ekler
 * ve alt içeriklerin yollarını da günceller.
 */
function refresh_path(int $id): void
{
    $c = content_by_id($id);
    if (!$c) return;
    $new = compute_path($c);
    if ($new === $c['path']) { foreach (children_of_any($id) as $ch) refresh_path((int) $ch['id']); return; }
    // benzersizlik
    if ($new !== null) {
        $base = $new; $i = 2;
        while (($o = content_by_path($new, false)) && (int) $o['id'] !== $id) $new = $base . '-' . $i++;
    }
    db()->prepare('UPDATE contents SET path = ? WHERE id = ?')->execute([$new, $id]);
    if ($c['path'] && $new && $c['path'] !== $new) add_redirect($c['path'], $new);
    foreach (children_of_any($id) as $ch) refresh_path((int) $ch['id']);
}

function children_of_any(int $id): array
{
    $st = db()->prepare('SELECT id FROM contents WHERE parent_id = ?');
    $st->execute([$id]);
    return $st->fetchAll();
}

function add_redirect(string $from, string $to, int $code = 301): void
{
    if ($from === $to) return;
    // zincirleri kır: eski hedefi $from olanları yeni hedefe çevir
    db()->prepare('UPDATE redirects SET to_path = ? WHERE to_path = ?')->execute([$to, $from]);
    db()->prepare('DELETE FROM redirects WHERE from_path = ?')->execute([$to]);
    db()->prepare('INSERT OR REPLACE INTO redirects (from_path, to_path, code) VALUES (?,?,?)')->execute([$from, $to, $code]);
}

/* ---------- ayarlar ---------- */

function setting(string $key, $default = '')
{
    static $cache = null;
    if ($cache === null) {
        $cache = [];
        foreach (db()->query('SELECT key, value FROM settings') as $r) $cache[$r['key']] = $r['value'];
    }
    if ($key === '__reset') { $cache = null; return null; }
    return ($cache[$key] ?? '') !== '' ? $cache[$key] : $default;
}

function set_setting(string $key, $value): void
{
    db()->prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')->execute([$key, (string) $value]);
    setting('__reset');
}

function menu_tree(string $menu = 'main'): array
{
    $st = db()->prepare('SELECT * FROM menu_items WHERE menu = ? ORDER BY sort, id');
    $st->execute([$menu]);
    $all = $st->fetchAll();
    $tree = [];
    foreach ($all as $m) if (!$m['parent_id']) { $m['children'] = []; $tree[$m['id']] = $m; }
    foreach ($all as $m) if ($m['parent_id'] && isset($tree[$m['parent_id']])) $tree[$m['parent_id']]['children'][] = $m;
    return array_values($tree);
}
