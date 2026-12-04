<?php
date_default_timezone_set('Europe/Istanbul');
mb_internal_encoding('UTF-8');
require __DIR__ . '/helpers.php';
require __DIR__ . '/types.php';
require __DIR__ . '/db.php';
require __DIR__ . '/seo.php';
require __DIR__ . '/security.php';

if (cfg('debug')) { ini_set('display_errors', '1'); error_reporting(E_ALL); }
else { ini_set('display_errors', '0'); }

// Hata ayrıntıları ziyaretçiye gösterilmez; storage/logs altına yazılır.
if (!cfg('debug')) {
    $logDir = dirname(cfg('db_path')) . '/logs';
    if (!is_dir($logDir)) @mkdir($logDir, 0750, true);
    ini_set('log_errors', '1');
    if (is_dir($logDir) && is_writable($logDir)) ini_set('error_log', $logDir . '/php-hata.log');
    set_exception_handler(function (Throwable $e) {
        error_log('Yakalanmamış hata: ' . $e->getMessage() . ' @ ' . basename($e->getFile()) . ':' . $e->getLine());
        if (!headers_sent()) { http_response_code(500); header('Content-Type: text/html; charset=utf-8'); }
        echo '<!DOCTYPE html><meta charset="utf-8"><title>Geçici hata</title><body style="font-family:sans-serif;padding:3rem;text-align:center"><h1>Bir sorun oluştu</h1><p>Lütfen biraz sonra tekrar deneyin.</p><p><a href="/">Ana sayfa</a></p>';
    });
}
security_boot();
