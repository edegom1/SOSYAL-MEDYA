<?php
/** Sektörel çözümler */
return [
[
    'type' => 'solution', 'title' => 'QR Menü Sistemi', 'slug' => 'qr-menu-sistemi',
    'summary' => 'Masadaki QR kodu okutan müşteri menünüzü telefonunda açar. Fiyatları ve ürünleri panelden anında güncelleyin, baskı masrafından kurtulun.',
    'meta_title' => 'QR Menü Sistemi | Kafe ve Restoranlar İçin',
    'meta_description' => 'Kafe ve restoranlar için QR menü sistemi: çok dilli dijital menü, anında fiyat güncelleme, fotoğraflı ürünler ve kolay yönetim paneli. Teklif alın.',
    'focus_keyword' => 'qr menü sistemi',
    'data' => [
        'sector' => 'Kafe & Restoran', 'mock' => 'menu', 'featured' => true,
        'features' => ['Masaya özel QR kodlar', 'Kategori ve fotoğraflı ürün listesi', 'Panelden anında fiyat ve stok güncelleme', 'Çok dilli menü (Türkçe, İngilizce vb.)', 'Alerjen ve içerik bilgileri', 'Kendi alan adınızda, markanıza özel tasarım'],
        'faq' => [
            'QR menü için uygulama indirmek gerekiyor mu? | Hayır. Müşteri telefon kamerasıyla QR kodu okuttuğunda menü doğrudan tarayıcıda açılır; herhangi bir uygulama indirmesi gerekmez.',
            'Fiyatları kendim değiştirebilir miyim? | Evet. Yönetim panelinden ürün, fiyat, fotoğraf ve stok durumunu dilediğiniz an güncelleyebilirsiniz; değişiklik anında menüye yansır.',
            'Basılı menüyü tamamen kaldırmalı mıyım? | Zorunlu değil. Bazı misafirler basılı menüyü tercih edebilir; birkaç basılı menüyü yedek olarak tutmanızı öneririz. QR menü, sık değişen fiyatlar için baskı ihtiyacını büyük ölçüde azaltır.',
        ],
    ],
    'body' => <<<'HTML'
<p>Fiyatların sık değiştiği dönemlerde basılı menüleri sürekli yenilemek hem masraflı hem de zahmetlidir. <strong>QR menü sistemi</strong>, menünüzü dijital ortama taşıyarak bu sorunu çözer: müşteri masadaki QR kodu telefon kamerasıyla okutur, menünüz anında ekranında açılır.</p>
<h2>QR menünün işletmenize kazandırdıkları</h2>
<h3>Anında güncelleme</h3>
<p>Fiyat değişikliği, yeni ürün ya da tükenen bir ürün; hepsini yönetim panelinden birkaç saniyede güncelleyebilirsiniz. Yeniden baskıya gerek kalmaz.</p>
<h3>Fotoğraflarla daha iştah açıcı menü</h3>
<p>Ürünlerin fotoğraflı gösterilmesi, misafirin ne sipariş edeceğine karar vermesini kolaylaştırır ve öne çıkarmak istediğiniz ürünleri görünür kılar.</p>
<h3>Yabancı misafirler için çok dilli içerik</h3>
<p>Turist veya yabancı öğrenci misafirleriniz varsa menünüzü İngilizce başta olmak üzere farklı dillerde sunabilirsiniz.</p>
<h3>Hijyen ve hız</h3>
<p>Misafirin menüyü beklemeden kendi telefonunda açması, servis hızını artırır ve elden ele dolaşan menü ihtiyacını azaltır.</p>
<h2>Bizim QR menümüzün farkı</h2>
<p>Hazır platformlarda menünüz genellikle başka bir markanın adı altında, ortak bir tasarımla yayınlanır. Biz QR menünüzü <strong>kendi alan adınızda ve markanıza özel tasarımla</strong> kuruyoruz. Bu sayede menü sayfanız aynı zamanda işletmenizin web sitesi gibi çalışır; Google'da işletme adınızla arandığınızda da karşınıza çıkabilir.</p>
<h2>Nasıl kurulur?</h2>
<ol><li>Mevcut menünüzü (fotoğraf veya PDF) bize iletirsiniz.</li><li>Kategorileri ve ürünleri sisteme giriyor, tasarımı markanıza göre uyarlıyoruz.</li><li>Masalarınız için QR kodları ve masa kartı tasarımlarını hazırlıyoruz.</li><li>Yönetim panelinin kullanımını gösteriyor, menüyü yayına alıyoruz.</li></ol>
<p>QR menünün işletmelere sağladığı faydaları daha ayrıntılı anlattığımız <a href="/blog/qr-menu-nedir">QR menü nedir?</a> yazımızı da okuyabilirsiniz. Menünüzün yanında online sipariş veya rezervasyon da istiyorsanız <a href="/hizmetler/web-sitesi-tasarimi/web-yazilim-ve-yonetim-paneli">web yazılım</a> hizmetimizle sistemi genişletebiliriz.</p>
HTML,
],
[
    'type' => 'solution', 'title' => 'Online Randevu Sistemi', 'slug' => 'online-randevu-sistemi',
    'summary' => 'Müşterileriniz boş saatleri görüp 7/24 randevu alsın; hatırlatma mesajlarıyla gelmeyen randevular azalsın.',
    'meta_title' => 'Online Randevu Sistemi | Klinik, Berber, Güzellik',
    'meta_description' => 'Klinik, berber, kuaför ve güzellik salonları için online randevu sistemi: 7/24 randevu, personel takvimi, SMS/WhatsApp hatırlatma ve yönetim paneli.',
    'focus_keyword' => 'online randevu sistemi',
    'data' => [
        'sector' => 'Klinik · Berber · Güzellik', 'mock' => 'cal', 'featured' => true,
        'features' => ['7/24 online randevu alma', 'Personel ve hizmet bazlı takvim', 'Hizmet sürelerine göre otomatik boş saat hesabı', 'Randevu hatırlatma bildirimleri', 'Müşteri geçmişi ve notlar', 'İptal ve erteleme yönetimi'],
        'faq' => [
            'Müşterilerin üye olması gerekiyor mu? | Hayır. Müşteri ad ve telefon bilgisiyle hızlıca randevu alabilir. Dilerseniz düzenli müşterileriniz için üyelik seçeneği de eklenebilir.',
            'Telefonla aldığım randevuları da sisteme girebilir miyim? | Evet. Panelden manuel randevu ekleyebilirsiniz; böylece tüm randevularınız tek takvimde toplanır.',
            'Hatırlatma mesajları nasıl gönderiliyor? | E-posta hatırlatmaları sistemle birlikte çalışır. SMS hatırlatmaları için bir SMS sağlayıcısıyla entegrasyon yapılır; mesaj ücretleri sağlayıcıya ödenir.',
        ],
    ],
    'body' => <<<'HTML'
<p>Gün boyu çalan telefon, defterde karışan saatler ve haber vermeden gelmeyen müşteriler; randevuyla çalışan her işletmenin tanıdık sorunlarıdır. <strong>Online randevu sistemi</strong>, müşterilerinizin uygun saatleri görerek kendi randevularını almasını sağlar ve takviminizi tek bir yerde toplar.</p>
<h2>Kimler için uygun?</h2>
<p>Diş ve sağlık klinikleri, fizyoterapi merkezleri, psikolojik danışmanlık ofisleri, berber ve kuaförler, güzellik ve tırnak salonları, spor stüdyoları, oto yıkama ve servisler gibi randevuyla çalışan tüm işletmeler.</p>
<h2>Nasıl çalışır?</h2>
<ol><li>Müşteri sitenizde hizmeti ve (varsa) personeli seçer.</li><li>Sistem, hizmet süresine ve personelin çalışma saatlerine göre boş saatleri gösterir.</li><li>Müşteri saati seçip bilgilerini girer; randevu anında takviminize düşer.</li><li>Randevudan önce hatırlatma gönderilir.</li></ol>
<h2>İşletmenize faydaları</h2>
<h3>Daha az telefon trafiği</h3>
<p>Müşteriler randevu almak için mesai saatlerini beklemek zorunda kalmaz; siz de iş sırasında telefona yetişmeye çalışmazsınız.</p>
<h3>Daha az boş koltuk</h3>
<p>Hatırlatma bildirimleri unutulan randevuları azaltır. İptal edilen saatler anında yeniden müsait görünür.</p>
<h3>Düzenli müşteri kaydı</h3>
<p>Her müşterinin geçmiş randevularını ve notlarını görerek daha kişisel bir hizmet sunabilirsiniz.</p>
<h2>Berberler için: Gelsin</h2>
<p>Berberlerin müşterinin adresine giderek hizmet vermesini sağlayan kendi platformumuz <a href="/projeler/gelsin">Gelsin</a>, randevu ve konum altyapısının farklı bir uygulamasıdır. Randevu sisteminizi mobil uygulamaya taşımak isterseniz <a href="/hizmetler/mobil-uygulama-gelistirme">mobil uygulama geliştirme</a> hizmetimizi inceleyin.</p>
<h2>Kişisel verilere dikkat</h2>
<p>Özellikle sağlık alanında çalışan işletmelerde randevu bilgileri hassas olabilir. Sistemde yalnızca gerekli bilgileri topluyor, erişimi yetkili personelle sınırlıyor ve KVKK gerekliliklerini göz önünde bulunduruyoruz.</p>
HTML,
],
[
    'type' => 'solution', 'title' => 'Yerel Mağaza E-Ticaret', 'slug' => 'yerel-magaza-e-ticaret',
    'summary' => 'Fiziksel mağazanızı online satışa açın: kartla ödeme, kargo, "mağazadan teslim al" ve aynı gün yerel teslimat seçenekleri.',
    'meta_title' => 'Yerel Mağazalar İçin E-Ticaret Çözümü',
    'meta_description' => 'Fiziksel mağazanız için e-ticaret çözümü: online satış, sanal POS, kargo, mağazadan teslim al ve yerel teslimat seçenekleri ile 7/24 satış yapın.',
    'focus_keyword' => 'yerel mağaza e-ticaret',
    'data' => [
        'sector' => 'Yerel E-Ticaret', 'mock' => 'shop', 'featured' => true,
        'features' => ['Kartla online ödeme (sanal POS)', 'Mağazadan teslim al seçeneği', 'Aynı gün yerel teslimat bölgeleri', 'Kargo ile Türkiye geneline gönderim', 'Stok ve sipariş takibi', 'WhatsApp ile sipariş bilgilendirme'],
        'faq' => [
            'Ürünlerimin hepsini yüklemem gerekiyor mu? | Hayır. En çok satan ürünlerinizle başlayabilir, zamanla ürün sayısını artırabilirsiniz.',
            'Sadece kendi şehrime satış yapabilir miyim? | Evet. Teslimatı belirli semtlerle sınırlayabilir veya yalnızca "mağazadan teslim al" seçeneğini sunabilirsiniz. İstediğiniz zaman kargoyla Türkiye geneline açılabilirsiniz.',
            'Pazaryerlerinde de satış yapıyorum, ikisi birlikte yürür mü? | Evet. Kendi siteniz ve pazaryerleri birlikte kullanılabilir; stokları dikkatli yönetmek için yöntemleri birlikte planlarız.',
        ],
    ],
    'body' => <<<'HTML'
<p>Mahallenizdeki müşteriler sizi tanıyor, ama mağazanız kapandığında satış da duruyor. <strong>Yerel mağaza e-ticaret çözümümüz</strong>, fiziksel mağazası olan işletmelerin hızlı ve kontrollü bir şekilde online satışa başlaması için tasarlandı.</p>
<h2>Fiziksel mağazaya özel teslimat seçenekleri</h2>
<h3>Mağazadan teslim al</h3>
<p>Müşteri ürünü online seçip öder, mağazanıza gelip teslim alır. Kargo maliyeti olmaz, müşteri mağazanıza geldiğinde ek alışveriş de yapabilir.</p>
<h3>Aynı gün yerel teslimat</h3>
<p>Belirlediğiniz semtlere (örneğin Samsun'da Atakum, İlkadım, Canik) kendi kuryenizle aynı gün teslimat sunabilirsiniz. Teslimat bölgelerini ve ücretlerini panelden siz belirlersiniz.</p>
<h3>Kargo ile gönderim</h3>
<p>Hazır olduğunuzda kargo entegrasyonuyla Türkiye geneline satışa açılabilirsiniz. Ayrıntılar için <a href="/hizmetler/e-ticaret-sitesi/sanal-pos-ve-kargo-entegrasyonu">sanal POS ve kargo entegrasyonu</a> sayfamıza bakın.</p>
<h2>Küçük başlayın, büyüdükçe genişletin</h2>
<p>Tüm ürünlerinizi bir anda internete taşımanıza gerek yok. En çok satan ürünlerinizle başlayıp, gelen siparişlere göre ürün yelpazesini genişletmek hem işinizi kolaylaştırır hem de stok karmaşasını önler.</p>
<h2>Yönetimi kolay panel</h2>
<p>Yeni sipariş geldiğinde bildirim alır, siparişin durumunu (hazırlanıyor, yolda, teslim edildi) panelden güncellersiniz. Stok, fiyat ve kampanyaları da aynı yerden yönetirsiniz.</p>
<h2>Daha kapsamlı bir mağaza mı istiyorsunuz?</h2>
<p>Çok sayıda ürün, varyant ve gelişmiş kampanya kurguları gerektiren mağazalar için <a href="/hizmetler/e-ticaret-sitesi">e-ticaret sitesi</a> hizmetimizi inceleyebilirsiniz. Mağazanızı yerel aramalarda öne çıkarmak için <a href="/hizmetler/seo-hizmeti/yerel-seo-google-haritalar">yerel SEO</a> çalışmasıyla birlikte planlamanızı öneririz.</p>
HTML,
],
];
