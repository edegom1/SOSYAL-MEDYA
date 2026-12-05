<?php
/** Hizmetler ve alt hizmetler (dallanan yapı: /hizmetler/{kök}/{alt}) */
return [
/* ================================================================ WEB */
[
    'type' => 'service', 'title' => 'Web Sitesi Tasarımı', 'slug' => 'web-sitesi-tasarimi',
    'summary' => 'Hızlı açılan, mobil uyumlu, Google\'da bulunabilen ve yönetim paneliyle kendiniz güncelleyebileceğiniz profesyonel web siteleri.',
    'meta_title' => 'Web Sitesi Tasarımı Samsun | Mobil Uyumlu, SEO Uyumlu',
    'meta_description' => 'Samsun\'da web sitesi tasarımı: mobil uyumlu, hızlı, SEO altyapılı ve yönetim panelli kurumsal siteler. Ücretsiz ön görüşme ve size özel teklif alın.',
    'focus_keyword' => 'web sitesi tasarımı samsun',
    'data' => [
        'icon' => 'web', 'featured' => true,
        'features' => ['Mobil öncelikli, her ekrana uyumlu tasarım', 'İçeriği kendiniz yönetebileceğiniz yönetim paneli', 'SEO uyumlu URL yapısı ve meta yönetimi', 'SSL sertifikası ve güvenlik önlemleri', 'Google Analytics ve Search Console kurulumu', 'WhatsApp, arama ve harita entegrasyonları', 'Hız optimizasyonu (görsel sıkıştırma, önbellek)', 'Kaynak kod ve alan adı sahipliği sizde'],
        'process' => ['Keşif | İşletmenizi, hedef kitlenizi ve rakiplerinizi inceleyip site haritasını çıkarıyoruz.', 'Tasarım | Mobil ve masaüstü ekranlarını tasarlıyor, onayınıza sunuyoruz.', 'Geliştirme | Onaylanan tasarımı hızlı ve SEO uyumlu bir altyapıyla kodluyoruz.', 'İçerik ve SEO | Sayfa başlıkları, açıklamalar ve görsellerin optimizasyonunu yapıyoruz.', 'Yayın | Alan adı, SSL ve sunucu kurulumu; Google\'a site haritası bildirimi.'],
        'faq' => [
            'Bir web sitesi ne kadar sürede hazır olur? | Tek sayfalık tanıtım siteleri genellikle 1–2 haftada, çok sayfalı kurumsal siteler 2–4 haftada yayına alınır. Süre, içeriklerin (metin ve görseller) bize ulaşma hızına da bağlıdır.',
            'Siteyi sonradan kendim güncelleyebilir miyim? | Evet. Kurumsal paketlerimizde yer alan yönetim paneliyle metinleri, görselleri, hizmetleri ve blog yazılarını teknik bilgi gerektirmeden güncelleyebilirsiniz.',
            'Alan adı ve hosting kimin adına olur? | Alan adı ve hosting sizin adınıza kaydedilir. Proje bittiğinde tüm erişim bilgilerini size teslim ederiz.',
            'Hazır tema mı kullanıyorsunuz? | Hayır. Tasarımı işletmenize özel hazırlıyoruz; bu sayede site hem markanızı yansıtır hem de gereksiz kodlardan arınmış olarak daha hızlı çalışır.',
        ],
    ],
    'body' => <<<'HTML'
<p>Bugün bir işletmeyi tanımayan müşterinin ilk yaptığı şey, telefonundan adını aramaktır. Karşısına çıkan web sitesi yavaş açılıyorsa, telefonda düzgün görünmüyorsa ya da güncel bilgi içermiyorsa, o müşteriyi daha ilk saniyelerde kaybedebilirsiniz. 4E Yazılım olarak <strong>web sitesi tasarımı</strong> hizmetimizde, sitenizi yalnızca güzel görünen bir vitrin olarak değil; müşteri kazandıran, aranma ve mesaj getiren bir satış aracı olarak kurguluyoruz.</p>

<h2>İyi bir web sitesinde neler olmalı?</h2>
<p>İyi bir sitenin ortak noktası, ziyaretçinin aradığını hızlıca bulması ve kolayca harekete geçebilmesidir. Bu yüzden her projede şu temel ilkeleri uyguluyoruz:</p>
<h3>Mobil öncelikli tasarım</h3>
<p>Ziyaretçilerin önemli bir kısmı sitenize telefondan gelir. Tasarımı önce mobil ekran için düşünüyor, ardından tablet ve masaüstüne genişletiyoruz. Butonlar parmakla rahat basılacak büyüklükte, yazılar ekrana sığacak şekilde ayarlanıyor; telefonla tek dokunuşta arama yapma ve WhatsApp'tan yazma imkânı sunuluyor.</p>
<h3>Hız</h3>
<p>Sayfanın açılması uzun sürdüğünde ziyaretçi beklemeden geri döner. Görselleri modern formatlarda sıkıştırıyor, gereksiz eklentilerden kaçınıyor, sayfaları önbellekle sunuyoruz. Hız aynı zamanda Google'ın sıralamada dikkate aldığı sinyallerden biridir.</p>
<h3>Arama motoru uyumu (SEO)</h3>
<p>Siteniz, Google'ın kolayca okuyup anlayabileceği şekilde inşa edilir: anlamlı ve Türkçe karakter sorunu olmayan URL'ler (ör. <em>/hizmetler/web-sitesi-tasarimi</em>), her sayfaya özel başlık ve açıklama, düzgün başlık hiyerarşisi, otomatik site haritası ve yapılandırılmış veri. Daha kapsamlı çalışma için <a href="/hizmetler/seo-hizmeti">SEO hizmetimizi</a> inceleyebilirsiniz.</p>
<h3>Güven veren içerik</h3>
<p>Hizmetlerinizi açıkça anlatan sayfalar, gerçek fotoğraflar, iletişim bilgilerinin her sayfada kolay erişilebilir olması ve SSL sertifikası ziyaretçinin güvenini artırır. İçerik konusunda desteğe ihtiyacınız varsa metinlerin hazırlanmasında da yardımcı oluyoruz.</p>

<h2>Hangi tür web sitesine ihtiyacınız var?</h2>
<p>Her işletmenin ihtiyacı farklıdır; bu yüzden web sitesi hizmetimizi alt başlıklara ayırdık:</p>
<ul>
<li><a href="/hizmetler/web-sitesi-tasarimi/tanitim-sitesi-landing-page">Tanıtım sitesi (landing page):</a> Yeni açılan işletmeler ve tek bir hizmeti öne çıkarmak isteyenler için hızlı ve etkili çözüm.</li>
<li><a href="/hizmetler/web-sitesi-tasarimi/kurumsal-web-sitesi">Kurumsal web sitesi:</a> Hizmetlerini, referanslarını ve ekibini detaylı anlatmak isteyen firmalar için çok sayfalı yapı.</li>
<li><a href="/hizmetler/web-sitesi-tasarimi/web-yazilim-ve-yonetim-paneli">Web yazılım ve yönetim paneli:</a> Randevu, üyelik, rezervasyon gibi işletmeye özel işlevler gerektiren projeler.</li>
</ul>
<p>Online satış yapmak istiyorsanız <a href="/hizmetler/e-ticaret-sitesi">e-ticaret sitesi</a> hizmetimize; kafe, klinik veya berber gibi belirli bir sektör için hazır bir çözüm arıyorsanız <a href="/cozumler">sektörel çözümlerimize</a> göz atabilirsiniz.</p>

<h2>Samsun'daki işletmeler için yerel avantaj</h2>
<p>Samsun merkezli bir ekip olarak İlkadım, Atakum, Canik ve Tekkeköy'deki işletmelerle yüz yüze görüşebiliyor, fotoğraf ve içerik hazırlığında yerinde destek verebiliyoruz. Yerel aramalarda görünür olmanız için Google İşletme Profilinizi sitenizle uyumlu hale getiriyor, harita ve yol tarifi bağlantılarını ekliyoruz. Türkiye'nin diğer şehirlerindeki müşterilerimizle ise çevrim içi toplantılarla aynı süreci yürütüyoruz.</p>

<h2>Yayından sonra ne oluyor?</h2>
<p>Site yayına alındıktan sonra da yanınızdayız. İlk dönemde fark edilen hataları ücretsiz düzeltiyoruz. Dilerseniz bakım paketlerimizle düzenli güncelleme, yedekleme ve küçük geliştirmeleri üstleniyoruz. Proje tamamlandığında kaynak kod, alan adı ve tüm hesap bilgileri size teslim edilir; hiçbir şekilde bize bağımlı kalmazsınız.</p>
HTML,
    'children' => [
        [
            'type' => 'service', 'title' => 'Kurumsal Web Sitesi', 'slug' => 'kurumsal-web-sitesi',
            'summary' => 'Hizmetlerinizi, referanslarınızı ve ekibinizi detaylı anlatan, yönetim panelli çok sayfalı kurumsal siteler.',
            'meta_title' => 'Kurumsal Web Sitesi Tasarımı | Yönetim Panelli',
            'meta_description' => 'Firmanıza özel kurumsal web sitesi: çok sayfalı yapı, yönetim paneli, blog, çok dil desteği ve SEO altyapısı. Size özel teklif için bize ulaşın.',
            'focus_keyword' => 'kurumsal web sitesi',
            'data' => ['icon' => 'web', 'features' => ['Hizmet, hakkımızda, referans ve iletişim sayfaları', 'Yönetim paneli ile kolay güncelleme', 'Blog / haber modülü', 'İsteğe bağlı çok dil desteği', 'Teklif ve iletişim formları']],
            'body' => <<<'HTML'
<p>Kurumsal web sitesi, firmanızın dijital dünyadaki resmi adresidir. Potansiyel müşteriler, iş ortakları ve hatta çalışmak isteyen adaylar sizi ilk olarak buradan tanır. Bu yüzden kurumsal sitenin hem güven vermesi hem de aradığı bilgiye ziyaretçiyi hızla ulaştırması gerekir.</p>
<h2>Kurumsal sitede yer alan bölümler</h2>
<p>Standart bir kurumsal sitede hakkımızda, hizmetler (her hizmet için ayrı sayfa), referanslar veya projeler, blog ve iletişim sayfaları yer alır. Her hizmet için ayrı bir sayfa açmak, Google'da o hizmetle ilgili aramalarda ayrı ayrı görünmenizi sağlar. Bu sitede de gördüğünüz gibi, hizmet sayfalarını alt başlıklara bölerek dallanan bir yapı kuruyoruz.</p>
<h2>Yönetim paneli</h2>
<p>Kurumsal sitelerimizde yer alan yönetim paneli ile yeni hizmet ekleyebilir, metinleri ve görselleri değiştirebilir, blog yazısı yayımlayabilir ve gelen teklif taleplerini görebilirsiniz. Her sayfanın Google'da görünecek başlığını ve açıklamasını da panelden düzenleyebilirsiniz.</p>
<h2>Kimler için uygun?</h2>
<p>Birden fazla hizmet sunan firmalar, üretim ve inşaat şirketleri, danışmanlık büroları, sağlık kuruluşları ve markasını büyütmek isteyen tüm işletmeler için uygundur. Henüz tek bir hizmeti tanıtmak istiyorsanız <a href="/hizmetler/web-sitesi-tasarimi/tanitim-sitesi-landing-page">tanıtım sitesi</a> daha hızlı ve ekonomik bir başlangıç olabilir.</p>
HTML,
        ],
        [
            'type' => 'service', 'title' => 'Tanıtım Sitesi (Landing Page)', 'slug' => 'tanitim-sitesi-landing-page',
            'summary' => 'Yeni açılan işletmeler ve kampanyalar için tek sayfalık, hızlı yayına alınan, dönüşüm odaklı tanıtım siteleri.',
            'meta_title' => 'Tanıtım Sitesi ve Landing Page Tasarımı',
            'meta_description' => 'Tek sayfalık tanıtım sitesi ve landing page tasarımı: hızlı yayın, mobil uyum, WhatsApp ve arama butonları, Google Haritalar entegrasyonu.',
            'focus_keyword' => 'landing page tasarımı',
            'data' => ['icon' => 'star', 'features' => ['Tek sayfada tüm temel bilgiler', 'WhatsApp ve tek dokunuşla arama', 'Google Haritalar konumu', 'Kampanya ve reklam trafiğine uygun yapı']],
            'body' => <<<'HTML'
<p>Tanıtım sitesi ya da diğer adıyla landing page, işletmenizi veya tek bir kampanyayı tek sayfada anlatan sade bir web sitesidir. Ziyaretçiyi oyalamadan doğrudan aksiyona yönlendirmek için tasarlanır: aramak, WhatsApp'tan yazmak ya da formu doldurmak.</p>
<h2>Ne zaman tercih edilmeli?</h2>
<ul><li>Yeni açılan ve hızlıca internette görünmek isteyen işletmeler</li><li>Instagram veya Google reklamlarından gelen ziyaretçiyi tek bir hedefe yönlendirmek isteyenler</li><li>Belirli bir ürün, etkinlik ya da kampanya için ayrı sayfa ihtiyacı</li></ul>
<h2>Sayfada neler yer alır?</h2>
<p>Güçlü bir başlık, sunduğunuz hizmetin kısa açıklaması, öne çıkan avantajlar, fotoğraflar, varsa müşteri yorumları, konum ve iletişim bilgileri. Her bölüm, ziyaretçiyi bir sonraki adıma geçirecek şekilde sıralanır.</p>
<h2>Sonradan büyütülebilir mi?</h2>
<p>Evet. İşletmeniz büyüdüğünde tanıtım sitenizi çok sayfalı bir <a href="/hizmetler/web-sitesi-tasarimi/kurumsal-web-sitesi">kurumsal web sitesine</a> dönüştürebiliriz. Alan adınız ve kazandığınız arama geçmişi korunur.</p>
HTML,
        ],
        [
            'type' => 'service', 'title' => 'Web Yazılım ve Yönetim Paneli', 'slug' => 'web-yazilim-ve-yonetim-paneli',
            'summary' => 'Randevu, üyelik, rezervasyon, teklif ve stok gibi işletmenize özel süreçleri yöneten web tabanlı yazılımlar.',
            'meta_title' => 'Özel Web Yazılım ve Yönetim Paneli Geliştirme',
            'meta_description' => 'İşletmenize özel web yazılım: randevu, üyelik, rezervasyon ve stok yönetimi için güvenli yönetim paneli. İhtiyacınızı anlatın, teklif alın.',
            'focus_keyword' => 'özel web yazılım',
            'data' => ['icon' => 'tool', 'features' => ['İşletmeye özel iş akışları', 'Rol ve yetki yönetimi', 'Raporlar ve dışa aktarma', 'Mobil uyumlu panel']],
            'body' => <<<'HTML'
<p>Hazır yazılımlar her işletmenin ihtiyacına tam oturmaz. Excel tablolarıyla, defterlerle ya da birbirinden kopuk uygulamalarla yürüyen süreçleri tek bir web tabanlı panelde toplamak hem zaman kazandırır hem de hataları azaltır.</p>
<h2>Neler geliştiriyoruz?</h2>
<ul><li>Online randevu ve rezervasyon sistemleri</li><li>Üyelik ve müşteri portalları</li><li>Teklif, sipariş ve stok takip panelleri</li><li>Personel ve vardiya yönetimi</li><li>Abonelik tabanlı platformlar (SaaS)</li></ul>
<h2>Nasıl ilerliyoruz?</h2>
<p>Önce mevcut iş akışınızı birlikte çıkarıyoruz: kim, neyi, hangi sırayla yapıyor? Ardından en çok zaman kaybettiren adımları belirleyip önce onları çözen bir ilk sürüm geliştiriyoruz. Sistemi kullanmaya başladıktan sonra gelen geri bildirimlerle adım adım büyütüyoruz.</p>
<h2>Güvenlik ve veriler</h2>
<p>Panellerde rol bazlı yetkilendirme, şifrelerin güvenli saklanması, düzenli yedekleme ve kayıt (log) tutma standarttır. Kişisel veri işleyen sistemlerde KVKK gerekliliklerini göz önünde bulunduruyoruz. Benzer bir sistemi mobil uygulama olarak da istiyorsanız <a href="/hizmetler/mobil-uygulama-gelistirme">mobil uygulama geliştirme</a> hizmetimizi inceleyin.</p>
HTML,
        ],
    ],
],
/* ================================================================ MOBİL */
[
    'type' => 'service', 'title' => 'Mobil Uygulama Geliştirme', 'slug' => 'mobil-uygulama-gelistirme',
    'summary' => 'iOS ve Android için tek kod tabanıyla geliştirilen, App Store ve Google Play yayın süreci dahil mobil uygulamalar.',
    'meta_title' => 'Mobil Uygulama Geliştirme | iOS ve Android',
    'meta_description' => 'iOS ve Android mobil uygulama geliştirme: React Native ile tek kod tabanı, push bildirim, ödeme, harita ve App Store / Google Play yayın desteği.',
    'focus_keyword' => 'mobil uygulama geliştirme',
    'data' => [
        'icon' => 'mobile', 'featured' => true,
        'features' => ['iOS ve Android için tek kod tabanı (React Native / Expo)', 'Push bildirim', 'Uygulama içi satın alma ve abonelik', 'Harita, konum ve rota özellikleri', 'Kullanıcı girişi ve profil yönetimi', 'Web tabanlı yönetim paneli', 'App Store ve Google Play yayın süreci', 'Yayın sonrası sürüm güncellemeleri'],
        'process' => ['Fikir ve kapsam | Uygulamanın çözdüğü problemi, hedef kullanıcıyı ve ilk sürümde olması gereken özellikleri belirliyoruz.', 'Prototip | Tıklanabilir ekran tasarımlarıyla uygulamayı kodlamadan önce deneyimlemenizi sağlıyoruz.', 'Geliştirme | Test sürümlerini telefonunuza yükleyerek ilerlemeyi haftalık gösteriyoruz.', 'Mağaza yayını | Ekran görüntüleri, açıklamalar ve mağaza başvurularını hazırlıyoruz.', 'Büyüme | Kullanıcı geri bildirimleri ve verilerle yeni sürümleri planlıyoruz.'],
        'faq' => [
            'iOS ve Android için ayrı ayrı mı geliştiriyorsunuz? | Çoğu projede React Native ile tek kod tabanından iki platform için uygulama üretiyoruz. Bu, geliştirme süresini ve bakım maliyetini önemli ölçüde azaltır. Platforma özel derin bir ihtiyaç varsa bunu keşif aşamasında belirtiriz.',
            'Mağaza hesaplarının ücretini kim öder? | Apple Developer (yıllık) ve Google Play Console (tek seferlik) hesap ücretleri doğrudan mağazalara ödenir ve hesaplar sizin adınıza açılır. Kurulum ve başvuru sürecini biz yönetiriz.',
            'Uygulamanın ilk sürümü ne kadar sürer? | Kapsama göre değişmekle birlikte çekirdek özellikleri içeren bir ilk sürüm (MVP) genellikle 4–8 hafta, daha kapsamlı uygulamalar 8–12 hafta ve üzeri sürer.',
            'Uygulamamı daha sonra güncelleyebilir miyim? | Evet. Yayın sonrası sürüm güncellemeleri, işletim sistemi uyumluluğu ve yeni özellikler için bakım paketlerimizden yararlanabilirsiniz.',
        ],
    ],
    'body' => <<<'HTML'
<p>Müşterileriniz gün boyunca en çok telefonlarının başında. Bir mobil uygulama; randevu almayı, sipariş vermeyi, hizmet çağırmayı ya da sizinle iletişime geçmeyi birkaç dokunuşa indirir. Ancak her fikir uygulama olmayı gerektirmez ve her uygulama başarılı olmaz. 4E Yazılım olarak <strong>mobil uygulama geliştirme</strong> sürecine, önce fikrinizin bir uygulamaya gerçekten ihtiyaç duyup duymadığını birlikte değerlendirerek başlıyoruz.</p>

<h2>Neden React Native ile geliştiriyoruz?</h2>
<p>React Native, tek bir kod tabanından hem iOS hem de Android uygulaması üretmeyi sağlayan, dünyada yaygın olarak kullanılan bir teknolojidir. Bu yaklaşımın işletmeniz için anlamı şudur:</p>
<ul>
<li><strong>Daha kısa geliştirme süresi:</strong> İki ayrı uygulama yerine tek bir proje geliştirilir.</li>
<li><strong>Daha düşük bakım maliyeti:</strong> Bir özellik eklendiğinde iki platformda birden güncellenir.</li>
<li><strong>Tutarlı deneyim:</strong> Kullanıcılarınız hangi telefonu kullanırsa kullansın aynı akışı görür.</li>
</ul>
<p>Detaylar için <a href="/hizmetler/mobil-uygulama-gelistirme/react-native-uygulama">React Native uygulama</a> sayfamızı okuyabilirsiniz. Platforma özel ihtiyaçlar için <a href="/hizmetler/mobil-uygulama-gelistirme/ios-uygulama-gelistirme">iOS</a> ve <a href="/hizmetler/mobil-uygulama-gelistirme/android-uygulama-gelistirme">Android</a> sayfalarımızda yayın süreçlerini anlattık.</p>

<h2>Önce MVP, sonra büyüme</h2>
<p>Kapsamlı bir uygulamayı tek seferde geliştirmek hem maliyetli hem de risklidir; çünkü kullanıcıların hangi özelliği gerçekten kullanacağını yayından önce bilmek zordur. Bu yüzden genellikle <strong>MVP</strong> (en küçük çalışan ürün) ile başlamayı öneriyoruz: uygulamanın ana değerini sunan çekirdek özellikler önce yayına alınır, gerçek kullanıcı verisiyle sonraki adımlar planlanır.</p>
<p>Bu yaklaşımı kendi ürünlerimizde de uyguluyoruz. Ev hizmetleri pazaryeri <a href="/projeler/imece">İmece</a> ve berber çağırma uygulaması <a href="/projeler/gelsin">Gelsin</a> bu şekilde geliştirilen projelerimizden.</p>

<h2>Uygulamalarda sık kullanılan özellikler</h2>
<h3>Kullanıcı hesabı ve profil</h3>
<p>Telefon numarası, e-posta veya Google/Apple ile giriş; profil, adres ve geçmiş işlemler.</p>
<h3>Bildirimler</h3>
<p>Randevu hatırlatması, kampanya duyurusu veya sipariş durumu gibi bilgileri anında iletmek için push bildirimler.</p>
<h3>Ödeme ve abonelik</h3>
<p>Kredi kartıyla ödeme, uygulama içi satın alma ve aylık abonelik modelleri. Abonelikle gelir elde eden platformlarda mağaza kurallarına uygun yapı kuruyoruz.</p>
<h3>Harita ve konum</h3>
<p>Yakındaki hizmet verenleri gösterme, adres seçme, rota çizme gibi konum tabanlı özellikler.</p>
<h3>Yönetim paneli</h3>
<p>Uygulamadaki içerikleri, kullanıcıları, siparişleri ve bildirimleri yönettiğiniz web tabanlı panel.</p>

<h2>Mağaza süreci ve sonrası</h2>
<p>App Store ve Google Play'in kendi inceleme kuralları vardır; özellikle Apple incelemesi uygulamanın içeriğine ve işlevine dikkat eder. Ekran görüntülerini, açıklamaları, gizlilik bildirimlerini hazırlıyor ve başvuru sürecini yönetiyoruz. Yayından sonra işletim sistemi güncellemelerine uyum ve yeni sürümler için bakım desteği sunuyoruz.</p>
HTML,
    'children' => [
        [
            'type' => 'service', 'title' => 'iOS Uygulama Geliştirme', 'slug' => 'ios-uygulama-gelistirme',
            'summary' => 'iPhone ve iPad kullanıcıları için App Store kurallarına uygun, akıcı ve güvenli iOS uygulamaları.',
            'meta_title' => 'iOS Uygulama Geliştirme | App Store Yayını',
            'meta_description' => 'iPhone ve iPad için iOS uygulama geliştirme: App Store inceleme kurallarına uygun yapı, TestFlight test süreci ve yayın desteği. Teklif alın.',
            'focus_keyword' => 'ios uygulama geliştirme',
            'data' => ['icon' => 'mobile', 'features' => ['App Store inceleme kurallarına uygun yapı', 'TestFlight ile yayın öncesi test', 'Apple ile giriş ve uygulama içi satın alma', 'Gizlilik bildirimlerinin hazırlanması']],
            'body' => <<<'HTML'
<p>iOS kullanıcıları uygulamalardan akıcı bir deneyim ve tutarlı bir tasarım bekler. Apple ise App Store'a giren her uygulamayı belirli kurallar çerçevesinde inceler. Bu iki beklentiyi baştan hesaba katarak geliştirdiğimiz uygulamalar, inceleme sürecinde sürprizlerle karşılaşma riskini azaltır.</p>
<h2>Geliştirme ve test</h2>
<p>Uygulamalarımızı çoğunlukla React Native ile geliştiriyor, gerektiğinde iOS'a özel modüller ekliyoruz. Yayından önce uygulamanızı <strong>TestFlight</strong> üzerinden kendi iPhone'unuza yükleyip deneyebilirsiniz.</p>
<h2>App Store yayını</h2>
<p>Apple Developer hesabının açılması, uygulama kimlikleri, ekran görüntüleri, açıklama metinleri ve gizlilik etiketlerinin hazırlanması dahil tüm başvuru sürecini yönetiyoruz. İnceleme sonucunda talep edilen düzeltmeleri yapıp uygulamayı yayına alıyoruz.</p>
<h2>Dikkat edilmesi gerekenler</h2>
<ul><li>Dijital içerik ve abonelik satışlarında Apple'ın uygulama içi satın alma kuralları geçerlidir.</li><li>Kullanıcı hesabı açılan uygulamalarda hesabı silme seçeneği sunulmalıdır.</li><li>Kişisel veri toplayan uygulamalar gizlilik bilgilerini açıkça belirtmelidir.</li></ul>
<p>Android tarafı için <a href="/hizmetler/mobil-uygulama-gelistirme/android-uygulama-gelistirme">Android uygulama geliştirme</a> sayfamıza bakabilirsiniz.</p>
HTML,
        ],
        [
            'type' => 'service', 'title' => 'Android Uygulama Geliştirme', 'slug' => 'android-uygulama-gelistirme',
            'summary' => 'Farklı marka ve ekran boyutlarındaki Android cihazlarda sorunsuz çalışan, Google Play\'e hazır uygulamalar.',
            'meta_title' => 'Android Uygulama Geliştirme | Google Play Yayını',
            'meta_description' => 'Android uygulama geliştirme: farklı cihaz ve ekranlarda test, Google Play Console kurulumu, kapalı test ve yayın süreci. Ücretsiz teklif alın.',
            'focus_keyword' => 'android uygulama geliştirme',
            'data' => ['icon' => 'mobile', 'features' => ['Farklı ekran boyutları ve cihazlarda test', 'Google Play kapalı/açık test süreçleri', 'Push bildirim ve konum izinleri', 'Uygulama paketi (AAB) hazırlığı']],
            'body' => <<<'HTML'
<p>Türkiye'de akıllı telefon kullanıcılarının büyük bölümü Android cihaz kullanır. Bu cihazlar farklı markalardan, farklı ekran boyutlarından ve farklı Android sürümlerinden oluşur; bu yüzden Android uygulamalarında geniş cihaz yelpazesinde test yapmak kritik önemdedir.</p>
<h2>Geliştirme yaklaşımımız</h2>
<p>React Native ile geliştirdiğimiz uygulamaları farklı ekran boyutlarında ve sürümlerde test ediyoruz. Geliştirme sürecinde test sürümünü (APK) doğrudan telefonunuza yükleyip deneyebilirsiniz.</p>
<h2>Google Play yayını</h2>
<p>Google Play Console hesabının kurulumu, mağaza sayfası, içerik derecelendirmesi, veri güvenliği formu ve uygulama paketinin hazırlanmasını üstleniyoruz. Yeni geliştirici hesaplarında Google'ın yayından önce kapalı test şartı arayabildiğini hesaba katarak test sürecini planlıyoruz.</p>
<h2>Sonrası</h2>
<p>Google Play, uygulamaların belirli aralıklarla güncel Android sürümlerini hedeflemesini ister. Bakım paketlerimizle bu güncellemeleri zamanında yaparak uygulamanızın mağazada kalmasını sağlıyoruz. iPhone kullanıcıları için de yayın planlıyorsanız <a href="/hizmetler/mobil-uygulama-gelistirme/ios-uygulama-gelistirme">iOS uygulama geliştirme</a> sayfamızı inceleyin.</p>
HTML,
        ],
        [
            'type' => 'service', 'title' => 'React Native Uygulama', 'slug' => 'react-native-uygulama',
            'summary' => 'Tek kod tabanıyla iOS ve Android\'de çalışan, hızlı geliştirilen ve kolay bakımı yapılan React Native uygulamaları.',
            'meta_title' => 'React Native ile Mobil Uygulama Geliştirme',
            'meta_description' => 'React Native ve Expo ile tek kod tabanından iOS ve Android uygulama: daha kısa geliştirme süresi, kolay güncelleme ve tutarlı kullanıcı deneyimi.',
            'focus_keyword' => 'react native uygulama',
            'data' => ['icon' => 'mobile', 'features' => ['Tek kod tabanı, iki platform', 'Expo ile hızlı test ve dağıtım', 'Yerel (native) modül desteği', 'Web paneli ile ortak altyapı']],
            'body' => <<<'HTML'
<p>React Native, mobil uygulamaların JavaScript/TypeScript ile yazılıp hem iOS hem de Android'de yerel bileşenlerle çalışmasını sağlayan açık kaynaklı bir teknolojidir. Pek çok tanınmış uygulama da bu teknolojiyle geliştirilmektedir.</p>
<h2>İşletmenize faydası</h2>
<ul><li><strong>Zaman ve maliyet:</strong> İki ayrı ekip ve iki ayrı kod yerine tek proje.</li><li><strong>Hızlı güncelleme:</strong> Bir değişiklik iki platformda birden yapılır.</li><li><strong>Ortak altyapı:</strong> Web sitesi ve yönetim paneliyle aynı dilde geliştirilebilir.</li></ul>
<h2>Expo ile geliştirme</h2>
<p>Geliştirme sürecinde Expo araçlarını kullanıyoruz. Bu sayede uygulamanın test sürümünü telefonunuzda anında açabilir, geliştirme ilerledikçe değişiklikleri hemen görebilirsiniz.</p>
<h2>Ne zaman uygun değil?</h2>
<p>Yoğun 3B grafik gerektiren oyunlar veya cihaz donanımına çok derin erişim isteyen özel uygulamalarda farklı teknolojiler daha uygun olabilir. Oyun projeleri için <a href="/hizmetler/oyun-gelistirme">oyun geliştirme</a> hizmetimize göz atın; doğru teknolojiye keşif aşamasında birlikte karar veririz.</p>
HTML,
        ],
    ],
],
/* ================================================================ E-TİCARET */
[
    'type' => 'service', 'title' => 'E-Ticaret Sitesi', 'slug' => 'e-ticaret-sitesi',
    'summary' => 'Sanal POS, kargo entegrasyonu, stok ve sipariş yönetimiyle 7/24 satış yapan, mobil uyumlu online mağazalar.',
    'meta_title' => 'E-Ticaret Sitesi Kurulumu | Sanal POS ve Kargo',
    'meta_description' => 'E-ticaret sitesi kurulumu: sanal POS, kargo entegrasyonu, stok ve sipariş yönetimi, kampanya ve kupon sistemi. Online mağazanız için teklif alın.',
    'focus_keyword' => 'e-ticaret sitesi',
    'data' => [
        'icon' => 'cart', 'featured' => true,
        'features' => ['Sınırsız ürün ve kategori', 'Sanal POS ile kredi kartı ödemesi', 'Kargo firması entegrasyonu ve takip', 'Stok, sipariş ve iade yönetimi', 'Kampanya, kupon ve indirim kurgusu', 'Üyelik ve misafir alışveriş', 'Mesafeli satış ve yasal metin altyapısı', 'Ürün sayfalarında SEO ve yapılandırılmış veri'],
        'process' => ['Ürün ve süreç analizi | Ürün yapınızı, varyantları, kargo ve iade süreçlerinizi çıkarıyoruz.', 'Ödeme ve kargo | Sanal POS ve kargo anlaşmalarınıza uygun entegrasyonları planlıyoruz.', 'Tasarım ve geliştirme | Satın almayı kolaylaştıran ürün ve sepet akışlarını kuruyoruz.', 'Ürün yükleme | Ürünlerinizi toplu veya tek tek yüklemenize yardımcı oluyoruz.', 'Yayın ve eğitim | Mağazayı yayına alıp yönetim panelinin kullanımını gösteriyoruz.'],
        'faq' => [
            'Sanal POS için ne yapmam gerekiyor? | Bankanızdan veya bir ödeme kuruluşundan sanal POS başvurusu yapmanız gerekir. Başvuru için gerekli site koşullarını (yasal metinler, iletişim bilgileri, SSL) biz hazırlıyoruz ve entegrasyonu tamamlıyoruz.',
            'Pazaryerlerinde satış yapıyorum, kendi siteme ihtiyacım var mı? | Pazaryerleri satış için önemli bir kanal olsa da komisyon ve kurallar üzerinde kontrolünüz sınırlıdır. Kendi siteniz, müşteri ilişkisini ve marka değerini size ait bir kanalda büyütmenizi sağlar. İkisini birlikte kullanmak çoğu işletme için en sağlıklısıdır.',
            'Mağazamı kendim yönetebilir miyim? | Evet. Ürün ekleme, fiyat ve stok güncelleme, sipariş takibi ve kampanya oluşturma işlemlerini yönetim panelinden yapabilirsiniz.',
        ],
    ],
    'body' => <<<'HTML'
<p>Dükkânınız kapandığında da satış yapmaya devam etmenin en doğrudan yolu bir <strong>e-ticaret sitesidir</strong>. Ancak iyi bir online mağaza; yalnızca ürünlerin listelendiği bir sayfa değil, ödemenin güvenle alındığı, kargonun takip edildiği, stokların doğru tutulduğu ve müşterinin tekrar geri döndüğü bir sistemdir. 4E Yazılım olarak online mağazanızı bu bütünün tamamını düşünerek kuruyoruz.</p>

<h2>Satış getiren bir e-ticaret sitesinin temelleri</h2>
<h3>Kolay ve güvenli ödeme</h3>
<p>Müşterinin sepetten vazgeçmesinin en sık nedenlerinden biri karmaşık ödeme adımlarıdır. Ödeme sayfasını olabildiğince sade tutuyor, misafir olarak alışveriş seçeneği sunuyor ve sanal POS entegrasyonunu 3D Secure ile güvenli hale getiriyoruz. Teknik ayrıntılar için <a href="/hizmetler/e-ticaret-sitesi/sanal-pos-ve-kargo-entegrasyonu">sanal POS ve kargo entegrasyonu</a> sayfamızı inceleyebilirsiniz.</p>
<h3>İkna eden ürün sayfaları</h3>
<p>Net fotoğraflar, açık ve dürüst ürün açıklamaları, beden/renk gibi varyantların kolay seçimi, stok ve kargo süresi bilgisi satın alma kararını kolaylaştırır. Ürün sayfalarını Google'ın ürün sonuçlarında daha iyi anlaşılması için yapılandırılmış verilerle destekliyoruz.</p>
<h3>Mobil deneyim</h3>
<p>Online alışverişin önemli bir bölümü telefondan yapılır. Kategori gezinmesinden ödeme adımına kadar tüm akışı önce mobil için tasarlıyoruz.</p>

<h2>Yönetim paneli ile neler yapabilirsiniz?</h2>
<ul>
<li>Ürün, kategori, varyant ve fiyat yönetimi</li>
<li>Stok takibi ve azalan stok uyarıları</li>
<li>Sipariş durumu, kargo takip numarası ve fatura bilgileri</li>
<li>Kupon kodu, sepette indirim ve kampanya tanımları</li>
<li>Müşteri listesi ve sipariş geçmişi</li>
</ul>

<h2>Yasal gereklilikler</h2>
<p>Türkiye'de online satış yapan sitelerin mesafeli satış sözleşmesi, ön bilgilendirme formu, iade koşulları ve KVKK metinlerini yayımlaması gerekir. Site altyapısını bu metinlerin doğru yerlerde gösterilmesine uygun kuruyor, metinlerin hazırlanmasında size rehberlik ediyoruz. Metinlerin içeriğinin bir hukukçu tarafından işletmenize göre son kontrolünün yapılmasını öneririz.</p>

<h2>Yerel mağazalar için hızlı başlangıç</h2>
<p>Samsun'da veya başka bir şehirde fiziksel mağazası olan işletmeler için "mağazadan teslim al" ve aynı gün yerel teslimat gibi seçenekler içeren hazır bir yapımız var. Ayrıntılar için <a href="/cozumler/yerel-magaza-e-ticaret">yerel mağaza e-ticaret çözümümüzü</a> inceleyin.</p>

<h2>Yayın sonrası büyüme</h2>
<p>Mağaza açıldıktan sonra trafiği artırmak için <a href="/hizmetler/seo-hizmeti">SEO</a> ve <a href="/hizmetler/sosyal-medya-yonetimi">sosyal medya yönetimi</a> hizmetlerimizle birlikte çalışabiliriz. Google Analytics e-ticaret ölçümünü kurarak hangi ürünün, hangi kanaldan satıldığını görmenizi sağlıyoruz.</p>
HTML,
    'children' => [
        [
            'type' => 'service', 'title' => 'Sanal POS ve Kargo Entegrasyonu', 'slug' => 'sanal-pos-ve-kargo-entegrasyonu',
            'summary' => 'Kredi kartıyla güvenli ödeme ve kargo gönderi süreçlerinin web sitenize entegrasyonu.',
            'meta_title' => 'Sanal POS ve Kargo Entegrasyonu',
            'meta_description' => 'E-ticaret siteniz için sanal POS ve ödeme kuruluşu entegrasyonu, 3D Secure güvenli ödeme ve kargo firması entegrasyonu ile otomatik gönderi takibi.',
            'focus_keyword' => 'sanal pos entegrasyonu',
            'data' => ['icon' => 'shield', 'features' => ['Banka sanal POS veya ödeme kuruluşu entegrasyonu', '3D Secure ile güvenli ödeme', 'Taksit seçenekleri', 'Kargo gönderi oluşturma ve takip numarası']],
            'body' => <<<'HTML'
<p>Bir e-ticaret sitesinin güvenilirliği büyük ölçüde ödeme ve teslimat adımlarına bağlıdır. Ödeme sırasında yaşanan bir hata ya da kargonun takip edilememesi, müşterinin bir daha sizden alışveriş yapmamasına neden olabilir.</p>
<h2>Sanal POS entegrasyonu</h2>
<p>Bankaların sanal POS hizmetleri veya lisanslı ödeme kuruluşları üzerinden kredi kartı ödemesi alınabilir. Kart bilgileri sizin sunucunuzda saklanmaz; ödeme, sağlayıcının güvenli altyapısında <strong>3D Secure</strong> doğrulamasıyla tamamlanır. Taksit seçeneklerini ve ödeme sonrası bilgilendirme e-postalarını da kuruyoruz.</p>
<h2>Kargo entegrasyonu</h2>
<p>Anlaşmalı kargo firmanızın sunduğu entegrasyon imkânlarına göre sipariş onaylandığında gönderi kaydı oluşturma, takip numarasını müşteriye iletme ve teslimat durumunu panelde görme gibi adımları otomatikleştiriyoruz. Entegrasyon sunmayan firmalarda takip numarasını panelden elle girebileceğiniz pratik bir yapı kuruyoruz.</p>
<h2>Başvuru sürecinde destek</h2>
<p>Sanal POS başvurularında bankalar sitede belirli koşulları arar: iletişim bilgileri, iade ve teslimat koşulları, mesafeli satış sözleşmesi ve SSL sertifikası gibi. Bu koşulları sağlayan yapıyı hazırlıyoruz. Mağazanızın tamamı için <a href="/hizmetler/e-ticaret-sitesi">e-ticaret sitesi</a> hizmetimizi inceleyebilirsiniz.</p>
HTML,
        ],
    ],
],
/* ================================================================ OYUN */
[
    'type' => 'service', 'title' => 'Oyun Geliştirme', 'slug' => 'oyun-gelistirme',
    'summary' => '2D bulmaca, hiper-casual ve çocuk eğitim oyunlarından 3B prototiplere kadar mobil ve web oyunları.',
    'meta_title' => 'Mobil Oyun Geliştirme | 2D, Hiper-Casual, Eğitim',
    'meta_description' => 'Mobil oyun geliştirme: 2D bulmaca ve hiper-casual oyunlar, çocuklar için eğitim oyunları, Unity ve web tabanlı prototipler. Oyun fikriniz için teklif alın.',
    'focus_keyword' => 'mobil oyun geliştirme',
    'data' => [
        'icon' => 'game', 'featured' => true,
        'features' => ['Oyun tasarımı ve temel mekanik kurgusu', '2D ve 3B oyun geliştirme (Unity, web)', 'Bölüm, ilerleme ve ödül sistemleri', 'Reklam ve uygulama içi satın alma entegrasyonu', 'Skor tablosu ve başarımlar', 'Mağaza yayını ve sonrası güncellemeler'],
        'process' => ['Oyun fikri | Ana mekaniği, hedef oyuncuyu ve gelir modelini netleştiriyoruz.', 'Oynanabilir prototip | En kısa sürede oynanabilir bir sürüm çıkararak eğlenceli olup olmadığını test ediyoruz.', 'Üretim | Bölümler, görseller, sesler ve ilerleme sistemini geliştiriyoruz.', 'Test | Denge, zorluk eğrisi ve performans testleri yapıyoruz.', 'Yayın | Mağaza sayfası, ekran görüntüleri ve tanıtım videosuyla yayına alıyoruz.'],
        'faq' => [
            'Oyun fikrim var ama nereden başlayacağımı bilmiyorum. | En doğru başlangıç, oyunun ana mekaniğini içeren küçük ve oynanabilir bir prototiptir. Prototipi oynayarak fikrin gerçekten eğlenceli olup olmadığını büyük bir bütçe harcamadan görebilirsiniz.',
            'Oyunlar nasıl para kazanır? | En yaygın modeller reklam gelirleri, uygulama içi satın almalar (ör. kozmetik öğeler, ek bölümler) ve tek seferlik ücretli indirmedir. Çocuklara yönelik oyunlarda mağazaların reklam ve satın alma konusunda ek kuralları vardır.',
            'Hangi teknolojiyi kullanıyorsunuz? | Oyunun türüne göre Unity, web tabanlı (HTML5) motorlar veya React Native kullanıyoruz. Karar, keşif aşamasında oyunun ihtiyaçlarına göre verilir.',
        ],
    ],
    'body' => <<<'HTML'
<p>Mobil oyun pazarı büyük ama bir o kadar da kalabalık. Başarılı bir oyunun sırrı genellikle karmaşık grafiklerde değil; ilk dakikada anlaşılan, tekrar tekrar oynatan basit ve sağlam bir mekanikte yatar. 4E Yazılım olarak <strong>oyun geliştirme</strong> sürecine bu mekaniği bulup test ederek başlıyoruz.</p>

<h2>Kendi oyunlarımızı da geliştiriyoruz</h2>
<p>Oyun geliştirmeyi yalnızca müşteri işi olarak yapmıyoruz. Hüma kuşundan ilham alan süzülme oyunu <a href="/projeler/humafall">HumaFall</a> kendi ürünlerimizden; oyunlarımızın müziklerini de <a href="/projeler/4emusic">4EMUSIC</a> ile kendimiz üretiyoruz. Bu projelerde prototipten mağazaya giden yolun her adımını bizzat deneyimliyoruz.</p>

<h2>Hangi tür oyunlar geliştiriyoruz?</h2>
<h3>2D bulmaca ve hiper-casual oyunlar</h3>
<p>Kısa oturumlarla oynanan, tek dokunuşla kontrol edilen ve geniş kitlelere hitap eden oyunlar. Bölüm ilerlemesi, günlük görevler ve ödül sistemleriyle oyuncuyu geri getiren bir yapı kuruyoruz. Detaylar için <a href="/hizmetler/oyun-gelistirme/2d-mobil-oyun">2D mobil oyun</a> sayfamıza göz atın.</p>
<h3>Çocuklar için eğitim oyunları</h3>
<p>Öğrenmeyi oyunla birleştiren, ebeveyn kontrolü ve güvenli içerik ilkeleriyle tasarlanan oyunlar. Bu alanda dikkat edilmesi gereken kuralları <a href="/hizmetler/oyun-gelistirme/cocuk-egitim-oyunlari">çocuk eğitim oyunları</a> sayfamızda anlattık.</p>
<h3>3B ve çok oyunculu prototipler</h3>
<p>Daha büyük ölçekli fikirler için önce oynanabilir bir 3B prototip geliştirip sonrasında üretimi aşamalara bölüyoruz. Çok oyunculu yapılar sunucu altyapısı gerektirdiği için kapsamı ve sürdürülebilirliği baştan birlikte değerlendiriyoruz.</p>

<h2>Önce prototip, sonra üretim</h2>
<p>Bir oyunun eğlenceli olup olmadığını kâğıt üzerinde anlamak neredeyse imkânsızdır. Bu yüzden ilk hedefimiz, ana mekaniği içeren oynanabilir bir prototiptir. Prototip oynanıp test edildikten sonra bölümler, görseller, sesler ve ekonomi sistemi üretim aşamasında genişletilir. Bu yaklaşım, büyük bir bütçe harcandıktan sonra oyunun tutmadığını fark etme riskini azaltır.</p>

<h2>Gelir modeli ve mağaza kuralları</h2>
<p>Reklam, uygulama içi satın alma veya ücretli indirme modellerinden hangisinin oyununuza uygun olduğunu baştan planlıyoruz. Oyuncuyu bezdirmeyen reklam yerleşimleri ve adil bir ekonomi, oyunun uzun ömürlü olması için önemlidir. App Store ve Google Play'in oyunlara, özellikle de çocuklara yönelik içeriklere ilişkin kurallarını geliştirme sürecinde dikkate alıyoruz.</p>
HTML,
    'children' => [
        [
            'type' => 'service', 'title' => '2D Mobil Oyun', 'slug' => '2d-mobil-oyun',
            'summary' => 'Bulmaca, arcade ve hiper-casual türünde, kısa oturumlarla oynanan 2D mobil oyunlar.',
            'meta_title' => '2D Mobil Oyun Geliştirme | Bulmaca ve Arcade',
            'meta_description' => '2D mobil oyun geliştirme: bulmaca, arcade ve hiper-casual oyunlar; bölüm ilerlemesi, ödül sistemi, reklam entegrasyonu ve mağaza yayını.',
            'focus_keyword' => '2d mobil oyun',
            'data' => ['icon' => 'game', 'features' => ['Tek dokunuşla oynanış', 'Bölüm ve harita ilerlemesi', 'Günlük görev ve ödüller', 'AdMob reklam entegrasyonu']],
            'body' => <<<'HTML'
<p>2D mobil oyunlar, düşük cihaz gereksinimleri ve kısa oturumlarla oynanabilmeleri sayesinde çok geniş bir kitleye ulaşır. Bulmaca, eşleştirme, süzülme ve arcade türleri bu kategorinin en sevilen örnekleridir.</p>
<h2>İyi bir 2D oyunun bileşenleri</h2>
<ul><li><strong>Anında anlaşılan mekanik:</strong> Oyuncu ilk birkaç saniyede ne yapacağını anlamalıdır.</li><li><strong>Kademeli zorluk:</strong> Bölümler oyuncuyu sıkmadan ve bıktırmadan zorlaşmalıdır.</li><li><strong>Geri getiren sistemler:</strong> Günlük görevler, harita ilerlemesi ve ödüller.</li><li><strong>Cilalı his:</strong> Ses, titreşim ve küçük animasyonlar oyunu tatmin edici kılar.</li></ul>
<h2>Örnek: HumaFall</h2>
<p>Kendi geliştirdiğimiz <a href="/projeler/humafall">HumaFall</a>, parmağınızı sürükleyerek kuşu yönlendirdiğiniz bir süzülme oyunudur. Basit kontrol, artan hız ve skor tablosuyla tipik bir 2D arcade yapısına örnektir.</p>
<h2>Süreç</h2>
<p>Önce web veya mobil üzerinde oynanabilir bir prototip çıkarıyor, ardından bölümleri, görselleri ve gelir modelini ekliyoruz. Genel oyun geliştirme yaklaşımımız için <a href="/hizmetler/oyun-gelistirme">oyun geliştirme</a> sayfamızı okuyabilirsiniz.</p>
HTML,
        ],
        [
            'type' => 'service', 'title' => 'Çocuk Eğitim Oyunları', 'slug' => 'cocuk-egitim-oyunlari',
            'summary' => 'Öğrenmeyi oyunla birleştiren, güvenli içerik ve ebeveyn kontrolü ilkeleriyle tasarlanan çocuk oyunları.',
            'meta_title' => 'Çocuklar İçin Eğitici Oyun Geliştirme',
            'meta_description' => 'Çocuklar için eğitici mobil oyun geliştirme: yaşa uygun içerik, ebeveyn kontrolü, ekran süresi sınırı ve mağazaların çocuk kategorisi kurallarına uyum.',
            'focus_keyword' => 'çocuk eğitim oyunları',
            'data' => ['icon' => 'game', 'features' => ['Yaşa uygun görev ve zorluk', 'Ebeveyn kontrolü ve süre sınırı', 'Satın alma için ebeveyn onayı', 'Güvenli, reklamsız seçenek']],
            'body' => <<<'HTML'
<p>Çocuklara yönelik oyunlar, yetişkin oyunlarından çok daha fazla özen gerektirir. Hem eğlenceli hem öğretici olmalı, hem de ebeveynlerin güvenle verebileceği bir ortam sunmalıdır.</p>
<h2>Tasarım ilkelerimiz</h2>
<ul><li><strong>Yaşa uygun içerik:</strong> Okuma bilmeyen yaş grupları için sesli ve görsel yönlendirme.</li><li><strong>Ebeveyn kontrolü:</strong> Günlük oyun süresi, içerik ayarları ve satın alma onayı.</li><li><strong>Öğren–uygula döngüsü:</strong> Çocuk bir bilgiyi öğrenir, oyun içinde uygular ve ödüllendirilir.</li><li><strong>Bağımlılık yapan kurgulardan kaçınma:</strong> Sonsuz ödül döngüleri yerine anlamlı ilerleme.</li></ul>
<h2>Mağaza kuralları</h2>
<p>App Store ve Google Play, çocuklara yönelik uygulamalarda reklam, veri toplama ve uygulama dışı bağlantılar konusunda özel kurallar uygular. Oyunu bu kurallara uygun tasarlıyor, gerekirse reklamsız bir gelir modeli öneriyoruz.</p>
<h2>Süreç</h2>
<p>Hedef yaş grubunu ve öğretilecek konuları belirledikten sonra küçük bir oynanabilir prototiple çocukların tepkisini gözlemlemenizi öneriyoruz. Genel yaklaşımımız için <a href="/hizmetler/oyun-gelistirme">oyun geliştirme</a> sayfamızı inceleyebilirsiniz.</p>
HTML,
        ],
    ],
],
/* ================================================================ SEO */
[
    'type' => 'service', 'title' => 'SEO Hizmeti', 'slug' => 'seo-hizmeti',
    'summary' => 'Teknik SEO, içerik ve yerel SEO çalışmalarıyla Google\'da ve haritalarda daha görünür olun.',
    'meta_title' => 'SEO Hizmeti Samsun | Yerel ve Teknik SEO',
    'meta_description' => 'Samsun SEO hizmeti: teknik SEO, site hızı, içerik planı, Google İşletme Profili ve yerel SEO çalışmalarıyla organik görünürlüğünüzü artırın.',
    'focus_keyword' => 'seo hizmeti samsun',
    'data' => [
        'icon' => 'search', 'featured' => true,
        'features' => ['Teknik SEO denetimi ve düzeltmeleri', 'Site hızı ve Core Web Vitals iyileştirmeleri', 'Anahtar kelime ve içerik planı', 'Sayfa başlığı, açıklama ve iç bağlantı optimizasyonu', 'Google İşletme Profili optimizasyonu', 'Yapılandırılmış veri (schema) kurulumu', 'Search Console takibi ve aylık rapor'],
        'process' => ['Denetim | Sitenizin teknik durumunu, içeriklerini ve rakiplerinizi analiz ediyoruz.', 'Strateji | Hedeflenecek aramaları ve öncelikli sayfaları belirliyoruz.', 'Uygulama | Teknik düzeltmeleri yapıyor, içerikleri iyileştiriyor ve yeni içerikler planlıyoruz.', 'Yerel görünürlük | Google İşletme Profili ve yerel sinyalleri güçlendiriyoruz.', 'Ölçüm | Search Console ve Analytics verileriyle düzenli rapor sunuyoruz.'],
        'faq' => [
            'SEO çalışmasının sonuçları ne zaman görülür? | SEO kısa vadeli bir reklam değil, birikimli bir çalışmadır. Teknik düzeltmelerin etkisi birkaç hafta içinde görülebilirken, rekabetli aramalarda kalıcı sonuçlar genellikle birkaç ay sürer. Kesin süre veya sıralama garantisi veren hizmetlere karşı dikkatli olmanızı öneririz.',
            'İlk sıraya çıkmayı garanti ediyor musunuz? | Hayır. Google sıralamaları yüzlerce etkene bağlıdır ve hiçbir ajans belirli bir sırayı garanti edemez. Biz ölçülebilir hedefler (görünürlük, tıklama, arama ve form sayısı) belirleyip bunları raporluyoruz.',
            'Yerel SEO ile normal SEO arasındaki fark nedir? | Yerel SEO, "yakınımdaki" veya şehir/semt içeren aramalarda ve Google Haritalar\'da görünmeye odaklanır. Fiziksel adresi veya hizmet bölgesi olan işletmeler için genellikle en hızlı sonuç veren alandır.',
        ],
    ],
    'body' => <<<'HTML'
<p>Bir web sitesinin en değerli ziyaretçileri, tam da sunduğunuz hizmeti arayarak gelenlerdir. <strong>SEO</strong> (arama motoru optimizasyonu), sitenizin bu aramalarda Google'ın karşısına çıkardığı sonuçlar arasında yer alması için yapılan teknik ve içerik çalışmalarının bütünüdür. Reklamdan farklı olarak, SEO ile kazanılan görünürlük her tıklama için ödeme yapmadan sürer.</p>

<h2>SEO çalışmasının üç ayağı</h2>
<h3>1. Teknik SEO</h3>
<p>Google'ın sitenizi sorunsuz tarayıp anlayabilmesi için altyapının sağlam olması gerekir: hızlı açılan sayfalar, mobil uyum, doğru yönlendirmeler, kırık bağlantıların giderilmesi, site haritası, kanonik etiketler ve yapılandırılmış veri. Bu konuyu <a href="/hizmetler/seo-hizmeti/teknik-seo">teknik SEO</a> sayfamızda detaylandırdık.</p>
<h3>2. İçerik</h3>
<p>Müşterilerinizin sorduğu sorulara net ve faydalı yanıtlar veren sayfalar hem ziyaretçiye hem de Google'a değer sunar. Her hizmet için ayrı ve kapsamlı sayfalar oluşturuyor, blog yazılarıyla bu sayfaları destekliyor ve sayfalar arasında mantıklı iç bağlantılar kuruyoruz.</p>
<h3>3. Güven ve otorite</h3>
<p>Gerçek müşteri yorumları, tutarlı işletme bilgileri, sektörünüzdeki saygın sitelerden gelen doğal bağlantılar ve işletmenizin gerçekliğini gösteren içerikler, Google'ın sitenize duyduğu güveni artırır. Satın alınan toplu bağlantılar gibi kural dışı yöntemleri kullanmıyoruz; bu yöntemler sitenize uzun vadede zarar verebilir.</p>

<h2>Yerel SEO: Samsun'da görünür olmak</h2>
<p>Fiziksel bir adresi veya belirli bir hizmet bölgesi olan işletmeler için en hızlı geri dönüş genellikle yerel aramalardan gelir. "Atakum kuaför", "İlkadım diş kliniği" ya da "yakınımdaki kafe" gibi aramalarda Google Haritalar sonuçlarında yer almak, doğrudan arama ve yol tarifi talebi getirir. Bu çalışmayı <a href="/hizmetler/seo-hizmeti/yerel-seo-google-haritalar">yerel SEO ve Google Haritalar</a> sayfamızda anlattık. Konuyla ilgili <a href="/blog/google-haritalar-yerel-seo-rehberi">blog yazımızı</a> da okuyabilirsiniz.</p>

<h2>Nasıl ölçüyoruz?</h2>
<p>SEO çalışmasının başarısını yalnızca sıralamalarla değil, işletmenize gerçekten katkı sağlayan göstergelerle ölçüyoruz: Google'da görüntülenme ve tıklanma sayıları, organik ziyaretçiler, telefon aramaları, form gönderimleri ve yol tarifi talepleri. Google Search Console ve Analytics verilerini aylık raporla, sade bir dille paylaşıyoruz.</p>

<h2>Gerçekçi beklentiler</h2>
<p>SEO sabır gerektiren bir çalışmadır ve hiç kimse Google'da belirli bir sırayı garanti edemez. Biz, yapılacak işleri ve hedefleri baştan açıkça belirliyor, her ay neyi yaptığımızı ve sonuçların nasıl değiştiğini şeffaf biçimde gösteriyoruz.</p>
HTML,
    'children' => [
        [
            'type' => 'service', 'title' => 'Yerel SEO ve Google Haritalar', 'slug' => 'yerel-seo-google-haritalar',
            'summary' => 'Google İşletme Profili optimizasyonu ve yerel sinyallerle Samsun ve semt aramalarında haritalarda görünür olun.',
            'meta_title' => 'Yerel SEO ve Google Haritalar Optimizasyonu',
            'meta_description' => 'Google İşletme Profili optimizasyonu, yorum yönetimi ve yerel SEO ile Samsun ve semt bazlı aramalarda Google Haritalar\'da daha görünür olun.',
            'focus_keyword' => 'yerel seo',
            'data' => ['icon' => 'search', 'features' => ['Google İşletme Profili kurulumu ve optimizasyonu', 'Kategori, hizmet ve çalışma saati düzenlemeleri', 'Yorum toplama ve yanıtlama stratejisi', 'Web sitesinde yerel sayfa ve konum sinyalleri']],
            'body' => <<<'HTML'
<p>Kafe, berber, klinik, oto servis ya da mağaza; müşterisi yakın çevresinden gelen her işletme için Google Haritalar sonuçları, web sitesinden bile önce görülen vitrindir. Yerel SEO, bu sonuçlarda daha sık ve daha üst sıralarda görünmek için yapılan çalışmadır.</p>
<h2>Google yerel sonuçları nasıl sıralar?</h2>
<p>Google, yerel sonuçlarda temel olarak üç etkene baktığını belirtir: <strong>alaka</strong> (işletmenizin aramayla ne kadar ilgili olduğu), <strong>mesafe</strong> (arayan kişiye uzaklık) ve <strong>öne çıkma</strong> (işletmenizin ne kadar bilinir ve güvenilir olduğu; yorumlar bunun bir parçasıdır).</p>
<h2>Neler yapıyoruz?</h2>
<ul><li>Google İşletme Profilinin doğru kategori, hizmet, çalışma saatleri ve fotoğraflarla eksiksiz doldurulması</li><li>İşletme adı, adres ve telefonun (NAP) web sitesi ve diğer platformlarda tutarlı hale getirilmesi</li><li>Müşterilerden doğal yolla yorum istemek için pratik yöntemler ve yorumlara yanıt şablonları</li><li>Web sitesinde hizmet bölgenizi anlatan içerikler ve harita entegrasyonu</li></ul>
<p>Sahte yorum satın almak gibi yöntemler Google kurallarına aykırıdır ve profilin askıya alınmasına neden olabilir; bu tür yöntemleri kullanmıyoruz. Konuyla ilgili ayrıntılı rehberimiz için <a href="/blog/google-haritalar-yerel-seo-rehberi">bu yazıyı</a> okuyabilirsiniz.</p>
HTML,
        ],
        [
            'type' => 'service', 'title' => 'Teknik SEO', 'slug' => 'teknik-seo',
            'summary' => 'Site hızı, taranabilirlik, yönlendirmeler, site haritası ve yapılandırılmış veri ile sitenizin teknik altyapısını güçlendirin.',
            'meta_title' => 'Teknik SEO Hizmeti | Hız ve Taranabilirlik',
            'meta_description' => 'Teknik SEO: site hızı ve Core Web Vitals, taranabilirlik, 301 yönlendirmeler, kanonik etiketler, site haritası ve schema yapılandırılmış veri kurulumu.',
            'focus_keyword' => 'teknik seo',
            'data' => ['icon' => 'search', 'features' => ['Core Web Vitals ve hız iyileştirmeleri', 'Tarama ve dizine ekleme hatalarının giderilmesi', '301 yönlendirme ve kanonik URL düzeni', 'Site haritası, robots.txt ve schema']],
            'body' => <<<'HTML'
<p>En iyi içerik bile, Google sitenizi düzgün tarayamıyor ya da sayfalarınız çok yavaş açılıyorsa hak ettiği yere ulaşamaz. Teknik SEO, sitenizin arama motorları için sağlam bir zemine oturmasını sağlar.</p>
<h2>Kontrol ettiğimiz başlıca konular</h2>
<ul><li><strong>Hız:</strong> Görsellerin modern formatlara dönüştürülmesi, önbellekleme, gereksiz kodların temizlenmesi.</li><li><strong>Taranabilirlik:</strong> Kırık bağlantılar, yönlendirme zincirleri, yanlışlıkla engellenmiş sayfalar.</li><li><strong>Yinelenen içerik:</strong> Aynı sayfanın farklı adreslerden açılmasının kanonik etiket ve 301 yönlendirmeyle önlenmesi.</li><li><strong>URL yapısı:</strong> Anlamlı, kısa ve Türkçe karakter sorunu olmayan adresler.</li><li><strong>Yapılandırılmış veri:</strong> İşletme, hizmet, SSS ve makale şemalarıyla sonuçlarda zengin görünüm şansı.</li><li><strong>Dizine ekleme:</strong> Site haritası, robots.txt ve Search Console kontrolleri.</li></ul>
<h2>Hızlı indeksleme</h2>
<p>Yeni veya güncellenen sayfaların arama motorlarına hızla bildirilmesi için site haritasını otomatik güncel tutuyor, destekleyen arama motorlarına (Bing ve Yandex gibi) IndexNow protokolüyle anında bildirim gönderen altyapılar kuruyoruz. Bu site de aynı altyapıyla çalışmaktadır.</p>
<p>Teknik çalışmanın içerik ve yerel SEO ile nasıl birleştiğini görmek için <a href="/hizmetler/seo-hizmeti">SEO hizmeti</a> sayfamıza dönebilirsiniz.</p>
HTML,
        ],
    ],
],
/* ================================================================ SOSYAL MEDYA */
[
    'type' => 'service', 'title' => 'Sosyal Medya Yönetimi', 'slug' => 'sosyal-medya-yonetimi',
    'summary' => '4E Yazılım ile Instagram ve TikTok için içerik planı, Reels videoları, gönderi tasarımları ve düzenli raporlama.',
    'meta_title' => 'Sosyal Medya Yönetimi Samsun | Instagram ve Reels',
    'meta_description' => 'Samsun sosyal medya yönetimi: Instagram ve TikTok içerik planı, Reels video üretimi, gönderi ve hikâye tasarımları, aylık raporlama. Teklif alın.',
    'focus_keyword' => 'sosyal medya yönetimi samsun',
    'data' => [
        'icon' => 'social', 'featured' => true,
        'features' => ['Aylık içerik takvimi', 'Reels ve TikTok video kurgusu', 'Gönderi ve hikâye tasarımları', 'Marka diline uygun metinler', 'Hesap profili düzenlemesi', 'Aylık performans raporu'],
        'process' => ['Analiz | Hesabınızı, hedef kitlenizi ve rakiplerinizi inceliyoruz.', 'Plan | Aylık içerik takvimini ve konu başlıklarını onayınıza sunuyoruz.', 'Üretim | Video, tasarım ve metinleri hazırlıyoruz.', 'Paylaşım | İçerikleri planlanan günlerde yayımlıyoruz.', 'Rapor | Erişim, etkileşim ve mesaj sayılarını raporluyor, planı güncelliyoruz.'],
        'faq' => [
            'Takipçi sayısını artırmayı garanti ediyor musunuz? | Hayır, takipçi satın almak gibi yöntemleri kullanmıyoruz. Odağımız, hedef kitlenize ulaşan ve sizinle iletişime geçmelerini sağlayan içerikler üretmek.',
            'Video çekimlerini kim yapıyor? | Samsun\'daki işletmeler için yerinde çekim planlayabiliyoruz. Uzaktaki işletmelerde ise telefonla çekebileceğiniz basit bir çekim rehberi hazırlıyor, kurguyu biz yapıyoruz.',
            'Reklam bütçesi fiyata dahil mi? | Hayır. Meta (Instagram/Facebook) reklam bütçesi doğrudan platforma ödenir. İsterseniz reklam kurgusu ve yönetiminde destek veriyoruz.',
        ],
    ],
    'body' => <<<'HTML'
<p>Instagram ve TikTok, özellikle yerel işletmeler için müşteriyle en sık temas edilen yerler haline geldi. Ancak düzenli, kaliteli ve markaya uygun içerik üretmek; işletmesini yöneten biri için ciddi zaman ister. <strong>4E Yazılım</strong> olarak sosyal medya hesaplarınızı plandan rapora kadar yönetiyoruz.</p>

<h2>Neden yalnızca "paylaşım yapmak" yetmez?</h2>
<p>Rastgele paylaşılan içerikler genellikle doğru kitleye ulaşmaz. Etkili bir sosyal medya yönetimi; kime konuştuğunuzu, ne anlatmak istediğinizi ve takipçinin bir sonraki adımda ne yapmasını beklediğinizi (aramak, mesaj atmak, randevu almak) baştan netleştirmekle başlar.</p>

<h2>Hizmet kapsamı</h2>
<h3>İçerik planı</h3>
<p>Her ay işletmenizin hedeflerine göre bir içerik takvimi hazırlıyoruz: tanıtım, bilgilendirme, kamera arkası, müşteri hikâyeleri ve kampanyalar arasında dengeli bir karışım.</p>
<h3>Reels ve kısa video</h3>
<p>Kısa videolar, platformların yeni kitlelere en çok ulaştırdığı içerik türüdür. Çekim planı, kurgu, altyazı ve müzik seçimini yapıyoruz. Ayrıntılar için <a href="/hizmetler/sosyal-medya-yonetimi/reels-ve-video-icerik">Reels ve video içerik</a> sayfamıza bakabilirsiniz.</p>
<h3>Tasarım ve metin</h3>
<p>Kurumsal renklerinize uygun gönderi ve hikâye şablonları, marka dilinize uygun açıklamalar ve konuya uygun etiketler.</p>
<h3>Profil düzenlemesi</h3>
<p>Biyografi, öne çıkan hikâyeler, iletişim butonları ve web sitenize yönlendirme bağlantıları gibi profil detaylarını düzenliyoruz.</p>

<h2>Web siteniz ve sosyal medya birlikte çalışmalı</h2>
<p>Sosyal medyadan gelen ziyaretçiyi doğru bir sayfaya yönlendirmek, ilgiyi müşteriye dönüştürmenin anahtarıdır. <a href="/hizmetler/web-sitesi-tasarimi">Web sitesi</a> ve sosyal medya çalışmalarını aynı ekipte yürütmemiz bu bütünlüğü kolaylaştırır.</p>

<h2>Ölçüm ve raporlama</h2>
<p>Her ay erişim, etkileşim, profil ziyareti, web sitesi tıklaması ve mesaj sayılarını içeren sade bir rapor sunuyor; neyin işe yaradığına göre bir sonraki ayın planını güncelliyoruz. Takipçi satın almak gibi sahte büyüme yöntemlerini kullanmıyoruz. Çalışmalarımızı Instagram'da <a href="https://www.instagram.com/4eyazilim/" target="_blank" rel="noopener">@4eyazilim</a> hesabımızdan takip edebilirsiniz.</p>
HTML,
    'children' => [
        [
            'type' => 'service', 'title' => 'Reels ve Video İçerik', 'slug' => 'reels-ve-video-icerik',
            'summary' => 'Instagram Reels, TikTok ve YouTube Shorts için çekim planı, kurgu, altyazı ve yayın desteği.',
            'meta_title' => 'Reels ve Kısa Video İçerik Üretimi',
            'meta_description' => 'Instagram Reels, TikTok ve YouTube Shorts için kısa video üretimi: fikir, çekim planı, kurgu, altyazı ve kapak tasarımı. İşletmeniz için teklif alın.',
            'focus_keyword' => 'reels video çekimi',
            'data' => ['icon' => 'social', 'features' => ['Video fikri ve senaryo', 'Çekim planı veya yerinde çekim', 'Kurgu, altyazı ve kapak', 'Telif sorunsuz müzik seçimi']],
            'body' => <<<'HTML'
<p>Kısa dikey videolar; işletmenizi, ürünlerinizi ve ekibinizi en samimi şekilde anlatmanın yoludur. İyi bir Reels videosunun ilk birkaç saniyesi izleyicinin videoyu izlemeye devam edip etmeyeceğini belirler.</p>
<h2>Nasıl üretiyoruz?</h2>
<ul><li><strong>Fikir:</strong> İşletmenize uygun video formatları (ürün tanıtımı, öncesi-sonrası, kamera arkası, sık sorulan sorular).</li><li><strong>Çekim:</strong> Samsun'da yerinde çekim veya telefonla çekebileceğiniz adım adım bir rehber.</li><li><strong>Kurgu:</strong> Ritim, altyazı, metin animasyonları ve kapak görseli.</li><li><strong>Müzik:</strong> Ticari kullanımda sorun çıkarmayacak müzik ve ses seçimi.</li></ul>
<h2>Altyazı neden önemli?</h2>
<p>Kullanıcıların önemli bir kısmı videoları sesi kapalı izler. Okunaklı altyazılar mesajınızın sessizde de anlaşılmasını sağlar.</p>
<p>Videolarınızı düzenli bir plan dahilinde yayımlamak için <a href="/hizmetler/sosyal-medya-yonetimi">sosyal medya yönetimi</a> hizmetimizi inceleyebilirsiniz.</p>
HTML,
        ],
    ],
],
];
