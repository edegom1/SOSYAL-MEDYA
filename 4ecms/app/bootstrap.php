<?php
date_default_timezone_set('Europe/Istanbul');
mb_internal_encoding('UTF-8');
require __DIR__ . '/helpers.php';
require __DIR__ . '/types.php';
require __DIR__ . '/db.php';
require __DIR__ . '/seo.php';

if (cfg('debug')) { ini_set('display_errors', '1'); error_reporting(E_ALL); }
else { ini_set('display_errors', '0'); }
