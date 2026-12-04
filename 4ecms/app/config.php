<?php
/**
 * 4E Yazılım CMS — temel yapılandırma.
 * Canlıya alırken yalnızca SITE_URL'i kontrol etmeniz yeterlidir.
 */
return [
    // Sonunda eğik çizgi olmadan. Boş bırakılırsa istekten otomatik algılanır.
    'site_url'   => getenv('SITE_URL') ?: '',
    'db_path'    => __DIR__ . '/../storage/site.sqlite',
    'cache_dir'  => __DIR__ . '/../storage/cache',
    'upload_dir' => __DIR__ . '/../uploads',
    'admin_path' => preg_match('~^[a-z0-9-]{3,40}$~', (string) getenv('ADMIN_PATH')) ? getenv('ADMIN_PATH') : 'yonetim',          // yönetim paneli adresi: /yonetim
    'timezone'   => 'Europe/Istanbul',
    'debug'      => (bool) getenv('APP_DEBUG'),
    'max_upload_mb' => 8,
];
