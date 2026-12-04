import type { BeatKey, Pace, Ratio, Status, Tone } from '../types'

export const STATUSES: { key: Status; label: string }[] = [
  { key: 'taslak', label: 'Taslak' },
  { key: 'senaryo', label: 'Senaryo hazır' },
  { key: 'storyboard', label: 'Storyboard hazır' },
  { key: 'gorseller', label: 'Görseller hazır' },
  { key: 'promptlar', label: 'Video promptları hazır' },
  { key: 'montaj', label: 'Montaj bekliyor' },
  { key: 'tamam', label: 'Tamamlandı' },
]
export const statusLabel = (s: Status) => STATUSES.find((x) => x.key === s)?.label ?? s
export const statusIndex = (s: Status) => STATUSES.findIndex((x) => x.key === s)

export interface ToneDef {
  label: string
  styleEn: string
  grade: string
  bpm: number
  music: string
  voice: string
  pace: Pace
  emotion: string
  transition: string
  proofLine: string
}
export const TONES: Record<Tone, ToneDef> = {
  samimi: { label: 'Samimi & sıcak', styleEn: 'warm authentic lifestyle commercial, soft natural daylight, gentle handheld feel, friendly saturated colors', grade: 'Sıcak tonlar, yumuşak kontrast, doğal cilt tonları', bpm: 100, music: 'Neşeli akustik gitar, hafif perküsyon, ukulele', voice: 'Sıcak, yakın, gülümseyen ses', pace: 'Normal', emotion: 'Sıcak ve güven veren', transition: 'Yumuşak çapraz geçiş', proofLine: 'Sonuç mu? Daha az stres, daha çok müşteri.' },
  premium: { label: 'Premium & sinematik', styleEn: 'premium cinematic commercial, anamorphic lens look, shallow depth of field, controlled moody lighting, teal and warm highlights, slow elegant camera moves', grade: 'Teal-turuncu sinematik renk, derin siyahlar, hafif film greni', bpm: 88, music: 'Sinematik synth pad, derin bas vuruşları, minimal piyano', voice: 'Derin, kendinden emin, ağırbaşlı ses', pace: 'Yavaş', emotion: 'Kendinden emin ve prestijli', transition: 'Yavaş çözülme ve match cut', proofLine: 'Sonuç: kontrol sizde, işiniz bir üst seviyede.' },
  komik: { label: 'Komik & esprili', styleEn: 'bright playful comedy commercial, saturated colors, quick comedic timing, exaggerated expressions, snappy whip-pan moves', grade: 'Canlı, doygun renkler, yüksek parlaklık', bpm: 118, music: 'Eğlenceli pizzicato, funk bas, cartoon vurmalılar', voice: 'Esprili, hızlı, hafif abartılı anlatıcı', pace: 'Hızlı', emotion: 'Eğlenceli ve şaşırtıcı', transition: 'Whip-pan ve zoom-punch kesme', proofLine: 'Sonuç? Telefon sustu, kahve soğumadı, patron güldü.' },
  duygusal: { label: 'Duygusal & hikâye odaklı', styleEn: 'emotional storytelling commercial, golden hour light, intimate close-ups, soft focus, slow gentle camera movement, naturalistic performances', grade: 'Altın saat ışığı, yumuşak kontrast, sıcak solgunluk', bpm: 76, music: 'Duygusal piyano ve yaylılar, yavaş build-up', voice: 'Samimi, içten, kısık ve yavaş ses', pace: 'Yavaş', emotion: 'Duygusal ve umut verici', transition: 'Uzun çapraz geçiş, ışığa açılan kesme', proofLine: 'Sonuç: sevdiğiniz işe ve sevdiklerinize ayıracak zaman.' },
  enerjik: { label: 'Enerjik & dinamik', styleEn: 'high-energy dynamic commercial, crisp contrast, fast tracking shots, bold graphic accents, vibrant cyan and orange highlights', grade: 'Yüksek kontrast, canlı mavi-turuncu vurgular', bpm: 128, music: 'Elektronik pop, güçlü kick, yükselen riser ve drop', voice: 'Hızlı, enerjik, motive edici ses', pace: 'Hızlı', emotion: 'Enerjik ve motive edici', transition: 'Hızlı kesme, glitch ve speed-ramp', proofLine: 'Sonuç: hızlanan işler, büyüyen satışlar.' },
}

