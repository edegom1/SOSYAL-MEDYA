<?php
/** @var array|null $page @var array $seo @var string $body @var string $tpl */
$site = setting('site_name', '4E Yazılım');
$isHome = $page && $page['path'] === '/';
?><!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($seo['title']) ?></title>
<meta name="description" content="<?= e($seo['description']) ?>">
<meta name="robots" content="<?= e($seo['robots']) ?>">
<link rel="canonical" href="<?= e($seo['canonical']) ?>">
<link rel="alternate" hreflang="tr-TR" href="<?= e($seo['canonical']) ?>">
<link rel="alternate" hreflang="x-default" href="<?= e($seo['canonical']) ?>">
<meta name="theme-color" content="#060a14">
<meta property="og:locale" content="tr_TR">
<meta property="og:type" content="<?= e($seo['og_type']) ?>">
<meta property="og:site_name" content="<?= e($site) ?>">
<meta property="og:title" content="<?= e($seo['title']) ?>">
<meta property="og:description" content="<?= e($seo['description']) ?>">
<meta property="og:url" content="<?= e($seo['canonical']) ?>">
<meta property="og:image" content="<?= e($seo['image']) ?>">
<meta name="twitter:card" content="summary_large_image">
<?php if ($page && $page['type'] === 'post'): ?>
<meta property="article:published_time" content="<?= e(date('c', strtotime($page['published_at'] ?: $page['created_at']))) ?>">
<meta property="article:modified_time" content="<?= e(date('c', strtotime($page['updated_at']))) ?>">
<?php endif; ?>
<?php if ($v = setting('google_verification')): ?><meta name="google-site-verification" content="<?= e($v) ?>"><?php endif; ?>
<?php if ($v = setting('yandex_verification')): ?><meta name="yandex-verification" content="<?= e($v) ?>"><?php endif; ?>
<?php if ($v = setting('bing_verification')): ?><meta name="msvalidate.01" content="<?= e($v) ?>"><?php endif; ?>
<link rel="icon" type="image/png" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="image" href="/assets/img/logo-amblem.webp">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= asset('css/site.css') ?>">
<script type="application/ld+json"><?= jsonld_graph($page, $seo) ?></script>
<?php if ($ga = setting('ga4_id')): ?>
<script async src="https://www.googletagmanager.com/gtag/js?id=<?= e($ga) ?>"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','<?= e($ga) ?>');</script>
<?php endif; ?>
<?= setting('head_code') /* yönetim panelinden eklenen ek kod */ ?>
</head>
<body class="<?= $isHome ? 'is-home' : 'is-inner' ?> tpl-<?= e($tpl) ?>">
<a class="skip" href="#icerik">İçeriğe geç</a>
<div class="progress" id="progress"></div>
<?php partial('header', ['page' => $page]); ?>
<main id="icerik">
<?= $body ?>
</main>
<?php partial('footer', ['page' => $page]); ?>
<script src="<?= asset('js/site.js') ?>" defer></script>
<?= setting('body_code') ?>
</body>
</html>
