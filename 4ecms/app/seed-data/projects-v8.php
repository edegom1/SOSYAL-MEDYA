<?php
/** Aralık 2026: Issız Ada oyunu (HTML5, tarayıcıda oynanır). Hem ilk kurulum hem canlı güncelleme bunu kullanır. */
return [
'issiz-ada' => [
    'type' => 'project', 'title' => 'Issız Ada', 'slug' => 'issiz-ada',
    'summary' => 'Kazazede olarak uyandığınız adalarda hayatta kalın: kaynak toplayın, alet üretin, mağaraları keşfedin, tekneyle yeni adalara geçin ve eski ekibin izini sürün.',
    'meta_title' => 'Issız Ada — Tarayıcıda Oynanan Hayatta Kalma ve Keşif Oyunu',
    'meta_description' => 'Issız Ada: 2D hayatta kalma ve keşif oyunu. Altı ada, mağaralar, alet üretimi, tekneyle seyahat ve keşif hikâyeleri. Tarayıcıda hemen oynayın.',
    'focus_keyword' => 'hayatta kalma oyunu',
    'data' => ['category' => 'game', 'tag' => 'Hayatta Kalma & Keşif Oyunu', 'status' => 'active', 'art' => 'a-huma', 'mono' => "ISSIZ\nADA", 'featured' => true,
        'game_ratio' => '16/9',
        'features' => [
            'Altı farklı ada: Kazazede Ana Adası, Sülfür Kayalıkları, Sisli Enkaz, Buzul Resifi, Mercan Koyu ve Eski Fener Adası',
            'Her adada kendi planı olan mağaralar; gizli bölmeler sürünerek, merdivenle ya da bombayla açılır',
            'Odun, taş, maden, yosun ve kil toplayıp halat, yay, merdiven, çömlek ve bomba gibi eşyalar üretme',
            'Tekneyle denizde seyahat ve toprak altındaki enkaz parçalarını dedektörle bulma',
            'Açlık, susuzluk, soğuk ve zehirli gaz gibi hayatta kalma baskıları',
            'Eski keşif ekibinin izini süren hikâyeler; sönmüş deniz fenerini yeniden yakma',
            'Gün-gece döngüsü, yenilenen kaynaklar ve otomatik kayıt'],
        'tech' => ['HTML5 Canvas', 'JavaScript', 'Piksel sanatı', 'Tarayıcıda oynanır']],
    'body' => <<<'HTML'
<h2>Issız Ada nedir?</h2>
<p>Issız Ada, üstten görünümlü, piksel sanatı çizimli bir hayatta kalma ve keşif oyunudur. Kıyıya vuran bir kazazedeyi yönetirsiniz: önce kamp kurar, odun ve taş toplar, ilk aletlerinizi üretirsiniz; sonra tekneyle başka adalara geçip mağaralara girer, enkaz parçalarını arar ve adalara dağılmış eski bir keşif ekibinin hikâyesini birleştirirsiniz.</p>
<h2>Nasıl oynanır?</h2>
<ul>
<li>Kaynakları toplayın: ağaçlar, kayalar, maden damarları, yosun ve kil adalarda yeniden doğar.</li>
<li>Kamp ateşinde ve yapım menüsünde halat, kazma, yay, merdiven, çömlek ve bomba gibi eşyalar üretin.</li>
<li>Açlığınıza, susuzluğunuza ve soğuğa dikkat edin; Sülfür Kayalıkları'ndaki zehirli gazdan yosun maskesiyle korunun.</li>
<li>Mağaralardaki yazıları okuyun, gizli bölmeleri açın, sandıklardan ipuçları ve ödüller çıkarın.</li>
<li>Keşif hikâyesini takip edin: işaret taşlarını inceleyin, terk edilmiş kampı bulun ve Eski Fener Adası'ndaki feneri yakın.</li>
</ul>
<h2>Tarayıcıda hemen oynayın</h2>
<p>Oyun kurulum gerektirmeden bu sayfadan oynanır; ilerlemeniz tarayıcınıza otomatik kaydedilir. Telefonda en iyi deneyim için tam ekranı kullanın.</p>
<p>Böyle bir oyun fikriniz mi var? <a href="/hizmetler/oyun-gelistirme">Oyun geliştirme hizmetimiz</a> hakkında bilgi alabilir veya <a href="/teklif-al">teklif isteyebilirsiniz</a>.</p>
HTML,
],
];
