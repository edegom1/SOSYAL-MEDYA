<?php
/** Sayfalar (ana sayfa, liste sayfaları, kurumsal ve yasal sayfalar) */
$legalIntro = 'Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında hazırlanmıştır.';

return [
[
    'type' => 'page', 'title' => 'Ana Sayfa', 'slug' => '',
    'summary' => 'Tasarım, kod, yayın ve büyüme aynı ekipte.',
    'meta_title' => 'Samsun Web Tasarım ve Yazılım Ajansı | 4E Yazılım',
    'meta_description' => 'Samsun merkezli 4E Yazılım; kurumsal web sitesi, e-ticaret, mobil uygulama, oyun geliştirme ve SEO hizmetleri sunar. Ücretsiz teklif alın.',
    'focus_keyword' => 'samsun web tasarım',
    'data' => [
        'template' => 'home', 'hero_title' => 'Fikrini koda, kodu kazanca dönüştürüyoruz.', 'hero_highlight' => 'kazanca',
        'typed_words' => ['web siteleri', 'mobil uygulamalar', 'e-ticaret mağazaları', 'mobil oyunlar', 'abonelik platformları'],
        'cta_label' => 'Teklif Al', 'cta_url' => '/teklif-al',
    ],
],
[
    'type' => 'page', 'title' => 'Hizmetlerimiz', 'slug' => 'hizmetler',
    'summary' => 'Web sitesinden mobil uygulamaya, e-ticaretten SEO\'ya kadar dijitalde ihtiyacınız olan her şeyi tek ekipten alın.',
    'meta_title' => 'Hizmetlerimiz: Web, Mobil Uygulama, E-Ticaret, SEO',
    'meta_description' => 'Web sitesi tasarımı, mobil uygulama geliştirme, e-ticaret, oyun geliştirme, SEO ve sosyal medya yönetimi hizmetlerimizi inceleyin.',
    'focus_keyword' => 'yazılım hizmetleri',
    'data' => ['template' => 'services', 'hero_title' => 'Dijitalde ihtiyacınız olan her şey', 'hero_highlight' => 'her şey', 'hero_eyebrow' => 'Hizmetler'],
    'body' => <<<'HTML'
<h2>Tek ekip, uçtan uca hizmet</h2>
<p>Bir web sitesi ya da uygulama yalnızca koddan ibaret değildir: doğru kurgu, anlaşılır tasarım, hızlı ve güvenli altyapı, arama motorlarında görünürlük ve yayından sonra düzenli bakım gerekir. 4E Yazılım olarak bu adımların hepsini aynı ekip içinde yürütüyoruz; böylece işiniz ajanslar arasında el değiştirmiyor, sorumluluk dağılmıyor.</p>
<p>Hangi hizmetle başlayacağınızdan emin değilseniz <a href="/teklif-al">teklif sihirbazımızı</a> kullanabilir ya da <a href="/iletisim">bize yazabilirsiniz</a>. İhtiyacınızı dinleyip size en uygun yolu birlikte belirleriz.</p>
HTML,
],
[
    'type' => 'page', 'title' => 'Sektörel Çözümler', 'slug' => 'cozumler',
    'summary' => 'Kafe, restoran, klinik, berber ve yerel mağazalar için hazır altyapılar üzerine kurulan hızlı ve uygun maliyetli dijital çözümler.',
    'meta_title' => 'Sektörel Çözümler: QR Menü, Online Randevu, E-Ticaret',
    'meta_description' => 'QR menü sistemi, online randevu sistemi ve yerel mağazalar için e-ticaret çözümleriyle işletmenizi kısa sürede dijitale taşıyın.',
    'focus_keyword' => 'işletmeler için dijital çözümler',
    'data' => ['template' => 'solutions', 'hero_title' => 'İşletmenize hazır dijital çözümler', 'hero_highlight' => 'hazır', 'hero_eyebrow' => 'Sektörel Çözümler'],
],
[
    'type' => 'page', 'title' => 'Projeler', 'slug' => 'projeler',
    'summary' => 'Kendi geliştirdiğimiz uygulamalar, abonelik platformları ve mobil oyunlar.',
    'meta_title' => 'Projelerimiz ve Ürünlerimiz',
    'meta_description' => '4E Yazılım\'ın geliştirdiği İmece, Gelsin, CRM, HumaFall, 4EMUSIC ve KurgumTv gibi uygulama, oyun, müzik ve video projelerini inceleyin.',
    'focus_keyword' => '4e yazılım projeler',
    'data' => ['template' => 'projects', 'hero_title' => 'Kendi ürünlerimizi de biz geliştiriyoruz', 'hero_highlight' => 'biz geliştiriyoruz', 'hero_eyebrow' => 'Projeler & Ürünler'],
],
[
    'type' => 'page', 'title' => 'Paketler', 'slug' => 'paketler',
    'summary' => 'Web sitesi, mobil uygulama, oyun ve bakım paketlerimizi inceleyin; ihtiyacınıza göre size özel teklif hazırlayalım.',
    'meta_title' => 'Web Sitesi ve Uygulama Paketleri',
    'meta_description' => 'Dijital vitrinden e-ticarete, MVP uygulamadan bakım paketlerine kadar tüm paketlerimizi inceleyin; ücretsiz ve bağlayıcı olmayan teklif alın.',
    'focus_keyword' => 'web sitesi paketleri',
    'data' => ['template' => 'packages', 'hero_title' => 'İhtiyacınıza göre size özel teklif', 'hero_highlight' => 'size özel', 'hero_eyebrow' => 'Paketler'],
],
[
    'type' => 'page', 'title' => 'Blog', 'slug' => 'blog',
    'summary' => 'Web sitesi, yerel SEO, QR menü ve dijital pazarlama üzerine işletmelere yönelik pratik rehberler.',
    'meta_title' => 'Blog: Web Tasarım, SEO ve Dijital Rehberler',
    'meta_description' => 'İşletmenizi dijitalde büyütmek için web sitesi, yerel SEO, Google Haritalar ve QR menü üzerine sade ve uygulanabilir rehberler.',
    'focus_keyword' => 'web tasarım blog',
    'data' => ['template' => 'blog', 'hero_title' => 'İşletmenizi dijitalde büyütecek rehberler', 'hero_highlight' => 'rehberler', 'hero_eyebrow' => 'Blog'],
],
[
    'type' => 'page', 'title' => 'Hakkımızda', 'slug' => 'hakkimizda',
    'summary' => 'Samsun\'da kurulan 4E Yazılım; web siteleri, mobil uygulamalar ve oyunlar geliştiren, kendi ürünlerini de üreten bir yazılım stüdyosudur.',
    'meta_title' => 'Hakkımızda — Samsun Merkezli Yazılım Stüdyosu',
    'meta_description' => '4E Yazılım\'ı tanıyın: Samsun merkezli, kurucusu Emre Özdemir olan, web, mobil uygulama ve oyun geliştiren yazılım ve dijital ajans stüdyosu.',
    'focus_keyword' => '4e yazılım hakkında',
    'data' => ['template' => 'default', 'hero_title' => 'Ürün geliştiren bir yazılım stüdyosu', 'hero_highlight' => 'ürün geliştiren', 'hero_eyebrow' => 'Hakkımızda'],
    'body' => <<<'HTML'
<h2>Biz kimiz?</h2>
<p>4E Yazılım, Samsun'da kurulmuş bir yazılım ve dijital ajans stüdyosudur. Kurucumuz <strong>Emre Özdemir</strong> önderliğinde işletmeler için web siteleri, e-ticaret mağazaları ve mobil uygulamalar geliştiriyor; sosyal medya tarafında ise <strong>4E Yazılım</strong> adıyla içerik üretiyoruz.</p>
<p>Bizi farklı kılan en önemli şey, yalnızca müşteri işi yapmıyor olmamız. Ev hizmetleri pazaryeri <a href="/projeler/imece">İmece</a>, berberleri müşterinin ayağına getiren <a href="/projeler/gelsin">Gelsin</a> ve mobil oyunumuz <a href="/projeler/humafall">HumaFall</a>, müzik projemiz <a href="/projeler/4emusic">4EMUSIC</a>, animasyon kanalımız <a href="/projeler/kurgumtv">KurgumTv</a> ve <a href="/projeler/crm-uygulamasi">CRM uygulamamız</a> gibi kendi ürünlerimizi de geliştiriyoruz. Bir ürünü fikirden mağazaya taşımanın, kullanıcı kazanmanın ve abonelikle gelir elde etmenin ne demek olduğunu kendi tecrübemizden biliyoruz.</p>
<h2>Nasıl çalışırız?</h2>
<p>Her projeye, işletmenin gerçekten neye ihtiyaç duyduğunu anlamakla başlıyoruz. Bazen ihtiyaç kapsamlı bir uygulama değil, iyi kurgulanmış tek sayfalık bir tanıtım sitesidir; bunu açıkça söyleriz. Tasarımı siz onaylamadan kodlamaya geçmez, geliştirme süresince haftalık demo bağlantısıyla ilerlemeyi gösteririz. Ayrıntılar için <a href="/calisma-sureci">çalışma sürecimize</a> göz atabilirsiniz.</p>
<h3>İlkelerimiz</h3>
<ul>
<li><strong>Şeffaflık:</strong> Ne yapacağımızı, ne kadar süreceğini ve neyin dahil olmadığını yazılı olarak paylaşırız.</li>
<li><strong>Sahiplik sizde:</strong> Proje tamamlandığında kaynak kod, alan adı ve hesaplar size devredilir.</li>
<li><strong>Hız ve performans:</strong> Mobil öncelikli, hızlı açılan ve arama motorlarına uygun altyapı her projede standarttır.</li>
<li><strong>Uzun vadeli destek:</strong> Yayın sonrası bakım ve geliştirme ile yanınızda olmaya devam ederiz.</li>
</ul>
<h2>Nerede hizmet veriyoruz?</h2>
<p>Merkezimiz Samsun'dur; İlkadım, Atakum, Canik ve Tekkeköy başta olmak üzere Samsun'daki işletmelerle yüz yüze görüşebiliyoruz. Uzaktan çalışma düzenimiz sayesinde Türkiye'nin her yerindeki işletmelere de hizmet veriyoruz.</p>
HTML,
],
[
    'type' => 'page', 'title' => 'Çalışma Sürecimiz', 'slug' => 'calisma-sureci',
    'summary' => 'Keşiften yayına ve büyümeye kadar her adımda ne yaptığımızı, sizden neye ihtiyaç duyduğumuzu ve neyi teslim ettiğimizi anlatıyoruz.',
    'meta_title' => 'Çalışma Sürecimiz: Keşiften Yayına 5 Adım',
    'meta_description' => 'Web sitesi ve uygulama projelerinde keşif, tasarım, geliştirme, test-yayın ve büyüme adımlarımızı; teslimatları ve süreleri öğrenin.',
    'focus_keyword' => 'web sitesi yapım süreci',
    'data' => ['template' => 'process', 'hero_title' => 'Beş adımda yayına', 'hero_highlight' => 'yayına', 'hero_eyebrow' => 'Çalışma Süreci'],
    'body' => <<<'HTML'
<h2>1. Keşif ve ön görüşme</h2>
<p>Ücretsiz ön görüşmede işletmenizi, hedef kitlenizi ve beklentilerinizi dinliyoruz. Rakiplerinizi ve sektörünüzdeki iyi örnekleri birlikte inceliyoruz. Bu görüşmenin sonunda kapsam, teslim süresi ve ödeme planını içeren yazılı bir teklif hazırlıyoruz.</p>
<h3>Sizden beklediklerimiz</h3>
<ul><li>Varsa logo ve kurumsal renkleriniz</li><li>Beğendiğiniz örnek siteler veya uygulamalar</li><li>Sitede yer alacak hizmet/ürün bilgileri</li></ul>
<h2>2. Tasarım ve prototip</h2>
<p>Sayfa yapısını (site haritası) ve kullanıcı akışlarını çıkarıyor, ardından ekran tasarımlarını hazırlıyoruz. Mobil ve masaüstü görünümleri birlikte sunuyoruz. Tasarımı siz onaylamadan geliştirme aşamasına geçmiyoruz; böylece sonradan maliyetli değişikliklerin önüne geçiyoruz.</p>
<h2>3. Geliştirme</h2>
<p>Onaylanan tasarımı hızlı, güvenli ve arama motorlarına uygun bir altyapıyla kodluyoruz. Geliştirme süresince size haftalık bir demo bağlantısı veriyoruz; ilerlemeyi canlı olarak görebilir, geri bildiriminizi anında iletebilirsiniz.</p>
<h2>4. Test ve yayın</h2>
<p>Farklı telefon, tablet ve tarayıcılarda test yapıyor; formların, ödeme adımlarının ve bildirimlerin doğru çalıştığını kontrol ediyoruz. Alan adı, SSL sertifikası ve sunucu kurulumunu tamamlıyor, mobil uygulamalarda App Store ve Google Play başvurularını yönetiyoruz. Site yayına alındığında Google Search Console kaydını yapıp site haritasını gönderiyoruz.</p>
<h2>5. Büyüme ve bakım</h2>
<p>Yayından sonraki ilk dönemde ortaya çıkabilecek hataları ücretsiz düzeltiyoruz. Sonrasında dilerseniz bakım paketlerimizle güncelleme, yedekleme ve küçük geliştirmeleri; <a href="/hizmetler/seo-hizmeti">SEO</a> ve <a href="/hizmetler/sosyal-medya-yonetimi">sosyal medya yönetimi</a> ile de büyümeyi birlikte sürdürüyoruz.</p>
HTML,
],
[
    'type' => 'page', 'title' => 'Sıkça Sorulan Sorular', 'slug' => 'sss',
    'summary' => 'Süreç, ödeme, teslim süreleri ve teknik konularda en çok merak edilen soruların yanıtları.',
    'meta_title' => 'Sıkça Sorulan Sorular',
    'meta_description' => 'Web sitesi ve uygulama projelerinde süre, ödeme, kaynak kod, alan adı ve mağaza yayını hakkında sık sorulan soruların yanıtlarını okuyun.',
    'focus_keyword' => 'web sitesi sık sorulan sorular',
    'data' => ['template' => 'faq', 'hero_title' => 'Aklınızdaki sorular', 'hero_highlight' => 'sorular', 'hero_eyebrow' => 'SSS'],
],
[
    'type' => 'page', 'title' => 'İletişim', 'slug' => 'iletisim',
    'summary' => 'Formu doldurun, en geç 24 saat içinde dönüş yapalım. Acil işler için telefon veya WhatsApp\'tan ulaşabilirsiniz.',
    'meta_title' => 'İletişim — Samsun Yazılım Ajansı',
    'meta_description' => '4E Yazılım ile iletişime geçin: telefon, WhatsApp, e-posta ve Instagram. Samsun ve Türkiye geneli projeleriniz için ücretsiz ön görüşme.',
    'focus_keyword' => '4e yazılım iletişim',
    'data' => ['template' => 'contact', 'hero_title' => 'Bir mesaj uzağınızdayız', 'hero_highlight' => 'uzağınızdayız', 'hero_eyebrow' => 'İletişim'],
    'body' => '<p>Projenizi kısaca anlatmanız yeterli; gerisini ön görüşmede birlikte netleştiririz. Samsun içindeki işletmelerle yüz yüze görüşebiliyor, diğer şehirlerle çevrim içi çalışıyoruz.</p>',
],
[
    'type' => 'page', 'title' => 'Ücretsiz Teklif Al', 'slug' => 'teklif-al',
    'summary' => 'Projenizi birkaç adımda tarif edin; 24 saat içinde size özel, yazılı ve bağlayıcı olmayan teklifimizi iletelim.',
    'meta_title' => 'Ücretsiz Teklif Al — Web Sitesi ve Uygulama',
    'meta_description' => 'Web sitesi, e-ticaret, mobil uygulama veya oyun projeniz için teklif sihirbazını doldurun; 24 saat içinde ücretsiz ve yazılı teklif alın.',
    'focus_keyword' => 'web sitesi teklif',
    'data' => ['template' => 'quote', 'hero_title' => 'Size özel teklifinizi hazırlayalım', 'hero_highlight' => 'size özel', 'hero_eyebrow' => 'Ücretsiz Teklif'],
    'body' => '<p>Sihirbazda yaptığınız seçimler mesaj alanına otomatik aktarılır. Eklemek istediğiniz detayları yazıp formu göndermeniz yeterli.</p>',
],
[
    'type' => 'page', 'title' => 'KVKK Aydınlatma Metni', 'slug' => 'kvkk-aydinlatma-metni',
    'summary' => 'Kişisel verilerinizin hangi amaçla işlendiğini ve KVKK kapsamındaki haklarınızı açıklıyoruz.',
    'meta_title' => 'KVKK Aydınlatma Metni',
    'meta_description' => '4E Yazılım KVKK aydınlatma metni: işlenen kişisel veriler, işleme amaçları, hukuki sebepler, aktarım ve 6698 sayılı Kanun kapsamındaki haklarınız.',
    'focus_keyword' => 'kvkk aydınlatma metni',
    'data' => ['template' => 'legal'],
    'body' => <<<HTML
<p>$legalIntro</p>
<h2>Veri sorumlusu</h2>
<p>Kişisel verileriniz, veri sorumlusu sıfatıyla <strong>4E Yazılım — Emre Özdemir</strong> ("4E Yazılım") tarafından aşağıda açıklanan kapsamda işlenmektedir. İletişim: <a href="mailto:4eyazilim@gmail.com">4eyazilim@gmail.com</a></p>
<h2>İşlenen kişisel veriler</h2>
<ul><li><strong>Kimlik ve iletişim bilgileri:</strong> ad soyad, e-posta adresi, telefon numarası</li><li><strong>Talep bilgileri:</strong> iletişim ve teklif formlarında paylaştığınız proje açıklaması, konu ve proje ölçeği</li><li><strong>İşlem güvenliği bilgileri:</strong> IP adresi, form gönderim tarihi ve saati</li></ul>
<h2>İşleme amaçları</h2>
<ul><li>Teklif ve bilgi taleplerinizi değerlendirmek ve size dönüş yapmak</li><li>Hizmet sözleşmesinin kurulması ve ifası</li><li>Spam ve kötüye kullanımı önlemek, bilgi güvenliğini sağlamak</li><li>Yasal yükümlülüklerin yerine getirilmesi</li></ul>
<h2>Hukuki sebepler</h2>
<p>Kişisel verileriniz KVKK m.5/2 kapsamında; bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması (c), veri sorumlusunun hukuki yükümlülüğünü yerine getirebilmesi (ç) ve temel hak ve özgürlüklerinize zarar vermemek kaydıyla meşru menfaatimiz (f) hukuki sebeplerine dayanılarak işlenmektedir.</p>
<h2>Toplama yöntemi</h2>
<p>Kişisel verileriniz web sitemizdeki formlar, e-posta, telefon ve WhatsApp gibi elektronik kanallar aracılığıyla otomatik veya kısmen otomatik yollarla toplanmaktadır.</p>
<h2>Aktarım</h2>
<p>Kişisel verileriniz; barındırma (hosting) ve e-posta hizmeti aldığımız tedarikçilere, yalnızca hizmetin gerektirdiği ölçüde ve gerekli güvenlik önlemleri alınarak aktarılabilir. Yetkili kamu kurum ve kuruluşlarının yasal talepleri halinde ilgili mevzuat çerçevesinde paylaşım yapılabilir. Hizmet sağlayıcıların sunucularının yurt dışında bulunması halinde aktarım KVKK m.9 hükümlerine uygun olarak gerçekleştirilir.</p>
<h2>Saklama süresi</h2>
<p>Teklif talepleri, talebin sonuçlanmasından itibaren makul bir süre ve ilgili mevzuatın öngördüğü zamanaşımı süreleri boyunca saklanır; süre sonunda silinir, yok edilir veya anonim hale getirilir.</p>
<h2>KVKK m.11 kapsamındaki haklarınız</h2>
<p>Veri sahibi olarak; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini isteme, KVKK m.7 çerçevesinde silinmesini veya yok edilmesini isteme, düzeltme ve silme işlemlerinin aktarıldığı üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemlerle analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme ve kanuna aykırı işleme sebebiyle zarara uğramanız halinde zararın giderilmesini talep etme haklarına sahipsiniz.</p>
<h2>Başvuru</h2>
<p>Haklarınıza ilişkin taleplerinizi <a href="mailto:4eyazilim@gmail.com">4eyazilim@gmail.com</a> adresine yazılı olarak iletebilirsiniz. Başvurunuz, niteliğine göre en geç 30 gün içinde ücretsiz olarak sonuçlandırılır.</p>
HTML,
],
[
    'type' => 'page', 'title' => 'Gizlilik Politikası', 'slug' => 'gizlilik-politikasi',
    'summary' => 'Web sitemizi kullanırken bilgilerinizin nasıl toplandığını, kullanıldığını ve korunduğunu açıklıyoruz.',
    'meta_title' => 'Gizlilik Politikası',
    'meta_description' => '4E Yazılım gizlilik politikası: web sitemizde toplanan bilgiler, kullanım amaçları, üçüncü taraf hizmetler, güvenlik önlemleri ve haklarınız.',
    'focus_keyword' => 'gizlilik politikası',
    'data' => ['template' => 'legal'],
    'body' => <<<'HTML'
<p>4E Yazılım olarak ziyaretçilerimizin gizliliğine önem veriyoruz. Bu politika, <strong>4eyazilim.com</strong> web sitesini kullanırken hangi bilgilerin toplandığını ve nasıl kullanıldığını açıklar.</p>
<h2>Topladığımız bilgiler</h2>
<p>Formlar aracılığıyla bize kendi isteğinizle ilettiğiniz ad, e-posta, telefon ve mesaj içeriği ile sitenin güvenli çalışması için gerekli teknik kayıtlar (IP adresi, tarayıcı bilgisi, ziyaret zamanı) toplanabilir.</p>
<h2>Bilgileri nasıl kullanıyoruz?</h2>
<ul><li>Taleplerinize yanıt vermek ve teklif hazırlamak</li><li>Sitenin güvenliğini sağlamak ve kötüye kullanımı önlemek</li><li>Siteyi geliştirmek için anonim kullanım istatistiklerini değerlendirmek</li></ul>
<p>Bilgilerinizi satmıyor, kiralamıyor ve pazarlama amacıyla üçüncü kişilerle paylaşmıyoruz.</p>
<h2>Üçüncü taraf hizmetler</h2>
<p>Sitemizde yazı tipleri için Google Fonts, ziyaret istatistikleri için Google Analytics gibi hizmetler kullanılabilir. Bu hizmetlerin kendi gizlilik politikaları geçerlidir. WhatsApp ve Instagram bağlantılarına tıkladığınızda ilgili platformların koşullarına tabi olursunuz.</p>
<h2>Güvenlik</h2>
<p>Sitemiz SSL sertifikasıyla şifreli bağlantı üzerinden yayın yapar. Form verileri yetkisiz erişime karşı korunan sunucularda saklanır.</p>
<h2>Haklarınız</h2>
<p>Kişisel verilerinize ilişkin haklarınız için <a href="/kvkk-aydinlatma-metni">KVKK Aydınlatma Metni</a>'ni inceleyebilir, sorularınızı <a href="mailto:4eyazilim@gmail.com">4eyazilim@gmail.com</a> adresine iletebilirsiniz.</p>
<h2>Değişiklikler</h2>
<p>Bu politika gerektiğinde güncellenebilir. Güncel sürüm her zaman bu sayfada yayımlanır.</p>
HTML,
],
[
    'type' => 'page', 'title' => 'Çerez Politikası', 'slug' => 'cerez-politikasi',
    'summary' => 'Sitemizde kullanılan çerezleri ve bunları nasıl yönetebileceğinizi açıklıyoruz.',
    'meta_title' => 'Çerez Politikası',
    'meta_description' => '4E Yazılım çerez politikası: sitede kullanılan zorunlu ve analitik çerezler, kullanım amaçları ve tarayıcınızdan çerezleri nasıl yönetebileceğiniz.',
    'focus_keyword' => 'çerez politikası',
    'data' => ['template' => 'legal'],
    'body' => <<<'HTML'
<p>Çerezler, ziyaret ettiğiniz web sitelerinin tarayıcınıza kaydettiği küçük metin dosyalarıdır. Bu sayfa, 4eyazilim.com'da hangi çerezlerin neden kullanıldığını açıklar.</p>
<h2>Kullandığımız çerez türleri</h2>
<h3>Zorunlu çerezler</h3>
<p>Formların güvenli şekilde gönderilmesi ve oturumun sürdürülmesi için gereklidir. Bu çerezler olmadan bazı site özellikleri çalışmaz.</p>
<h3>Analitik çerezler</h3>
<p>Etkinleştirilmesi halinde, sitenin nasıl kullanıldığını anonim olarak anlamamıza yardımcı olur (ör. Google Analytics). Bu bilgiler sitenin iyileştirilmesi için kullanılır.</p>
<h2>Çerezleri nasıl yönetebilirsiniz?</h2>
<p>Tarayıcınızın ayarlarından çerezleri silebilir veya engelleyebilirsiniz. Zorunlu çerezleri engellemeniz halinde formlar gibi bazı özellikler düzgün çalışmayabilir.</p>
<h2>İletişim</h2>
<p>Sorularınız için <a href="/iletisim">iletişim sayfamızdan</a> bize ulaşabilirsiniz. Kişisel verilerinize ilişkin ayrıntılar için <a href="/kvkk-aydinlatma-metni">KVKK Aydınlatma Metni</a>'ni inceleyin.</p>
HTML,
],
];
