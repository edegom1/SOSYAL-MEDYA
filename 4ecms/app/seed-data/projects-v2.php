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
    'type' => 'project', 'title' => 'KurgumTV', 'slug' => 'kurgumtv',
    'summary' => 'TikTok, Instagram, YouTube ve Facebook\'ta @KurgumTV adıyla yayın yapan sosyal medya kanalımız: 3D ve 2D animasyon diziler, belgeseller ve daha birçok yapım. Sizin için de bu tür videolar hazırlayabiliriz.',
    'meta_title' => 'KurgumTV — Animasyon Dizi ve Belgesel Kanalı',
    'meta_description' => 'KurgumTV; TikTok, Instagram, YouTube ve Facebook\'ta animasyon dizi ve belgesel yayınlayan kanalımız. Markanız için de video üretiyoruz.',
    'focus_keyword' => 'animasyon video',
    'data' => ['category' => 'media', 'tag' => 'Sosyal Medya Kanalları', 'status' => 'active', 'art' => 'a-kurgum', 'mono' => "KURGUM\nTV", 'featured' => true,
        'features' => ['3D animasyon diziler', '2D animasyon diziler', 'Belgeseller ve kısa yapımlar', 'TikTok, Instagram, YouTube ve Facebook\'ta yayın', 'Markalara özel animasyon ve video üretimi'],
        'tech' => ['3D animasyon', '2D animasyon', 'Video kurgu', 'Sosyal medya yayını']],
    'body' => <<<'HTML'
<h2>KurgumTV nedir?</h2>
<p>KurgumTV, 3D ve 2D animasyon diziler, belgeseller ve daha birçok yapımı yayınladığımız sosyal medya kanalımızdır. Senaryodan seslendirmeye, animasyondan kurguya kadar yapımların tamamını kendi ekibimizle hazırlıyoruz.</p>
<h2>Sosyal medya kanallarımız</h2>
<p>KurgumTV'yi dört platformda <strong>@KurgumTV</strong> adıyla takip edebilirsiniz:</p>
<ul>
<li><strong>TikTok:</strong> @KurgumTV — kısa animasyon bölümleri ve fragmanlar</li>
<li><strong>Instagram:</strong> @KurgumTV — Reels, kamera arkası ve yeni bölüm duyuruları</li>
<li><strong>YouTube:</strong> @KurgumTV — animasyon dizilerin ve belgesellerin uzun bölümleri</li>
<li><strong>Facebook:</strong> @KurgumTV — yeni yapımlar ve paylaşımlar</li>
</ul>
<p>Her yapımı platformun kendi formatına göre (dikey kısa video, uzun bölüm, kare paylaşım) ayrı ayrı hazırlıyoruz.</p>
<h2>Sizin için de video üretebiliriz</h2>
<p>Markanızı anlatan bir animasyon, ürün tanıtım videosu, eğitim içeriği ya da belgesel tarzında bir yapım istiyorsanız, KurgumTV'de kullandığımız üretim sürecini sizin için de uygulayabiliriz. Videolarınızı <a href="/hizmetler/sosyal-medya-yonetimi">sosyal medya yönetimi</a> hizmetimizle birlikte hesaplarınızda yayına da alabiliriz; müziklerini ise <a href="/projeler/4emusic">4EMUSIC</a> ile size özel üretebiliriz.</p>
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
