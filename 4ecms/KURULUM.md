# 4E Yazılım Web Sitesi — Kurulum ve Kullanım Rehberi

Bu paket, 4eyazilim.com için hazırlanmış **SEO uyumlu, çok sayfalı ajans sitesi + yönetim paneli**dir.
Hazır bir hazır CMS (WordPress vb.) değil; hafif, hızlı ve sadece bu site için yazılmış bir sistemdir.

## 1. Gereksinimler

Türkiye'deki standart cPanel / Plesk hostinglerin neredeyse tamamı uygundur:

- PHP **8.1 veya üzeri** (8.2 / 8.3 önerilir)
- PHP eklentileri: `pdo_sqlite`, `mbstring`, `fileinfo`, `gd` (görselleri otomatik WebP'ye çevirmek için), `json`
- Apache + `mod_rewrite` (LiteSpeed de uyumludur)
- **Veritabanı kurmanıza gerek yok.** Site, `storage/site.sqlite` dosyasını otomatik oluşturur.

## 2. Kurulum (yaklaşık 10 dakika)

1. Hosting panelinizden PHP sürümünü **8.2 veya 8.3** yapın.
2. Zip dosyasının içeriğini `public_html` klasörüne yükleyip açın. `.htaccess` dosyasının da yüklendiğinden emin olun (gizli dosyaları göster).
3. `storage/` ve `uploads/` klasörlerinin yazma izni **755** (bazı hostinglerde 775) olsun.
4. SSL'i (Let's Encrypt) hosting panelinden etkinleştirin. Site `https://` ve `www`'suz adrese otomatik yönlenir.
5. Tarayıcıda `https://4eyazilim.com/yonetim` adresine gidin. **Kurulum kodu** istenir: FTP / Dosya Yöneticisi ile `storage/kurulum-kodu.txt` dosyasını açıp kodu yazın (başkasının sizden önce yönetici hesabı açmasını engeller). Ardından yönetici hesabını oluşturun; şifre en az 12 karakter olmalı. Kurulum bitince kod dosyası otomatik silinir.
6. Yönetim paneli → **Ayarlar → Genel** bölümünden *Site adresi* alanına `https://4eyazilim.com` yazın.

> Nginx kullanan bir sunucudaysanız: tüm istekleri `index.php`'ye yönlendiren `try_files $uri $uri/ /index.php?$query_string;` kuralı ekleyin ve `app/`, `storage/`, `templates/` klasörlerine erişimi kapatın.

## 3. Google ve Yandex'te hızlı indekslenme

Site, hızlı indeks için gereken altyapıyla gelir. Sizin yapmanız gerekenler:

| Adım | Nerede | Ne yapılır |
|---|---|---|
| Google Search Console | search.google.com/search-console | Alan adını ekleyin, doğrulama kodunu **Ayarlar → SEO** bölümüne yapıştırın, sonra **Site Haritaları** bölümüne `sitemap.xml` yazıp gönderin. |
| Yandex Webmaster | webmaster.yandex.com.tr | Siteyi ekleyin, doğrulama kodunu panele yapıştırın, sitemap'i gönderin. Türkiye'de Yandex trafiği küçümsenmemeli. |
| Bing Webmaster | bing.com/webmasters | Search Console'dan tek tıkla içe aktarabilirsiniz. |
| IndexNow | Otomatik | Bir sayfayı yayınladığınız veya güncellediğiniz anda Bing ve Yandex'e otomatik bildirim gider. **Ayarlar → SEO → "Tüm siteyi şimdi bildir"** ile ilk bildirimi yapın. |
| Google İşletme Profili | business.google.com | Yerel aramalar ("Samsun web tasarım") için en önemli adım. Web sitenizi ve telefonunuzu ekleyin. |

Google, IndexNow'u kullanmaz; Google için Search Console + sitemap yeterlidir. Yeni bir sayfayı hızlandırmak isterseniz Search Console'da **URL Denetimi → Dizine eklenmesini iste** kullanın.

## 4. Sitede hazır gelen SEO altyapısı

- **SEF URL'ler:** `/hizmetler/web-sitesi-tasarimi/kurumsal-web-sitesi` gibi Türkçe karaktersiz, hiyerarşik adresler. Başlıktan otomatik üretilir.
- **Dallanan sayfa yapısı:** Her hizmet ve çözümün sınırsız alt sayfası olabilir. Breadcrumb (sayfa yolu) ve iç bağlantılar otomatik kurulur.
- **Otomatik 301 yönlendirme:** Bir sayfanın adresini değiştirdiğinizde eski adres otomatik olarak yenisine yönlenir. Google'daki sıralamanız kaybolmaz.
- **Tek kanonik adres:** `https`, `www`'suz, küçük harf, sonda eğik çizgi yok. Yinelenen içerik oluşmaz.
- Her sayfa için ayrı **meta başlık, meta açıklama, odak anahtar kelime, kanonik URL, noindex** ayarı ve canlı Google önizlemesi.
- **Yapılandırılmış veri (Schema.org):** Organization / ProfessionalService, WebSite, BreadcrumbList, Service, BlogPosting, FAQPage.
- Otomatik **sitemap.xml** (görselleriyle birlikte) ve **robots.txt**.
- Open Graph ve Twitter kartları (WhatsApp/Instagram paylaşımlarında önizleme).
- **Hız:** Sunucuda üretilen HTML, tam sayfa önbelleği, Gzip, tarayıcı önbelleği, WebP görseller, ertelenmiş tek JS dosyası, bağlantıya yaklaşınca sayfayı önceden yükleme.

