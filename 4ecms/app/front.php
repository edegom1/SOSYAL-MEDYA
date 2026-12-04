<?php
/** Ön yüz yönlendirmesi: URL normalizasyonu, özel adresler, içerik bulma, önbellek. */

function front_dispatch(string $path): void
{
    // 1) URL normalizasyonu (tek kanonik adres → yinelenen içerik yok)
    $norm = $path;
    if ($norm !== '/' && str_ends_with($norm, '/')) $norm = rtrim($norm, '/') ?: '/';
    if ($norm === '/index.php') $norm = '/';
    $lower = mb_strtolower($norm);
    if (!preg_match('~\.(xml|txt)$~', $norm) && $lower !== $norm) $norm = $lower;
    if ($norm !== $path) {
        $qs = $_SERVER['QUERY_STRING'] ?? '';
        redirect_to($norm . ($qs ? '?' . $qs : ''), 301);
    }

    // 2) Özel adresler
    if ($path === '/sitemap.xml') { header('Content-Type: application/xml; charset=utf-8'); echo render_sitemap(); return; }
    if ($path === '/robots.txt') { header('Content-Type: text/plain; charset=utf-8'); echo render_robots(); return; }
    if ($path === '/' . indexnow_key() . '.txt') { header('Content-Type: text/plain'); echo indexnow_key(); return; }
    if ($path === '/form/gonder' && is_post()) { handle_contact_form(); return; }

    // 3) Önbellek (yalnızca sorgu parametresiz GET ve oturum açmamış ziyaretçi)
    $cacheable = !is_post() && empty($_GET) && empty($_COOKIE['4esid']);
    if ($cacheable && ($html = cache_get($path))) { header('X-Cache: HIT'); echo $html; return; }

    // 4) İçerik
    $c = content_by_path($path);
    if (!$c) {
        // önizleme: yönetici taslağı görebilir
        if (isset($_GET['onizle']) && current_user()) $c = content_by_path($path, false);
    }
    if (!$c) {
        $st = db()->prepare('SELECT * FROM redirects WHERE from_path = ?');
        $st->execute([$path]);
        if ($r = $st->fetch()) {
            db()->prepare('UPDATE redirects SET hits = hits + 1 WHERE id = ?')->execute([$r['id']]);
            redirect_to($r['to_path'], (int) $r['code']);
        }
        http_response_code(404);
        echo render_page(null, '404');
        return;
    }

    $html = render_page($c);
    if ($cacheable && $c['status'] === 'published' && empty($GLOBALS['no_page_cache'])) cache_put($path, $html);
    echo $html;
}

/** İçeriğin türüne/şablonuna göre gövdeyi üretir ve ortak yerleşime (layout) sarar. */
function render_page(?array $c, ?string $force = null): string
{
    $seo = $c ? seo_for($c) : seo_for(null, ['title' => 'Sayfa bulunamadı | ' . setting('site_name'), 'robots' => 'noindex, follow']);
    if ($force) $tpl = $force;
    elseif ($c['type'] === 'page') $tpl = 'page-' . ($c['data']['template'] ?? 'default');
    else $tpl = $c['type'];
    if (!is_file(__DIR__ . '/../templates/' . $tpl . '.php')) $tpl = 'page-default';

    // Şablon $seo'yu referansla değiştirebilir (ek JSON-LD, başlık vb.)
    $body = view($tpl, ['page' => $c, 'seo' => &$seo]);
    return view('layout', ['page' => $c, 'seo' => $seo, 'body' => $body, 'tpl' => $tpl]);
}

/** İletişim / teklif formu: doğrulama, spam koruması, kayıt, e-posta, PRG. */
function handle_contact_form(): void
{
    start_session();
    $back = $_POST['_back'] ?? '/iletisim';
    if (!str_starts_with($back, '/')) $back = '/iletisim';
    $fail = function (string $msg) use ($back) { $_SESSION['form_error'] = $msg; $_SESSION['form_old'] = $_POST; redirect_to($back . '#form', 303); };

    if (!empty($_POST['website'])) redirect_to($back . '?gonderildi=1#form', 303); // bal küpü (bot)
    if (!form_token_valid((string) ($_POST['_t'] ?? ''))) $fail('Form doğrulanamadı, lütfen sayfayı yenileyip tekrar deneyin.');

    $name = trim($_POST['name'] ?? ''); $email = trim($_POST['email'] ?? ''); $phone = trim($_POST['phone'] ?? '');
    $msg = trim($_POST['message'] ?? '');
    if (mb_strlen($name) < 2) $fail('Lütfen adınızı yazın.');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) && mb_strlen(preg_replace('~\D~', '', $phone)) < 10) $fail('Size ulaşabilmemiz için geçerli bir e-posta veya telefon yazın.');
    if (mb_strlen($msg) < 5) $fail('Lütfen projenizden kısaca bahsedin.');
    if (empty($_POST['kvkk'])) $fail('Devam etmek için KVKK onayını işaretleyin.');

    // basit hız sınırı: aynı IP'den 10 dakikada en fazla 5 mesaj
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $st = db()->prepare("SELECT COUNT(*) FROM messages WHERE ip = ? AND created_at > datetime('now', '-10 minutes')");
    $st->execute([$ip]);
    if ($st->fetchColumn() >= 5) $fail('Çok fazla deneme yaptınız, lütfen biraz sonra tekrar deneyin.');

    $subject = trim($_POST['subject'] ?? 'Genel');
    db()->prepare('INSERT INTO messages (name, email, phone, subject, budget, message, source, ip) VALUES (?,?,?,?,?,?,?,?)')
        ->execute([$name, $email, $phone, $subject, trim($_POST['budget'] ?? ''), $msg, $back, $ip]);

    send_mail(setting('email'), 'Yeni teklif talebi — ' . $subject,
        "Ad Soyad: $name\nE-posta: $email\nTelefon: $phone\nKonu: $subject\nBütçe: " . ($_POST['budget'] ?? '') . "\nSayfa: $back\n\n$msg\n\nYönetim paneli: " . base_url() . '/' . cfg('admin_path') . '/mesajlar', $email);

    unset($_SESSION['form_old']);
    redirect_to($back . '?gonderildi=1#form', 303);
}

/**
 * Önbelleğe alınabilir sayfalar için oturumsuz form jetonu: zaman damgası + HMAC.
 * (Oturum tabanlı CSRF önbelleğe alınmış sayfalarda çalışmaz.)
 */
function form_token(): string
{
    $t = (string) time();
    return $t . '.' . substr(hash_hmac('sha256', $t, app_secret()), 0, 20);
}

function form_token_valid(string $tok): bool
{
    [$t, $h] = array_pad(explode('.', $tok, 2), 2, '');
    if (!ctype_digit($t) || !hash_equals(substr(hash_hmac('sha256', $t, app_secret()), 0, 20), $h)) return false;
    $age = time() - (int) $t;
    return $age >= 2 && $age < 86400 * 3;
}

function app_secret(): string
{
    $s = setting('app_secret');
    if (!$s) { $s = bin2hex(random_bytes(24)); set_setting('app_secret', $s); }
    return $s;
}