export const RATIOS: Record<Ratio, { label: string; en: string; px: string }> = {
  '9:16': { label: 'Dikey 9:16 (Reels / TikTok / Shorts)', en: 'vertical 9:16', px: '1080×1920' },
  '16:9': { label: 'Yatay 16:9 (YouTube / Web)', en: 'horizontal 16:9', px: '1920×1080' },
  '1:1': { label: 'Kare 1:1 (Feed)', en: 'square 1:1', px: '1080×1080' },
}

export const DURATIONS = [20, 30, 40, 50, 60]
export const CLIP_MAX = 10 // Gemini/Veo tek klip süresi (sn)

export const BEAT_PLANS: Record<number, BeatKey[]> = {
  2: ['hook', 'cta'],
  3: ['hook', 'solution', 'cta'],
  4: ['hook', 'problem', 'solution', 'cta'],
  5: ['hook', 'problem', 'turn', 'solution', 'cta'],
  6: ['hook', 'problem', 'turn', 'solution', 'proof', 'cta'],
}
export const BEAT_NAMES: Record<BeatKey, string> = {
  hook: 'Kanca', problem: 'Problem', turn: 'Keşif', solution: 'Çözüm', proof: 'Sonuç', cta: 'Kapanış & CTA',
}

export interface BeatDefaults {
  cameraAngle: string; cameraMove: string; sfx: string; music: string; transition: string
}
export const BEAT_DEFAULTS: Record<BeatKey, BeatDefaults> = {
  hook: { cameraAngle: 'Yakın çekim (CU), göz hizası', cameraMove: 'Yavaş dolly-in', sfx: 'Dikkat çekici düşük whoosh, ortam sesi', music: 'Sade giriş: tek ritim ve pad', transition: 'Hızlı kesme' },
  problem: { cameraAngle: 'Orta plan, omuz hizası', cameraMove: 'Hafif el kamerası', sfx: 'Bildirim sesleri, saat tik-takı, hafif gerilim', music: 'Gerilim: ritim yavaşça yükselir', transition: 'Zoom-punch kesme' },
  turn: { cameraAngle: 'Orta plan, hafif alçak açı', cameraMove: 'Yavaş push-in, ışık değişimi', sfx: 'Kısa sessizlik, ardından parlak "ding"', music: 'Kırılma: kısa duraklama, ana tema girişi', transition: 'Işık patlamasıyla geçiş' },
  solution: { cameraAngle: 'Ürün ekranı + karakter reaksiyonu', cameraMove: 'Yumuşak slider, ekrana odak geçişi', sfx: 'Arayüz tıkları, yumuşak whoosh', music: 'Ana tema: tam enerji', transition: 'Match cut' },
  proof: { cameraAngle: 'Geniş plan → yakın plan gülümseme', cameraMove: 'Yavaş crane-up', sfx: 'Mutlu ortam sesi, kısa kahkaha', music: 'Doruk: duygusal tatmin', transition: 'Yumuşak çapraz geçiş' },
  cta: { cameraAngle: 'Sabit logo kartı', cameraMove: 'Hafif zoom-in', sfx: 'Logo sting, final vuruşu', music: 'Final: temiz bitiş ve sönüş', transition: 'Siyaha sönüş' },
}

export interface BeatText {
  visual: string; characterAction: string; onScreen: string; dialogue: string; emotion?: string
  cameraAngle?: string; cameraMove?: string; sfx?: string
}
export interface IdeaDef {
  id: string
  title: string
  concept: string
  platformLabel: string
  platform: Ratio
  duration: number
  audience: string
  goal: string
  tone: Tone
  product: string
  problem: string
  solution: string
  hook: string
  slogan: string
  cta: string
  setting: string
  heroName: string
  heroDesc: string
  speaker: string
  mainIdea: string
  emotion: string
  beats: Record<BeatKey, BeatText>
}

const PRODUCT = '4E Yazılım Otomatik Sosyal Medya Asistanı'