## 5. Yönetim paneli ile neler yönetilir?

Sitenin ön yüzündeki her şey panelden değiştirilebilir:

- **Sayfalar:** Ana sayfa başlıkları, Hakkımızda, yasal metinler, yeni sayfalar (şablon seçerek)
- **Hizmetler / Sektörel Çözümler:** Alt sayfalar, özellikler, süreç adımları, hizmete özel SSS
- **Projeler, Blog, Paketler, SSS**
- **Menüler:** Üst menü (açılır alt menüler), alt bilgi menüsü, yasal menü
- **Teklif talepleri:** Formdan gelen mesajlar (aynı zamanda e-postanıza da gelir), CSV dışa aktarma
- **Medya:** Görsel yükleme (otomatik WebP + boyutlandırma), alt metinler
- **Yönlendirmeler, Ayarlar** (iletişim bilgileri, doğrulama kodları, Google Analytics, ek kod)

## 6. Yedekleme

Tüm site verisi iki yerde durur: `storage/site.sqlite` (içerikler, ayarlar, mesajlar) ve `uploads/` (görseller).
Bu ikisini düzenli olarak (haftada bir) bilgisayarınıza indirmeniz yeterlidir.

## 7. E-posta bildirimi

Form mesajları panele kaydedilir ve PHP `mail()` ile e-postanıza gönderilir. Bazı hostinglerde `mail()` kapalı olabilir veya mesajlar spam'e düşebilir. Bu durumda hosting panelinden `noreply@4eyazilim.com` adresini oluşturun. Mesajlar her durumda **Yönetim paneli → Mesajlar** bölümünde görünür.


## Güvenlik (canlıya almadan önce okuyun)

**Bu sürümde olanlar:** İçerik Güvenlik Politikası (CSP), HSTS, X-Frame-Options, nosniff, Referrer/Permissions/COOP/CORP başlıkları; `HttpOnly` + `Secure` + `__Host-` önekli oturum çerezi ve oturumların `storage/sessions` içinde saklanması; boşta 2 saat / mutlak 12 saat oturum süresi; Origin + CSRF jetonu denetimi; IP ve hesap bazlı giriş kilidi (15 dk), zamanlama eşitleme; **iki adımlı doğrulama (TOTP) + kurtarma kodları**; 12+ karakter şifre ilkesi; kurulum kodu; güvenli görsel/SVG yükleme; yüklenen klasörlerde betik çalıştırmanın kapatılması; `app/`, `storage/`, `templates/`, `admin/` klasörleri, yedek/veritabanı dosyaları ve doğrudan `.php` erişiminin engellenmesi; yalnızca GET/HEAD/POST/OPTIONS; form alanı uzunluk sınırları, açık yönlendirme koruması; YouTube sorgularında SSRF/XXE koruması; hata ayrıntılarının ziyaretçiden gizlenip `storage/logs/php-hata.log` dosyasına yazılması; güvenlik olaylarının `storage/logs/guvenlik.log` dosyasına kaydı; `/.well-known/security.txt`.

**Sizin yapmanız gerekenler:**
1. SSL'i etkinleştirin (HSTS ve `__Host-` çerezi yalnızca https'te devreye girer).
2. **Ayarlar → Genel → Site adresi** alanına `https://4eyazilim.com` yazın (Host başlığı zehirlenmesine karşı).
3. Panele girince **Hesabım → İki adımlı doğrulama**yı kurun ve kurtarma kodlarını güvenli bir yere kaydedin.
4. İsterseniz panel adresini değiştirin: sunucuda `ADMIN_PATH` ortam değişkenini tanımlayın (ör. `ADMIN_PATH=panel-4e`). Varsayılan `/yonetim`.
5. PHP sürümünü güncel tutun (8.2 / 8.3) ve hosting panelinden otomatik yedeği açın. `storage/site.sqlite` en önemli dosyadır.
6. Ayarlar'daki **Ek kod (head/body)** alanına eklenen *satır içi* betikler CSP nedeniyle çalışmaz; harici betikler için ilgili alan adını `app/security.php` içindeki `script-src` listesine ekleyin (Google Analytics / GTM zaten izinlidir).
7. Mevcut siteye güncelleme yaparken `storage/` ve `uploads/` klasörlerinin **içeriğini silmeyin**; zip bu klasörlerde yalnızca koruma dosyalarını (`.htaccess`, `index.html`) içerir.
8. Nginx kullanıyorsanız `.htaccess` kuralları çalışmaz; `app/`, `storage/`, `templates/`, `admin/` ve `uploads/*.php` erişimini sunucu yapılandırmasında kapatın (başlıkların çoğu zaten PHP tarafından da gönderilir).
