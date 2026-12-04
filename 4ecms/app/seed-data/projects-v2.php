<?php
/** Aralık 2026 güncellemesi: 4EMUSIC (WolfValley'in yerine), KurgumTv, CRM. Hem ilk kurulum hem canlı güncelleme bunu kullanır. */
return [
'4emusic' => [
    'type' => 'project', 'title' => '4EMUSIC', 'slug' => '4emusic',
    'summary' => 'Kendi şarkılarımızı üretiyoruz; markanız, projeniz veya içerikleriniz için size özel müzik de üretebiliriz.',
    'meta_title' => '4EMUSIC — Özgün Şarkı ve Müzik Prodüksiyonu',
    'meta_description' => '4EMUSIC, 4E Yazılım\'ın müzik projesi. Kendi şarkılarımızı üretiyoruz; markanız, reklamınız veya videolarınız için size özel müzik de üretebiliriz.',
    'focus_keyword' => 'müzik prodüksiyonu',
    'data' => ['category' => 'media', 'tag' => 'Müzik Prodüksiyonu', 'status' => 'active', 'art' => 'a-music', 'mono' => "4E\nMUSIC", 'featured' => true,
        'features' => ['Kendi şarkılarımızın üretimi', 'Markalara ve projelere özel şarkı', 'Reklam, video ve sosyal medya için müzik', 'Oyun ve uygulamalar için müzik'],
        'tech' => ['Müzik prodüksiyonu']],
    'body' => <<<'HTML'
<h2>4EMUSIC nedir?</h2>
<p>4EMUSIC, 4E Yazılım'ın müzik projesidir. Kendi şarkılarımızı üretiyor ve yayınlıyoruz.</p>
<h2>Sizin için de üretebiliriz</h2>
<p>Markanız, reklam filminiz, sosyal medya videolarınız, oyununuz veya uygulamanız için size özel şarkı ve müzik üretebiliriz. Ürettiğimiz <a href="/hizmetler/oyun-gelistirme">oyunlarda</a> ve <a href="/hizmetler/sosyal-medya-yonetimi">sosyal medya içeriklerinde</a> de bu müzikleri kullanıyoruz.</p>
<p>Bir müzik projeniz varsa <a href="/teklif-al">teklif formundan</a> veya WhatsApp üzerinden bize yazabilirsiniz.</p>
HTML,
],
'kurgumtv' => [
    'type' => 'project', 'title' => 'KurgumTv', 'slug' => 'kurgumtv',
    'summary' => '3D ve 2D animasyon diziler, belgeseller ve daha birçok yapımın yer aldığı sosyal medya kanalımız. Sizin için de bu tür videolar hazırlayabiliriz.',
    'meta_title' => 'KurgumTv — Animasyon Dizi ve Belgesel Kanalı',
    'meta_description' => 'KurgumTv; 3D ve 2D animasyon diziler, belgeseller ve birçok yapımın yer aldığı sosyal medya kanalımız. Markanız için de animasyon ve video üretiyoruz.',
    'focus_keyword' => 'animasyon video',
    'data' => ['category' => 'media', 'tag' => 'Sosyal Medya Kanalı', 'status' => 'active', 'art' => 'a-kurgum', 'mono' => "KURGUM\nTV", 'featured' => true,
        'features' => ['3D animasyon diziler', '2D animasyon diziler', 'Belgeseller', 'Markalara özel animasyon ve video üretimi'],
        'tech' => ['3D animasyon', '2D animasyon', 'Video kurgu']],
    'body' => <<<'HTML'
<h2>KurgumTv nedir?</h2>
<p>KurgumTv; 3D ve 2D animasyon diziler, belgeseller ve daha birçok yapımın yer aldığı sosyal medya kanalımızdır. Senaryodan kurguya kadar yapımların tamamını kendimiz hazırlıyoruz.</p>
<h2>Sizin için de video üretebiliriz</h2>
<p>Markanızı anlatan bir animasyon, ürün tanıtım videosu, eğitim içeriği ya da belgesel tarzında bir yapım istiyorsanız, KurgumTv'de kullandığımız üretim sürecini sizin için de uygulayabiliriz. Videolarınızı <a href="/hizmetler/sosyal-medya-yonetimi">sosyal medya yönetimi</a> hizmetimizle birlikte yayına da alabiliriz.</p>
<p>Fikrinizi anlatmak için <a href="/teklif-al">teklif formunu</a> doldurabilir veya WhatsApp'tan yazabilirsiniz.</p>
HTML,
],
'crm' => [
    'type' => 'project', 'title' => 'CRM Uygulaması', 'slug' => 'crm-uygulamasi',
    'summary' => 'İşletmeler için geliştirdiğimiz müşteri ilişkileri yönetimi (CRM) uygulaması.',
    'meta_title' => 'CRM Uygulaması — Müşteri İlişkileri Yönetimi',
    'meta_description' => '4E Yazılım\'ın işletmeler için geliştirdiği müşteri ilişkileri yönetimi (CRM) uygulaması. Kendi CRM ihtiyacınız için de yazılım geliştirebiliriz.',
    'focus_keyword' => 'crm uygulaması',
    'data' => ['category' => 'saas', 'tag' => 'Müşteri İlişkileri Yönetimi', 'status' => 'active', 'link' => 'https://crm.4eyazilim.com', 'art' => 'a-crm', 'mono' => 'CRM', 'featured' => true,
        'features' => [], 'tech' => ['Web', 'Yönetim paneli']],
    'body' => <<<'HTML'
<h2>CRM uygulamamız</h2>
<p>İşletmelerin müşteri ilişkilerini tek bir yerden yönetebilmesi için geliştirdiğimiz CRM uygulamasıdır.</p>
<p>İşletmenize özel bir CRM veya yönetim paneli ihtiyacınız varsa <a href="/hizmetler/web-sitesi-tasarimi/web-yazilim-ve-yonetim-paneli">web yazılım ve yönetim paneli</a> hizmetimizi inceleyebilir ya da <a href="/teklif-al">teklif alabilirsiniz</a>.</p>
HTML,
],
];
