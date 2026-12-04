<?php
/** Projeler / kendi ürünlerimiz */
return [
[
    'type' => 'project', 'title' => 'İmece', 'slug' => 'imece',
    'summary' => 'Samsun odaklı ev hizmetleri ilan–teklif pazaryeri: ihtiyacınızı ilan olarak açın, hizmet verenler teklif versin.',
    'meta_title' => 'İmece — Ev Hizmetleri İlan ve Teklif Pazaryeri',
    'meta_description' => 'İmece, Samsun odaklı ev hizmetleri pazaryeri: temizlik, tadilat, nakliye gibi işler için ilan açın, hizmet verenlerden teklif toplayın. 4E Yazılım projesi.',
    'focus_keyword' => 'ev hizmetleri pazaryeri',
    'data' => ['category' => 'saas', 'tag' => 'Pazaryeri Uygulaması', 'status' => 'dev', 'art' => 'a-imece', 'mono' => 'İmece', 'featured' => true,
        'features' => ['İlan oluşturma', 'Teklif toplama ve karşılaştırma', 'Hizmet veren profilleri', 'Puan ve yorum sistemi', 'Uygulama içi mesajlaşma'], 'tech' => ['React Native', 'Expo', 'Node.js']],
    'body' => <<<'HTML'
<h2>Problem</h2>
<p>Ev temizliği, küçük tadilat, boya, nakliye ya da montaj gibi işler için güvenilir birini bulmak çoğu zaman tanıdık tavsiyesine kalır. Fiyat karşılaştırmak için tek tek telefon açmak gerekir.</p>
<h2>Çözüm</h2>
<p>İmece'de kullanıcı ihtiyacını kısa bir ilanla anlatır; bölgedeki hizmet verenler ilana teklif gönderir. Kullanıcı teklifleri, hizmet verenlerin profillerini ve önceki yorumlarını karşılaştırarak seçimini yapar.</p>
<h2>Durum</h2>
<p>İmece şu anda geliştirme aşamasında ve ilk olarak Samsun'da hizmet vermesi planlanıyor. Benzer bir pazaryeri veya ilan–teklif platformu fikriniz varsa <a href="/hizmetler/mobil-uygulama-gelistirme">mobil uygulama geliştirme</a> hizmetimizi inceleyebilirsiniz.</p>
HTML,
],
[
    'type' => 'project', 'title' => 'Gelsin', 'slug' => 'gelsin',
    'summary' => 'Berbere gidemeyenler için: berberi eve, ofise, işyerine ya da hastaneye çağırma uygulaması. Berberler aylık abonelikle katılır.',
    'meta_title' => 'Gelsin — Adrese Berber Çağırma Uygulaması',
    'meta_description' => 'Gelsin, berberi eve, ofise, işyerine veya hastaneye çağırmayı sağlayan uygulama. Berberler aylık abonelikle katılır. 4E Yazılım\'ın geliştirdiği bir platform.',
    'focus_keyword' => 'eve berber çağırma',
    'data' => ['category' => 'saas', 'tag' => 'Abonelik Platformu', 'status' => 'dev', 'art' => 'a-gelsin', 'mono' => 'Gelsin', 'featured' => true,
        'features' => ['Konuma göre berber listesi', 'Eve, ofise, hastaneye hizmet', 'Randevu talebi', 'Berberler için aylık abonelik'], 'tech' => ['React Native', 'Harita ve konum', 'Push bildirim']],
    'body' => <<<'HTML'
<h2>Problem</h2>
<p>Hasta, yaşlı, hareket kısıtı olan ya da yoğun çalışan pek çok kişi berbere gitmekte zorlanır. Hastanede yatan bir yakını için berber bulmak ise çoğu zaman tesadüfe kalır.</p>
<h2>Çözüm</h2>
<p>Gelsin ile kullanıcı bulunduğu konuma hizmet veren berberleri görür ve adrese gelmesi için talep oluşturur. Berberler platforma aylık abonelikle katılarak yeni bir müşteri kanalı elde eder.</p>
<h2>Durum</h2>
<p>Gelsin geliştirme aşamasındadır. Randevu ve konum tabanlı bir platform düşünüyorsanız <a href="/cozumler/online-randevu-sistemi">online randevu sistemi</a> çözümümüze göz atabilirsiniz.</p>
HTML,
],
[
    'type' => 'project', 'title' => 'HumaFall', 'slug' => 'humafall',
    'summary' => 'Türk kültüründeki Hüma kuşundan ilham alan, sürükleyerek kontrol edilen, her yaşa uygun süzülme oyunu.',
    'meta_title' => 'HumaFall — Hüma Kuşu Süzülme Oyunu',
    'meta_description' => 'HumaFall, Türk kültüründeki Hüma kuşundan ilham alan, parmakla sürükleyerek oynanan, her yaşa uygun bir arcade süzülme oyunu. 4E Yazılım oyun projesi.',
    'focus_keyword' => 'humafall oyun',
    'data' => ['category' => 'game', 'tag' => 'Arcade Oyun', 'status' => 'proto', 'art' => 'a-huma', 'mono' => 'HumaFall', 'featured' => true,
        'features' => ['Sürükle–kontrol', 'Sonsuz mod', 'Skor tablosu'], 'tech' => ['Web (HTML5)', 'Mobil hedefli']],
    'body' => <<<'HTML'
<h2>Oyun hakkında</h2>
<p>HumaFall'da oyuncu, parmağını ekranda sürükleyerek Hüma kuşunu bir kuyunun içinde süzülerek yönlendirir. Engellerden kaçtıkça hız artar, skor yükselir. Adını, Türk ve İran mitolojisinde talih ve devleti simgeleyen efsanevi Hüma kuşundan alır.</p>
<h2>Tasarım yaklaşımı</h2>
<p>Tek parmakla, ilk saniyede anlaşılan bir kontrol; kısa ama tekrar oynatan oturumlar ve her yaştan oyuncuya hitap eden sade bir görsel dil hedeflendi.</p>
<h2>Durum</h2>
<p>HumaFall şu anda web prototipi aşamasındadır ve mobil mağazalar için geliştirilmektedir. Kendi oyun fikriniz için <a href="/hizmetler/oyun-gelistirme/2d-mobil-oyun">2D mobil oyun</a> sayfamıza göz atın.</p>
HTML,
],
...array_values(require __DIR__ . '/projects-v2.php'),
];