export const IDEAS: IdeaDef[] = [
  {
    id: 'kedi', title: 'Bildirimleri yanıtlayan AI kedisi Pamuk',
    concept: 'Gece 03:00, sahibi uyurken tüylü kedi Pamuk telefondaki yüzlerce bildirimi yapay zekâ ile yanıtlar. Sevimli, esprili ve akılda kalıcı.',
    platformLabel: 'TikTok · Instagram Reels · YouTube Shorts', platform: '9:16', duration: 30,
    audience: 'Müşteri mesajlarına yetişemeyen küçük işletme sahipleri ve sosyal medya yöneticileri',
    goal: 'AI otomatik yanıt özelliğini tanıtmak ve demo talebi toplamak', tone: 'komik', product: PRODUCT,
    problem: 'gece ve yoğun saatlerde gelen mesajlara yetişememek', solution: 'yapay zekâ yorum ve mesajlara anında, markanızın dilinde yanıt verir',
    hook: 'Saat gece 03:00. Telefon bildirimle dolu. Nöbette bir kedi var.', slogan: 'Siz uyuyun, asistanınız nöbette.', cta: '4E Yazılım\'da ücretsiz demo alın',
    setting: 'loş bir ev ofisi, gece, masada parlayan telefon', heroName: 'Pamuk',
    heroDesc: 'a fluffy ginger tabby cat with big green eyes, white chest patch, wearing a tiny black headset, expressive eyebrows, realistic fur',
    speaker: 'Anlatıcı (esprili erkek sesi)',
    mainIdea: 'Bildirimleri gece boyu yanıtlayan bir kedi: "Yanıtlamak için artık uyanık kalmanıza gerek yok."', emotion: 'Gülümseme, merak, ardından rahatlama',
    beats: {
      hook: { visual: 'Gece 03:00, karanlık ev ofisi. Masadaki telefonda "47 yeni bildirim" ışığı yanıp söner. Arka planda sahibi koltukta horlayarak uyuyor. Pamuk bir gözünü açar.', characterAction: 'Pamuk esner, telefon ekranına doğru süzülerek yürür, pençesini ekrana koyar.', onScreen: '03:00 · 47 bildirim', dialogue: 'Saat gece üç. Mesajlar yağıyor. Ama bu evde bir kedi nöbette.' },
      problem: { visual: 'Sahibi gündüz masada bitkin, elinde kahve, telefon durmadan titriyor; ekranda "Cevap bekleyen: 112".', characterAction: 'Sahibi her bildirime yetişmeye çalışırken Pamuk kameraya bakıp gözlerini devirir.', onScreen: 'Cevap bekleyen: 112', dialogue: 'Yanıt gecikirse müşteri beklemez. Rakibe gider.' },
      turn: { visual: 'Pamuk telefonun ekranında 4E asistan simgesini fark eder; simge parlar.', characterAction: 'Pamuk pençesiyle "Otomatik Yanıt: Açık" düğmesine basar, kuyruğunu şıklatır.', onScreen: 'Otomatik Yanıt: Açık', dialogue: 'Sonra Pamuk bir düğme keşfetti.' },
      solution: { visual: 'Telefon ekranında bildirimler tek tek yeşil onay işaretine dönüşür; yapay zekâ nazik ve markaya uygun yanıtlar yazar. Sayaç 47\'den 0\'a iner.', characterAction: 'Pamuk kendinden emin şekilde pençe vuruşlarıyla ritim tutar, sayaç sıfırlandıkça başını sallar.', onScreen: '47 → 0', dialogue: '4E Yazılım\'ın yapay zekâsı yorum ve mesajlara anında, markanızın dilinde yanıt veriyor.' },
      proof: { visual: 'Sabah. Güneş ışığı odayı doldurur. Sahibi dinlenmiş, telefonda yeni randevu ve siparişleri görür; Pamuk güneşli koltukta uyuyor.', characterAction: 'Sahibi şaşkınlıkla gülümser, kediyi sever; Pamuk bir gözünü aralayıp gururla bakar.', onScreen: '+9 yeni sipariş', dialogue: 'Sabah olduğunda cevaplar gitmiş, siparişler gelmişti.' },
      cta: { visual: 'Marka renkleriyle temiz bir kapanış kartı; Pamuk\'un silüeti 4E logosunun yanında kuyruğunu sallar.', characterAction: 'Pamuk kameraya göz kırpar.', onScreen: 'Siz uyuyun, asistanınız nöbette.', dialogue: 'Siz uyuyun, asistanınız nöbette. 4E Yazılım\'da ücretsiz demo alın.' },
    },
  },
  {
    id: 'yilbasi-takvim', title: 'Yılbaşı kampanyası ve otomatik sosyal medya takvimi',
    concept: 'Aralık telaşında kaybolan butik sahibi, 4E ile bir tıkla 31 günlük yılbaşı paylaşım takvimini hazırlar.',
    platformLabel: 'Instagram Reels · LinkedIn · YouTube Shorts', platform: '9:16', duration: 30,
    audience: 'Yılbaşı sezonunda kampanya yürüten butik, kafe ve e-ticaret işletmeleri',
    goal: 'Yılbaşı kampanya takvimi özelliğini tanıtmak ve deneme kaydı almak', tone: 'samimi', product: PRODUCT,
    problem: 'yılbaşı kampanyası için her gün ne paylaşacağını bilememek ve geç kalmak', solution: 'yapay zekâ bir tıkla tüm yılbaşı paylaşım takvimini hazırlar ve zamanında yayınlar',
    hook: 'Yılbaşına 20 gün kaldı. Kampanya paylaşımlarınız hazır mı?', slogan: 'Takvimi 4E hazırlasın, siz kutlayın.', cta: '4E Yazılım ile yılbaşı takviminizi bugün oluşturun',
    setting: 'yılbaşı süsleriyle dolu şirin bir butik dükkân', heroName: 'Elif',
    heroDesc: 'a warm 32-year-old Turkish woman boutique owner, shoulder-length wavy chestnut hair, cream knit sweater, small gold earrings, kind brown eyes',
    speaker: 'Anlatıcı (sıcak kadın sesi)',
    mainIdea: 'Yılbaşı telaşını sosyal medya planlamasına dönüştürmeyen bir butik: "Kutlama zamanı, planlama zamanı değil."', emotion: 'Telaş, ardından rahatlama ve neşe',
    beats: {
      hook: { visual: 'Yılbaşı süslü butikte tezgâhın üstü dağınık not kâğıtlarıyla dolu; takvimde kırmızı kalemle çizilmiş günler. Elif telefona bakarak kaşlarını çatar.', characterAction: 'Elif elindeki kâğıtları toplamaya çalışır, takvime bakıp iç çeker.', onScreen: 'Yılbaşına 20 gün', dialogue: 'Yılbaşına yirmi gün var. Kampanya paylaşımlarınız hazır mı?' },
      problem: { visual: 'Telefonun galerisinde yarım kalmış taslaklar; Elif\'in arkasında müşteriler bekliyor. Saat akrep yelkovan hızlanır.', characterAction: 'Elif hem müşteriyle ilgilenir hem telefonda yazı yazmaya çalışır, dikkati dağılır.', onScreen: 'Her gün yeni içerik?', dialogue: 'Her gün yeni içerik, yeni görsel, yeni metin. Yetişmek mümkün mü?' },
      turn: { visual: 'Elif laptopunu açar; ekranda 4E asistan sayfası. Işık soğuktan sıcağa döner.', characterAction: 'Elif "Yılbaşı kampanyası" kutusunu seçer ve gülümser.', onScreen: 'Yılbaşı kampanyası seçildi', dialogue: 'Sonra tek bir seçim yaptı.' },
      solution: { visual: 'Ekranda boş takvim saniyeler içinde 31 günlük dolu paylaşım takvimine dönüşür; her günün altında görsel ve metin önizlemesi belirir.', characterAction: 'Elif takvimi kaydırır, bir paylaşımı düzenler, "Planla" düğmesine basar.', onScreen: '31 gün · tek tık', dialogue: '4E Yazılım yapay zekâsı bir tıkla yılbaşı takviminizi hazırlıyor ve zamanında yayınlıyor.' },
      proof: { visual: 'Butik hareketli: müşteriler paketlerle çıkıyor, Elif sıcak içecekle pencere kenarında telefonunda artan beğeni sayılarını görüyor.', characterAction: 'Elif rahatça gülümseyip içeceğini yudumlar, müşteriye hediye paketi uzatır.', onScreen: '+%38 etkileşim', dialogue: 'Telaş bitti. Kutlama başladı.' },
      cta: { visual: 'Karlı pencere önünde marka kartı: 4E logosu ve yılbaşı takvimi simgesi.', characterAction: 'Elif kameraya "yeni yıl kutlu olsun" der gibi el sallar.', onScreen: 'Takvimi 4E hazırlasın, siz kutlayın.', dialogue: 'Takvimi 4E hazırlasın, siz kutlayın. 4E Yazılım ile yılbaşı takviminizi bugün oluşturun.' },
    },
  },
  {
    id: 'yilbasi-sablon', title: 'Yılbaşı kampanyası için 7 hazır gönderi şablonu',
    concept: 'Tek bir ekranda 7 profesyonel yılbaşı gönderi şablonu hızla belirir; kullanıcı biri seçip saniyeler içinde kendi markasına uyarlar.',
    platformLabel: 'Instagram Reels · TikTok', platform: '9:16', duration: 30,
    audience: 'Tasarımcı tutmadan profesyonel görünmek isteyen küçük markalar',
    goal: 'Şablon kütüphanesini tanıtmak ve şablon indirmesini artırmak', tone: 'enerjik', product: PRODUCT,
    problem: 'yılbaşı gönderileri için tasarımcı bulamamak veya sıfırdan tasarım yapmakla zaman kaybetmek', solution: 'hazır, markaya uyarlanabilir 7 yılbaşı gönderi şablonu birkaç dakikada yayına hazır',
    hook: 'Yılbaşı için 7 gönderi. 7 dakikada.', slogan: '7 şablon, sıfır stres.', cta: 'Şablonlarınızı 4E Yazılım\'dan hemen alın',
    setting: 'modern, minimal bir tasarım stüdyosu masası', heroName: 'Selin',
    heroDesc: 'a stylish 28-year-old Turkish woman social media manager, straight black hair in a high ponytail, oversized denim jacket over a white tee, round glasses',
    speaker: 'Anlatıcı (enerjik kadın sesi)',
    mainIdea: '"Yılbaşı gönderisi" yerine "7 hazır şablon" vaadi: hız ve profesyonel görünüm.', emotion: 'Merak, hız hissi, tatmin',
    beats: {
      hook: { visual: 'Karanlık ekranda neon rakam "7" belirir ve patlayarak yedi farklı yılbaşı şablonuna bölünür. Selin laptoptan başını kaldırır.', characterAction: 'Selin gözlerini kocaman açar, şaşkınlıkla ekrana bakar.', onScreen: '7 gönderi · 7 dakika', dialogue: 'Yılbaşı için yedi gönderi. Yedi dakikada.' },
      problem: { visual: 'Selin\'in masasında boş Canva sayfaları, dağınık fontlar; saat hızlıca ilerliyor.', characterAction: 'Selin bir şablonu sürükler, beğenmez, siler; başını ellerinin arasına alır.', onScreen: 'Sıfırdan tasarım?', dialogue: 'Her gönderiyi sıfırdan tasarlamak saatler alır.' },
      turn: { visual: 'Ekrana 4E şablon kütüphanesi açılır; yedi kart zincirleme animasyonla dizilir.', characterAction: 'Selin sandalyesinde öne eğilir, parmağıyla bir şablonu işaret eder.', onScreen: '4E Şablon Kütüphanesi', dialogue: 'Ya hepsi hazır olsaydı?' },
      solution: { visual: 'Yedi şablon sırayla büyür: indirim, geri sayım, hediye rehberi, teşekkür, ürün tanıtımı, hikâye kapağı, yeni yıl mesajı. Selin logoyu sürükleyip renkleri markasına çevirir.', characterAction: 'Selin hızlıca şablon seçer, metni değiştirir, "Planla" düğmesine basar.', onScreen: 'Marka renkleriyle, tek tık', dialogue: 'İndirimden geri sayıma, yedi hazır şablon. Logonuzu ekleyin, renklerinizi seçin, hazır.' },
      proof: { visual: 'Selin\'in profili: yedi gönderi düzgün bir grid oluşturmuş, beğeni ve yorum bildirimleri yağıyor.', characterAction: 'Selin yumruğunu havaya kaldırıp sevinir, arkadaşıyla beşlik çakar.', onScreen: '7/7 yayında', dialogue: 'Yedi gönderi yayında, profil bir anda bayram havasında.' },
      cta: { visual: 'Parlak neon "7" tekrar belirir ve 4E logosuna dönüşür.', characterAction: 'Selin kameraya doğru işaret parmağıyla "al" işareti yapar.', onScreen: '7 şablon, sıfır stres.', dialogue: 'Yedi şablon, sıfır stres. Şablonlarınızı 4E Yazılım\'dan hemen alın.' },
    },
  },
  {
    id: 'ham-vs-ai', title: 'Ham fikir ve AI ile profesyonelleştirilmiş reklam karşılaştırması',
    concept: 'Ekran ikiye bölünür: solda telefonla çekilmiş amatör "indirim var gelin" paylaşımı, sağda aynı fikrin 4E yapay zekâsıyla profesyonel reklama dönüşmüş hâli.',
    platformLabel: 'Instagram Reels · TikTok · LinkedIn', platform: '9:16', duration: 30,
    audience: 'Fikri var ama reklam dili ve prodüksiyon bilgisi olmayan girişimciler',
    goal: 'Fikirden reklama dönüşüm kalitesini kanıtlamak (before/after) ve deneme kaydı almak', tone: 'premium', product: '4E AI Reklam Stüdyosu',
    problem: 'iyi bir fikri amatör ve etkisiz bir paylaşıma dönüştürmek', solution: 'yapay zekâ ham fikri senaryo, görsel ve videoya çevirip profesyonel reklama dönüştürür',
    hook: 'Aynı fikir. İki farklı sonuç.', slogan: 'Fikriniz ham kalmasın.', cta: '4E AI Reklam Stüdyosu\'nu deneyin',
    setting: 'bölünmüş ekran: solda amatör pastane tezgâhı, sağda sinematik stüdyo ışıklı aynı pastane', heroName: 'Kerem',
    heroDesc: 'a 38-year-old Turkish pastry shop owner, short dark hair with light stubble, white chef jacket with an apron, flour-dusted hands, friendly confident smile',
    speaker: 'Anlatıcı (derin, güvenli erkek sesi)',
    mainIdea: 'Ham fikir ile profesyonelleşmiş reklamı yan yana göstererek yapay zekânın katkısını kanıtlamak.', emotion: 'Merak, "vay be" etkisi, güven',
    beats: {
      hook: { visual: 'Bölünmüş ekran: sol yarı bulanık, sarı ışıklı telefon videosu; sağ yarı keskin sinematik kare. İkisinde de aynı pastane tezgâhı.', characterAction: 'Kerem solda telefona gülümseyip el sallar, sağda aynı hareketi sinematik ışıkta yapar.', onScreen: 'Ham fikir · AI ile', dialogue: 'Aynı fikir. İki farklı sonuç.' },
      problem: { visual: 'Sol yarı: titrek telefon çekimi, zayıf ışık, ekranda amatör "İNDİRİM VAR GELİN" yazısı. Sağ yarı hâlâ bekliyor.', characterAction: 'Kerem solda yüksek sesle "indirim var, gelin!" diye bağırır; müşteriler yanından geçip gider.', onScreen: 'İNDİRİM VAR GELİN', dialogue: 'Ham fikir ortada. Ama kimse durmuyor.' },
      turn: { visual: 'Ekranın ortasında 4E yapay zekâ simgesi parlar; ham fikir kutusuna yazılır, analiz ışıkları taranır.', characterAction: 'Kerem fikrini ekrana yazar ve "Reklamı üret" düğmesine basar.', onScreen: 'Ham fikir → Senaryo', dialogue: 'Sonra fikri yapay zekâya verdi.' },
      solution: { visual: 'Sağ yarı tam ekranı kaplar: sinematik pasta çekimleri, buharı tüten kruvasan, altın saat ışığı, şık başlık ve sesli anlatım.', characterAction: 'Kerem pastayı büyük bir özenle sunar, kamera yavaşça yaklaşır.', onScreen: 'Senaryo · Görsel · Video', dialogue: '4E AI Reklam Stüdyosu fikri senaryoya, senaryoyu sahnelere, sahneleri reklam filmine dönüştürüyor.' },
      proof: { visual: 'Pastanenin önünde kuyruk; Kerem tezgâhta yoğun, kasada sipariş sayacı hızla artıyor.', characterAction: 'Kerem gülerek müşterilere kutu uzatır, kameraya başparmak gösterir.', onScreen: 'Kuyruk oluştu', dialogue: 'Aynı pastane, bu kez kuyruk var.' },
      cta: { visual: 'Sol yarı kararır, sağ yarı marka kartına dönüşür: 4E logosu ve slogan.', characterAction: 'Kerem kameraya hafifçe başını eğerek selam verir.', onScreen: 'Fikriniz ham kalmasın.', dialogue: 'Fikriniz ham kalmasın. 4E AI Reklam Stüdyosu\'nu deneyin.' },
    },
  },
  {
    id: 'hatalar', title: 'Sosyal medya etkileşimini düşüren hatalar',
    concept: 'Hızlı kurgulu liste formatı: etkileşim göstergesi her hatada düşer, 4E çözümüyle yeniden yükselir.',
    platformLabel: 'TikTok · Instagram Reels · YouTube Shorts', platform: '9:16', duration: 30,
    audience: 'Hesabı büyümeyen KOBİ sahipleri ve sosyal medya sorumluları',
    goal: 'Yaygın hataları göstererek bilinç oluşturmak ve 4E çözümüne yönlendirmek', tone: 'enerjik', product: PRODUCT,
    problem: 'düzensiz paylaşım, yanıtsız yorumlar ve zayıf içerik yüzünden etkileşimin düşmesi', solution: 'yapay zekâ paylaşım takvimini, yorum yanıtlarını ve içerik kalitesini otomatik düzene sokar',
    hook: 'Bu 3 hata hesabınızı sessizce öldürüyor.', slogan: 'Etkileşim düşmesin, 4E yükseltsin.', cta: 'Ücretsiz hesap analizi için 4E Yazılım\'a ulaşın',
    setting: 'grafik gösterge animasyonlu koyu, modern bir ofis', heroName: 'Deniz',
    heroDesc: 'a 30-year-old Turkish man social media manager, short curly dark hair, black hoodie with a small cyan logo, white sneakers, energetic expressions',
    speaker: 'Anlatıcı (hızlı, motive edici erkek sesi)',
    mainIdea: 'Üç klasik hata ve düşen etkileşim göstergesiyle dikkat çeken bir "dur ve izle" reklamı.', emotion: 'Dürtülme, aciliyet, ardından çözüm rahatlığı',
    beats: {
      hook: { visual: 'Karanlık ekranda kırmızı bir etkileşim göstergesi %80\'den hızla düşer. Deniz kameraya doğru yaklaşıp işaret parmağını kaldırır.', characterAction: 'Deniz doğrudan kameraya bakarak "dur" işareti yapar.', onScreen: '3 hata · etkileşim ↓', dialogue: 'Bu üç hata hesabınızı sessizce öldürüyor.' },
      problem: { visual: 'Üç hızlı kesme: boş paylaşım takvimi; yorumlar yanıtsız bir telefon ekranı; bulanık düşük kaliteli görsel. Her kesmede gösterge düşer.', characterAction: 'Deniz her hatada elini alnına götürür, hata numaralarını parmağıyla sayar.', onScreen: '1 Düzensiz · 2 Yanıtsız · 3 Zayıf içerik', dialogue: 'Bir: düzensiz paylaşım. İki: yanıtsız yorumlar. Üç: kalitesiz içerik.' },
      turn: { visual: 'Gösterge dibe vurur, kısa sessizlikten sonra cyan bir ışık patlar; 4E logosu belirir.', characterAction: 'Deniz telefonu elinden bırakıp sakin bir gülümsemeyle ışığa bakar.', onScreen: 'Çözüm var', dialogue: 'İyi haber: üçü de çözülebilir.' },
      solution: { visual: 'Ekranda üç modül sırayla açılır: otomatik takvim, AI yorum yanıtı, hazır görsel şablonlar. Gösterge her modülde yükselir.', characterAction: 'Deniz modülleri sırayla dokunarak açar, her dokunuşta yumruğunu sıkar.', onScreen: 'Takvim · Yanıt · Şablon', dialogue: '4E Yazılım paylaşımları planlıyor, yorumları yanıtlıyor, içeriği güzelleştiriyor.' },
      proof: { visual: 'Gösterge yeşile döner ve %95\'e çıkar; yorumlar ve beğeniler ekranı kaplar.', characterAction: 'Deniz sandalyesinde arkasına yaslanıp ellerini başının arkasında birleştirir.', onScreen: 'Etkileşim %95', dialogue: 'Etkileşim yükseliyor, siz rahat ediyorsunuz.' },
      cta: { visual: 'Yeşil gösterge 4E logosuna dönüşür; altında slogan belirir.', characterAction: 'Deniz kameraya baş selamı verir.', onScreen: 'Etkileşim düşmesin, 4E yükseltsin.', dialogue: 'Etkileşim düşmesin, 4E yükseltsin. Ücretsiz hesap analizi için 4E Yazılım\'a ulaşın.' },
    },
  },
]

export const CUSTOM_IDEA_ID = 'ozel'
export const ideaById = (id: string) => IDEAS.find((i) => i.id === id)
export const PACES: Pace[] = ['Yavaş', 'Normal', 'Hızlı']
