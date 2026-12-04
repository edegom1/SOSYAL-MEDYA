#!/usr/bin/env python3
"""İlçe x sektör araştırma promptlarını üretir (API çağrısı yapmaz). Kullanım: make_prompts.py [--haric İlkadım,Atakum]"""
import argparse, re
from pathlib import Path
import leads
HINT = {  # sektör -> aranacak işletme türleri + o sektöre özgü dijital ihtiyaç ipucu
 "İnşaat ve yapı":"inşaat firması, müteahhit, yapı market, tadilat/dekorasyon ustası | proje tanıtımı, kurumsal site",
 "Emlak ve gayrimenkul":"emlak ofisi, gayrimenkul danışmanı | ilan yönetim paneli, kurumsal site",
 "Restoran, kafe ve lokanta":"restoran, kafe, lokanta, pastane | online sipariş, QR menü, rezervasyon",
 "Otel, pansiyon ve konaklama":"otel, pansiyon, apart, bungalov, kamp | online rezervasyon, kendi site",
 "Güzellik salonu ve kuaför":"kadın kuaförü, güzellik/estetik merkezi, tırnak/cilt bakımı | online randevu, müşteri takibi",
 "Berber":"erkek berberi | online randevu",
 "Özel eğitim ve kurs":"dershane, özel kurs, sürücü kursu, dil/müzik/sanat kursu, anaokulu | online kayıt, öğrenci takibi",
 "Özel sağlık kuruluşu ve klinik":"özel poliklinik, diş kliniği, fizyoterapi, optik, laboratuvar | online randevu",
 "Veteriner kliniği":"veteriner klinik, pet shop | randevu, hasta kaydı",
 "Mobilya ve dekorasyon":"mobilya mağazası/imalatçısı, dekorasyon, perde, halı | e-ticaret, katalog",
 "Oto servis ve galeri":"oto servis, lastikçi, oto yıkama, oto galeri, yedek parça | servis randevu, araç ilan paneli",
 "Nakliye ve lojistik":"evden eve nakliyat, kargo, lojistik firması, kamyon/transport | teklif formu, filo takibi",
 "Üretim ve imalat":"küçük/orta imalat atölyesi, fabrika, matbaa, plastik/metal işleme | kurumsal site, stok/üretim yazılımı, B2B katalog",
 "Tarım, hayvancılık ve ormancılık":"tarım işletmesi, çiftlik, fidan/tohum, tarım ürünleri, orman ürünleri, arıcılık | e-ticaret, çiftlik yönetimi",
 "Gıda üreticisi ve yöresel ürün":"yöresel gıda üreticisi, ekmek/fırın, süt ürünleri, bal, konserve | e-ticaret, toptan sipariş",
 "Muhasebe ve danışmanlık":"mali müşavir, muhasebe bürosu, sigorta/hukuk/iş danışmanlığı | müşteri portalı, belge takibi",
 "Toptan ve perakende satış":"market, tekel/toptancı, hırdavat, kırtasiye, giyim, elektronik mağaza | e-ticaret, stok yönetimi",
 "Organizasyon ve etkinlik":"düğün salonu, organizasyon firması, fotoğraf/video, davetiye | online teklif/rezervasyon",
 "Spor salonu ve spor merkezi":"fitness salonu, pilates/yoga, yüzme, halı saha | üyelik takibi, online ders rezervasyonu",
 "Turizm ve seyahat":"seyahat acentesi, tur/rehber, rent a car, tekne/doğa turu | online rezervasyon, kendi site"}
T = """{ilce} ilçesinde (Samsun) faaliyet gösteren "{sektor}" sektöründeki işletmelerden EN FAZLA 20 tanesini bul. Aranacak işletme türleri: {tur}.
Küçük ve orta ölçekli işletmeleri, şahıs işletmelerini ve yerel esnafı da kapsa; yalnızca büyük/bilinen firmalarla sınırlanma. Yalnızca kaynakla gerçekten var olduğunu doğrulayabildiklerini listele. {ilce} ilçesinde 20'den az işletme bulursan bulduklarını ver ve "yeterli işletme bulunamadı" diye açıkça yaz; sayıyı tamamlamak için işletme UYDURMA. Başka ilçenin işletmesini ekleme.
Her işletme için, her bilginin yanına kaynak URL'si vererek şunları araştır:
1) Tam ad ve işletme türü (gerçek kişi işletmesi / tüzel kişi / kuruluş); 2) açık adres (mahalle/cadde); 3) işletmenin KENDİ yayınladığı kaynaktan (kendi sitesi, Google işletme profili, sosyal medya biyografisi) iş telefonu — kişisel cep numarası yazma, bulunamazsa "bulunamadı"; 4) e-posta (varsa); 5) kendi resmî web sitesi var mı (Instagram/Facebook sayfası web sitesi sayılmaz); varsa açılıyor mu, mobil uyumlu mu, güncel mi, iletişim bilgisi ve online satış/rezervasyon özelliği var mı; 6) Google Play ve Apple App Store'da işletme/marka adıyla uygulama arandı mı ve sonuç (arama tarihi + ne bulundu); 7) Instagram, Facebook ve diğer sosyal medya adresleri; 8) online randevu/sipariş/rezervasyon imkânı (üçüncü taraf platform dahil, hangisi); 9) Google işletme profili durumu; 10) tespit ettiğin dijital eksikler ve bu sektörde olası ihtiyaçlar ({ihtiyac}) — yalnızca gerçekten gözlemlediğin eksiklere dayan.
Her bilgi için durum yaz: Doğrulandı (2+ bağımsız kaynak veya işletmenin resmî kaynağı) / Bulunamadı (aradın ve bulamadın; nereleri aradığını yaz) / Belirsiz. Kontrol edemediğin hiçbir şeyi "yok" diye yazma; web sitesi veya uygulama "yok" iddiası için en az iki ayrı kaynakta arama yaptığını belirt.
Çıktıyı Türkçe, işletme başına bir blok ve her satırda kaynak URL'si olacak şekilde ver."""
if __name__=="__main__":
    ap=argparse.ArgumentParser(); ap.add_argument("--haric",default="İlkadım,Atakum"); a=ap.parse_args()
    haric={x.strip() for x in a.haric.split(",")}; out=Path(__file__).parent/"prompts"; n=0
    for ilce in leads.ILCELER:
        if ilce in haric: continue
        d=out/re.sub(r"\W+","_",ilce.lower().replace("ı","i").replace("ç","c").replace("ş","s").replace("ö","o").replace("ü","u").replace("ğ","g")); d.mkdir(parents=True,exist_ok=True)
        for i,s in enumerate(leads.SEKTORLER,1):
            tur,ihtiyac=HINT[s].split(" | ")
            (d/f"{i:02d}_{re.sub(r'\W+','_',s)[:30]}.txt").write_text(T.format(ilce=ilce,sektor=s,tur=tur,ihtiyac=ihtiyac),encoding="utf-8"); n+=1
    print(f"{n} prompt üretildi ->",out)
