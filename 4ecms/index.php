<?php
/** 4E Yazılım CMS — ön denetleyici (tüm istekler buradan geçer). */
declare(strict_types=1);
require __DIR__ . '/app/bootstrap.php';

$path = request_path();
$admin = '/' . cfg('admin_path');

// PHP yerleşik sunucusu için statik dosyalar
if (PHP_SAPI === 'cli-server' && $path !== '/' && is_file(__DIR__ . $path) && !preg_match('~^/(app|storage|templates)/~', $path)) return false;

// Yönetim paneli
if ($path === $admin || str_starts_with($path, $admin . '/')) {
    require __DIR__ . '/admin/index.php';
    exit;
}

require __DIR__ . '/app/front.php';
front_dispatch($path);
