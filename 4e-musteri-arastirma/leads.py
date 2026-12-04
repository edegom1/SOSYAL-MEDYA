#!/usr/bin/env python3
"""4E Yazılım – Samsun potansiyel müşteri veri tabanı (v2: SQLite + puanlama + takip + 12 sayfalı Excel).

  init | add FILE.json | export [--out F] | stats | list --top N | recheck-list
  coverage-init | coverage | coverage-set İLÇE SEKTÖR DURUM [--note ..] | batch-log ... | batches | rescore
Girdi JSON alanları: FIELDS + EXTRA (aşağıda). Hiçbir kayıt silinmez; değişiklikler `history` tablosunda.
"""
import argparse, json, os, re, shutil, sqlite3, unicodedata, difflib
from datetime import date
from pathlib import Path
from collections import Counter, defaultdict
from urllib.parse import urlparse

BASE = Path(__file__).parent
HOME = Path(os.environ.get("LEADS_HOME") or BASE)   # veri konumu: kalıcı bir klasöre yönlendirilebilir
DB = HOME/"data"/"leads.db"
ILCELER = ["İlkadım","Atakum","Canik","Tekkeköy","Çarşamba","Bafra","Terme","Vezirköprü","Havza","Alaçam","Yakakent","19 Mayıs","Salıpazarı","Ayvacık","Asarcık","Ladik","Kavak"]
SEKTORLER = ["İnşaat ve yapı","Emlak ve gayrimenkul","Restoran, kafe ve lokanta","Otel, pansiyon ve konaklama","Güzellik salonu ve kuaför","Berber","Özel eğitim ve kurs","Özel sağlık kuruluşu ve klinik","Veteriner kliniği","Mobilya ve dekorasyon","Oto servis ve galeri","Nakliye ve lojistik","Üretim ve imalat","Tarım, hayvancılık ve ormancılık","Gıda üreticisi ve yöresel ürün","Muhasebe ve danışmanlık","Toptan ve perakende satış","Organizasyon ve etkinlik","Spor salonu ve spor merkezi","Turizm ve seyahat"]
TAKIP = ["Araştırma başlamadı","Araştırılıyor","Tamamlandı","Eksik veri var","Tekrar kontrol edilmeli"]
STATUS = {"Doğrulandı","Bulunamadı","Belirsiz","Kontrol edilmeli"}
TAGS = {"web","eticaret","mobil","pwa","randevu","siparis","crm","stok_personel","ozel_yazilim","panel","yapay_zeka","otomasyon"}
FAALIYET={"Faal","Kapalı","Belirsiz"}; MAX_PER_BATCH=20
WEB_YETERSIZ = {"eski","yetersiz","çalışmıyor","mobil uyumsuz"}
COLS = [("firma_adi","Firma adı"),("firma_turu","Firma türü"),("sektor","Ana sektör"),("alt_sektor","Alt sektör"),("diger_faaliyetler","Diğer faaliyetler"),("faaliyet_durumu","Faaliyet durumu"),("faaliyet_kaynagi","Faaliyet kontrol kaynağı"),("ilce_kaniti","İlçe kanıtı"),("il","İl"),("ilce","İlçe"),
 ("adres","Açık adres"),("telefon","Telefon numarası"),("telefon_turu","Telefon türü"),("telefon_kaynagi","Telefon kaynağı"),("eposta","E-posta"),("web","Web sitesi"),
 ("web_durumu","Web sitesi durumu"),("web_yeterlilik","Web yeterliliği"),("google_profil","Google işletme profili"),
 ("mobil_durumu","Mobil uygulama durumu"),("mobil_kontrol_tarihi","Play/App Store kontrol tarihi"),("mobil_kontrol_notu","Play/App Store kontrol notu"),
 ("instagram","Instagram"),("facebook","Facebook"),("diger_sosyal","Diğer sosyal"),("online_imkan","Online satış/rezervasyon"),
 ("dijital_eksikler","Dijital eksikler"),("yazilim_ihtiyaci","Yazılım ihtiyacı"),("ihtiyac_etiketleri","İhtiyaç etiketleri"),
 ("hizmet_onerisi","4E hizmet önerisi"),("satis_firsati","Satış fırsatı açıklaması"),("dijital_sinif","Dijital sınıf"),("buyukluk","Ölçek"),("puan","Puan /100"),("potansiyel","Potansiyel"),("puan_gerekce","Puan gerekçesi"),
 ("kaynak","Araştırma kaynağı"),("kaynak_linkleri","Kaynak bağlantıları"),("son_kontrol","Son kontrol"),("dogrulama","Doğrulama durumu"),("notlar","Notlar")]
FIELDS=[c for c,_ in COLS]
STATUS_FIELDS={"faaliyet_durumu","faaliyet_kaynagi","dijital_sinif","web_durumu","mobil_durumu","dogrulama","son_kontrol","mobil_kontrol_tarihi","puan","potansiyel","puan_gerekce","web_yeterlilik","online_imkan"}

def norm(s):
    s=(s or "").lower().replace("ı","i").replace("İ","i")
    s=unicodedata.normalize("NFKD",s); s="".join(c for c in s if not unicodedata.combining(c))
    s=re.sub(r"\b(ltd|sti|a\.?s|san|tic|ve|ins|insaat|ticaret|sanayi|limited|sirketi|anonim|isletmesi)\b\.?"," ",s)
    return re.sub(r"[^a-z0-9]+"," ",s).strip()
def phone_norm(p):
    d=re.sub(r"\D",""," "+(p or "")).strip(); d=re.sub(r"\D","",p or ""); return d[-10:] if len(d)>=10 else ""
def domain(u):
    u=(u or "").strip().lower()
    if not u: return ""
    h=urlparse(u if "//" in u else "//"+u).netloc
    return h.removeprefix("www.")
def urls(s): return re.findall(r"https?://\S+",s or "")
def tags(r): return {t.strip() for t in re.split(r"[,;\s]+",r.get("ihtiyac_etiketleri") or "") if t.strip()}

def conn():
    DB.parent.mkdir(parents=True,exist_ok=True)
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row
    c.execute("CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY AUTOINCREMENT, dedupe_key TEXT, phone_key TEXT, web_key TEXT, addr_key TEXT, olusturma TEXT, guncelleme TEXT)")
    have={r[1] for r in c.execute("PRAGMA table_info(leads)")}
    for f in ["web_key","addr_key"]+FIELDS:
        if f not in have: c.execute(f"ALTER TABLE leads ADD COLUMN {f} TEXT")
    for k in ("dedupe_key","phone_key","web_key","addr_key"): c.execute(f"CREATE INDEX IF NOT EXISTS i_{k} ON leads({k})")
    c.execute("CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id INT, tarih TEXT, alan TEXT, eski TEXT, yeni TEXT, kaynak TEXT, tur TEXT)")
    c.execute("CREATE TABLE IF NOT EXISTS coverage(ilce TEXT, sektor TEXT, durum TEXT, not_ TEXT, guncelleme TEXT, PRIMARY KEY(ilce,sektor))")
    for col in ("bulunan","kapali"):
        if col not in {r[1] for r in c.execute("PRAGMA table_info(coverage)")}: c.execute(f"ALTER TABLE coverage ADD COLUMN {col} INT DEFAULT 0")
    c.execute("CREATE TABLE IF NOT EXISTS batches(id INTEGER PRIMARY KEY AUTOINCREMENT, tarih TEXT, ilce TEXT, sektor TEXT, saglayici TEXT, kredi REAL, usd REAL, sure_dk REAL, bulunan INT, not_ TEXT)")
    c.execute("""CREATE TABLE IF NOT EXISTS credit_ledger(id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, request_id TEXT, durum TEXT, model TEXT,
      ilce TEXT, sektor TEXT, kullanim_oncesi REAL, kullanim_sonrasi REAL, harcanan REAL, sure_sn REAL, not_ TEXT)""")
    return c

# ---------- puanlama (100): web25 mobil20 online20 ölçek15 iletişim10 uyum10 ----------
def score(r):
    t=tags(r); b={}; why=[]
    wd,wy=r.get("web_durumu"),r.get("web_yeterlilik")
    if wd=="Bulunamadı" and r.get("dogrulama")=="Doğrulandı": b["web"]=25
    elif wd=="Bulunamadı": b["web"]=15; why.append("web yokluğu henüz çok kaynaklı doğrulanmadı")
    elif wy in WEB_YETERSIZ: b["web"]=15
    else: b["web"]=0
    if t&{"mobil","pwa"}: b["mobil"]=20 if r.get("mobil_durumu")=="Bulunamadı" else (10 if r.get("mobil_durumu") in("Belirsiz","Kontrol edilmeli","") else 0)
    else: b["mobil"]=0
    if t&{"eticaret","randevu","siparis"}: b["online"]={"yok":20,"kısmi":10}.get(r.get("online_imkan"),8 if not r.get("online_imkan") else 0)
    else: b["online"]=0
    b["olcek"]={"mikro":5,"küçük":9,"orta":13,"büyük":15}.get(r.get("buyukluk"),0)
    ph=bool(phone_norm(r.get("telefon"))) and r.get("telefon_turu")=="işletme" and bool(r.get("telefon_kaynagi"))
    b["iletisim"]=(8 if ph and r.get("dogrulama")=="Doğrulandı" else 4 if ph else 0)+(2 if r.get("eposta") else 0)
    b["uyum"]=0 if not t else 4 if len(t)==1 else 7 if len(t)==2 else 10
    total=sum(b.values())
    missing=[k for k,v in (("ölçek",b["olcek"]),("ihtiyaç etiketi",len(t))) if not v]
    if missing: why.append("eksik veri nedeniyle puan yükseltilmedi: "+", ".join(missing))
    fa=r.get("faaliyet_durumu") or "Belirsiz"
    if fa=="Kapalı": total=0; why.append("kapanmış işletme: aday listesine alınmaz")
    elif fa!="Faal" and total>79: total=79; why.append("faaliyet doğrulanmadı: puan 79 ile sınırlandı")
    pot="aday değil" if fa=="Kapalı" else "yüksek" if total>=80 else "orta" if total>=50 else "düşük"
    return total,pot,json.dumps({"bilesenler":b,"uyari":why},ensure_ascii=False)

def validate(r):
    e=[]
    if not r.get("firma_adi"): e.append("firma_adi yok")
    if r.get("il","Samsun")!="Samsun": e.append("il Samsun olmalı")
    if r.get("ilce") not in ILCELER: e.append(f"ilce 17 ilçeden biri olmalı: {r.get('ilce')}")
    if r.get("sektor") not in SEKTORLER: e.append(f"sektor 20 sektörden biri olmalı: {r.get('sektor')}")
    for k in ("web_durumu","mobil_durumu","dogrulama"):
        if r.get(k) and r[k] not in STATUS: e.append(f"{k} geçersiz: {r[k]}")
    bad=tags(r)-TAGS
    if bad: e.append(f"bilinmeyen ihtiyaç etiketi: {bad}")
    ad=norm(r.get("adres"))
    for i in ILCELER:
        if i!=r.get("ilce") and re.search(rf"\b{norm(i)}\s*samsun\b|\b{norm(i)}\s+samsun",ad): e.append(f"adres başka ilçeyi gösteriyor ({i}); ilçe kesin olmalı")
    if r.get("faaliyet_durumu") and r["faaliyet_durumu"] not in FAALIYET: e.append("faaliyet_durumu Faal|Kapalı|Belirsiz olmalı")
    return e

def finalize(r):
    """Birleştirilmiş kayıt üzerinde: KVKK + kanıt kuralları + puan."""
    note=[]
    if r.get("telefon_turu")=="kişisel" and r.get("telefon"):
        note.append("kişisel numara KVKK gereği kaydedilmedi"); r["telefon"]=""
    if r.get("telefon") and not r.get("telefon_turu"): r["telefon_turu"]="belirsiz"
    if r.get("web_durumu")=="Bulunamadı" and len(set(urls(r.get("kaynak_linkleri"))))<2:
        r["web_durumu"]="Kontrol edilmeli"; note.append("'web yok' için ≥2 farklı kaynak bağlantısı gerekir; Kontrol edilmeli'ye düşürüldü")
    if r.get("mobil_durumu")=="Bulunamadı" and not (r.get("mobil_kontrol_tarihi") and r.get("mobil_kontrol_notu")):
        r["mobil_durumu"]="Kontrol edilmeli"; note.append("Play/App Store kontrol tarihi+notu yok; mobil durumu Kontrol edilmeli'ye düşürüldü")
    if r.get("faaliyet_durumu") not in FAALIYET: r["faaliyet_durumu"]="Belirsiz"
    if r["faaliyet_durumu"]=="Faal" and not r.get("faaliyet_kaynagi"):
        r["faaliyet_durumu"]="Belirsiz"; note.append("faaliyet kaynağı yok; Belirsiz'e düşürüldü")
    if r.get("telefon") and not r.get("telefon_kaynagi"): note.append("telefon kaynağı belirtilmemiş; telefon puan getirmez")
    ad=norm(r.get("adres"))
    if not (norm(r["ilce"]) in ad or r.get("ilce_kaniti")):
        if r.get("dogrulama")=="Doğrulandı": r["dogrulama"]="Kontrol edilmeli"
        note.append("ilçe kanıtı (adres/ilce_kaniti) yok; ilçe doğrulanmalı")
    if r["faaliyet_durumu"]=="Faal" and (not r.get("hizmet_onerisi") or not r.get("satis_firsati")): note.append("satış fırsatı/hizmet açıklaması eksik")
    wd,wy,md,oi=r.get("web_durumu"),r.get("web_yeterlilik"),r.get("mobil_durumu"),r.get("online_imkan")
    r["dijital_sinif"]=("Web/mobil yok" if "Bulunamadı" in (wd,md) else "Yetersiz altyapı" if (wy in WEB_YETERSIZ or (wd=="Doğrulandı" and oi=="yok")) else "Yeterli" if wd=="Doğrulandı" and wy=="güncel" else "Belirsiz")
    if note: r["notlar"]=(r.get("notlar","")+" | " if r.get("notlar") else "")+"; ".join(n for n in note if n not in (r.get("notlar") or ""))
    r["puan"],r["potansiyel"],r["puan_gerekce"]=score(r); r["puan"]=str(r["puan"])
    return r

def find_dup(c,r,keys):
    key,pk,wk,ak=keys
    for col,v in (("dedupe_key",key),("phone_key",pk),("web_key",wk)):
        if v:
            row=c.execute(f"SELECT * FROM leads WHERE {col}=? AND ilce=?",(v,r["ilce"])).fetchone()
            if row: return row
    for row in c.execute("SELECT * FROM leads WHERE ilce=?",(r["ilce"],)):   # adres + benzer ad / çok benzer ad
        sim=difflib.SequenceMatcher(None,norm(row["firma_adi"]),norm(r["firma_adi"])).ratio()
        if sim>=0.92 or (ak and len(ak)>=18 and re.search(r"\d",ak) and row["addr_key"]==ak and sim>=0.6): return row
    return None

def add(path):
    c=conn(); today=date.today().isoformat(); new=upd=0; bad=[]
    for r in json.loads(Path(path).read_text(encoding="utf-8")):
        r={k:(str(v).strip() if v is not None else "") for k,v in r.items()}
        r.setdefault("il","Samsun") ; r["il"]=r["il"] or "Samsun"
        e=validate(r)
        if e: bad.append((r.get("firma_adi"),e)); continue
        r["son_kontrol"]=r.get("son_kontrol") or today
        keys=(f"{norm(r['firma_adi'])}|{norm(r['ilce'])}",phone_norm(r.get("telefon")),domain(r.get("web")),norm(r.get("adres"))[:60])
        row=find_dup(c,r,keys); src=r.get("kaynak_linkleri") or r.get("kaynak","")
        if row:
            m=dict(row)
            for f in FIELDS:
                nv=r.get(f,""); old=m.get(f) or ""
                if not nv or f in("puan","potansiyel","puan_gerekce","dijital_sinif"): continue
                if f=="sektor":
                    if nv!=old and nv not in (m.get("diger_faaliyetler") or ""): m["diger_faaliyetler"]=((m.get("diger_faaliyetler") or "")+" | " if m.get("diger_faaliyetler") else "")+nv
                    continue
                if f in("kaynak_linkleri","kaynak","notlar"):
                    sep=" " if f=="kaynak_linkleri" else " | "
                    parts=nv.split() if f=="kaynak_linkleri" else [nv]
                    m[f]=(old+sep if old else "")+sep.join(u for u in parts if u not in old) if any(u not in old for u in parts) else old
                elif f in STATUS_FIELDS or not old: m[f]=nv
                elif nv!=old:
                    c.execute("INSERT INTO history(lead_id,tarih,alan,eski,yeni,kaynak,tur) VALUES(?,?,?,?,?,?,?)",(row["id"],today,f,old,nv,src,"çakışma (eski değer korundu)"))
            m=finalize(m); sets={}
            for f in FIELDS:
                if (m.get(f) or "")!=(row[f] or ""):
                    sets[f]=m[f]
                    if row[f] and f not in("kaynak","kaynak_linkleri","notlar"):
                        c.execute("INSERT INTO history(lead_id,tarih,alan,eski,yeni,kaynak,tur) VALUES(?,?,?,?,?,?,?)",(row["id"],today,f,row[f],m[f],src,"güncelleme"))
            if sets:
                sets["guncelleme"]=today
                c.execute("UPDATE leads SET "+",".join(f"{k}=?" for k in sets)+" WHERE id=?",(*sets.values(),row["id"]))
            upd+=1
        else:
            if c.execute("SELECT COUNT(*) FROM leads WHERE ilce=? AND sektor=?",(r["ilce"],r["sektor"])).fetchone()[0]>=MAX_PER_BATCH:
                bad.append((r.get("firma_adi"),[f"{r['ilce']}/{r['sektor']} için {MAX_PER_BATCH} işletme sınırı doldu"])); continue
            r=finalize(r)
            c.execute("INSERT INTO leads(dedupe_key,phone_key,web_key,addr_key,olusturma,guncelleme,"+",".join(FIELDS)+") VALUES(?,?,?,?,?,?,"+",".join("?"*len(FIELDS))+")",(*keys,today,today,*[r.get(f,"") for f in FIELDS])); new+=1
    coverage_refresh(c); c.commit(); print(f"Yeni: {new} | Birleştirilen (mükerrer): {upd} | Reddedilen: {len(bad)}")
    for n,e in bad: print("  RED:",n,e)

def rescore():
    c=conn()
    for row in c.execute("SELECT * FROM leads").fetchall():
        p,pot,w=score(dict(row)); c.execute("UPDATE leads SET puan=?,potansiyel=?,puan_gerekce=? WHERE id=?",(str(p),pot,w,row["id"]))
    c.commit(); print("Puanlar yeniden hesaplandı")

def rows(pred=None):
    rs=[dict(r) for r in conn().execute("SELECT * FROM leads")]
    if pred: rs=[r for r in rs if pred(r)]
    return sorted(rs,key=lambda r:-int(r["puan"] or 0))

# ---------- takip ----------
def coverage_init():
    c=conn(); n=0
    for i in ILCELER:
        for s in SEKTORLER: n+=c.execute("INSERT OR IGNORE INTO coverage(ilce,sektor,durum,not_,guncelleme) VALUES(?,?,?,?,?)",(i,s,"Araştırma başlamadı","",date.today().isoformat())).rowcount
    c.commit(); print(f"Takip tablosu: {len(ILCELER)} ilçe x {len(SEKTORLER)} sektör; yeni satır: {n}")
def coverage_refresh(c):
    """Her ilçe x sektör için ayrı sayı: bulunan (aktif+kapalı+belirsiz toplam kayıt), aktif, kapalı."""
    c.execute("UPDATE coverage SET bulunan=0,kapali=0")
    for r in c.execute("SELECT ilce,sektor,COUNT(*) n,SUM(faaliyet_durumu='Kapalı') k FROM leads GROUP BY ilce,sektor").fetchall():
        c.execute("INSERT OR IGNORE INTO coverage(ilce,sektor,durum,not_,guncelleme) VALUES(?,?,?,?,?)",(r["ilce"],r["sektor"],"Araştırma başlamadı","",date.today().isoformat()))
        c.execute("UPDATE coverage SET bulunan=?,kapali=? WHERE ilce=? AND sektor=?",(r["n"],r["k"] or 0,r["ilce"],r["sektor"]))
def coverage_detail():
    for r in conn().execute("SELECT * FROM coverage WHERE bulunan>0 OR durum!='Araştırma başlamadı' ORDER BY ilce,sektor"): print(f"{r['ilce']:12} {r['sektor']:34} {r['durum']:22} kayıt={r['bulunan']}/{MAX_PER_BATCH} kapalı={r['kapali']} {r['not_'] or ''}")
def cov_matrix():
    c=conn(); cnt=Counter((r["ilce"],r["sektor"]) for r in c.execute("SELECT ilce,sektor FROM leads"))
    return {(r["ilce"],r["sektor"]):(r["durum"],cnt[(r["ilce"],r["sektor"])],r["not_"]) for r in c.execute("SELECT * FROM coverage")}
def coverage_set(i,s,d,note):
    if i not in ILCELER or s not in SEKTORLER or d not in TAKIP: raise SystemExit("Geçersiz ilçe/sektör/durum")
    c=conn(); n=c.execute("SELECT COUNT(*) FROM leads WHERE ilce=? AND sektor=?",(i,s)).fetchone()[0]
    if d=="Tamamlandı" and n<20 and not note: raise SystemExit(f"{i}/{s}: {n} işletme kayıtlı (<20). Tamamlandı için --note ile 'yeterli işletme bulunamadı' açıklaması gerekir.")
    c.execute("INSERT OR IGNORE INTO coverage(ilce,sektor,durum,not_,guncelleme) VALUES(?,?,?,?,?)",(i,s,d,note or "",date.today().isoformat())); c.execute("UPDATE coverage SET durum=?,not_=?,guncelleme=? WHERE ilce=? AND sektor=?",(d,note or "",date.today().isoformat(),i,s)); coverage_refresh(c); c.commit(); print("OK",i,s,d,f"(kayıtlı: {n})")
def coverage_report():
    m=cov_matrix()
    if not m: return print("Takip boş: coverage-init çalıştırın")
    print("İLÇE BAZLI TAMAMLANMA")
    for i in ILCELER:
        done=sum(1 for s in SEKTORLER if m.get((i,s),("",))[0]=="Tamamlandı"); print(f"  {i}: {len(SEKTORLER)} sektörün {done}'i tamamlandı")
    print("SEKTÖR BAZLI TAMAMLANMA")
    for s in SEKTORLER: print(f"  {s}: {len(ILCELER)} ilçenin {sum(1 for i in ILCELER if m.get((i,s),('',))[0]=='Tamamlandı')}'i tamamlandı")
    tot=sum(1 for v in m.values() if v[0]=="Tamamlandı"); print(f"GENEL: {tot}/{len(ILCELER)*len(SEKTORLER)} (%{100*tot/(len(ILCELER)*len(SEKTORLER)):.1f})")
    print("Durum dağılımı:",dict(Counter(v[0] for v in m.values())))
def batch_log(a):
    c=conn(); n=c.execute("SELECT COUNT(*) FROM leads WHERE ilce=? AND sektor=?",(a.ilce,a.sektor)).fetchone()[0]
    c.execute("INSERT INTO batches(tarih,ilce,sektor,saglayici,kredi,usd,sure_dk,bulunan,not_) VALUES(?,?,?,?,?,?,?,?,?)",(date.today().isoformat(),a.ilce,a.sektor,a.saglayici,a.kredi,a.usd,a.sure,n,a.note or "")); c.commit(); print("Parti kaydedildi")
def batches():
    for r in conn().execute("SELECT * FROM batches"): print(dict(r))
    print("Toplam USD:",conn().execute("SELECT COALESCE(SUM(usd),0) FROM batches").fetchone()[0])

# ---------- istatistik / excel ----------
def is_(r,k): return r[k]=="Bulunamadı"
def stats():
    rs=rows(); n=len(rs); nw=[r for r in rs if is_(r,"web_durumu")]; nm=[r for r in rs if is_(r,"mobil_durumu")]
    print(f"Toplam: {n}\nWeb yok: {len(nw)}\nMobil yok: {len(nm)}\nİkisi de yok: {sum(1 for r in nw if is_(r,'mobil_durumu'))}\nTelefonu doğrulanan: {sum(1 for r in rs if r['telefon'] and r['dogrulama']=='Doğrulandı' and r['telefon_turu']=='işletme')}\nBelirsiz/kontrol: {sum(1 for r in rs if r['dogrulama'] in('Belirsiz','Kontrol edilmeli'))}")
    for t,k in(("Sektör","sektor"),("İlçe","ilce"),("Potansiyel","potansiyel")):
        print(f"{t}:",dict(Counter(r[k] or '-' for r in rs)))
    coverage_report()
def recheck():
    old=date.today().replace(year=date.today().year-1).isoformat()
    for r in rows():
        if r["dogrulama"] in("Belirsiz","Kontrol edilmeli") or (r["son_kontrol"] or "")<old: print(r["id"],r["firma_adi"],r["ilce"],r["dogrulama"],r["son_kontrol"])

def export(out=None):
    from openpyxl import Workbook
    from openpyxl.styles import Font,PatternFill,Alignment
    from openpyxl.utils import get_column_letter as L
    out=Path(out) if out else HOME/"exports"/f"4E_Samsun_Musteri_Havuzu_{date.today().isoformat()}.xlsx"; out.parent.mkdir(parents=True,exist_ok=True)
    wb=Workbook(); wb.remove(wb.active); hdr=PatternFill("solid",fgColor="1F4E78"); H=[h for _,h in COLS]+["Kaynak 1","Kaynak 2","Kaynak 3"]
    URLC={"web","instagram","facebook"}
    def sheet(name,data):
        ws=wb.create_sheet(name[:31]); ws.append(H)
        for r in data:
            ws.append([r[f] for f in FIELDS]+(urls(r["kaynak_linkleri"])+["","",""])[:3])
        for j,(f,h) in enumerate(COLS+[("k1","Kaynak 1"),("k2","Kaynak 2"),("k3","Kaynak 3")],1):
            c=ws.cell(1,j); c.font=Font(bold=True,color="FFFFFF"); c.fill=hdr; c.alignment=Alignment(wrap_text=True,vertical="center")
            ws.column_dimensions[L(j)].width=48 if f in("notlar","puan_gerekce","yazilim_ihtiyaci","hizmet_onerisi","dijital_eksikler","adres","kaynak_linkleri") else 24
            for i in range(2,ws.max_row+1):
                cell=ws.cell(i,j); v=cell.value
                if f=="telefon": cell.number_format="@"; cell.value=str(v) if v else ""
                elif f=="puan" and v: cell.value=int(v)
                elif (f in URLC or f in("k1","k2","k3")) and v and str(v).startswith("http") or (f in URLC and v):
                    u=str(v); cell.hyperlink=u if u.startswith("http") else "https://"+u; cell.style="Hyperlink"
        ws.freeze_panes="B2"; ws.auto_filter.ref=ws.dimensions
    def table(name,hdrs,data):
        ws=wb.create_sheet(name[:31]); ws.append(hdrs)
        for d in data: ws.append(d)
        for j in range(1,len(hdrs)+1):
            c=ws.cell(1,j); c.font=Font(bold=True,color="FFFFFF"); c.fill=hdr; ws.column_dimensions[L(j)].width=26
        ws.freeze_panes="B2"; ws.auto_filter.ref=ws.dimensions
    ALL=rows(); A=[r for r in ALL if r["faaliyet_durumu"]=="Faal"]
    sheet("Tüm Samsun İşletmeleri",ALL)
    sheet("Web Sitesi Olmayanlar",[r for r in A if is_(r,"web_durumu")])
    sheet("Mobil Uygulaması Olmayanlar",[r for r in A if is_(r,"mobil_durumu")])
    sheet("Web Eski veya Yetersiz",[r for r in A if r["web_yeterlilik"] in WEB_YETERSIZ])
    sheet("Dijital Altyapı Yetersiz",[r for r in A if r["dijital_sinif"]=="Yetersiz altyapı"])
    sheet("E-Ticaret Potansiyeli",[r for r in A if "eticaret" in tags(r)])
    sheet("Mobil Uygulama Potansiyeli",[r for r in A if tags(r)&{"mobil","pwa"}])
    sheet("Otomasyon ve Yapay Zeka",[r for r in A if tags(r)&{"yapay_zeka","otomasyon","ozel_yazilim","crm","stok_personel"}])
    sheet("En Yüksek 100",A[:100])
    sheet("Kapalı İşletmeler",[r for r in ALL if r["faaliyet_durumu"]=="Kapalı"])
    def st(key,names):
        out=[]
        for n in names:
            g=[r for r in A if r[key]==n]; nk=sum(1 for r in ALL if r[key]==n and r["faaliyet_durumu"]=="Kapalı"); nw=[r for r in g if is_(r,"web_durumu")]
            out.append([n,len(g),nk,len(nw),sum(1 for r in g if is_(r,"mobil_durumu")),sum(1 for r in nw if is_(r,"mobil_durumu")),
              sum(1 for r in g if r["telefon"] and r["dogrulama"]=="Doğrulandı"),sum(1 for r in g if r["potansiyel"]=="yüksek"),round(sum(int(r["puan"] or 0) for r in g)/len(g),1) if g else 0])
        return out
    sh=["Ad","Aktif işletme","Kapalı (aday değil)","Web yok","Mobil yok","İkisi de yok","Telefon doğrulanan","Yüksek potansiyel","Ort. puan"]
    m=cov_matrix(); done=lambda f:sum(1 for k,v in m.items() if f(k) and v[0]=="Tamamlandı")
    rowsI=[x+[f"{done(lambda k,n=x[0]:k[0]==n)}/{len(SEKTORLER)}"] for x in st("ilce",ILCELER)]
    rowsS=[x+[f"{done(lambda k,n=x[0]:k[1]==n)}/{len(ILCELER)}"] for x in st("sektor",SEKTORLER)]
    table("İlçe Bazlı İstatistikler",sh+["Tamamlanan sektör"],rowsI); table("Sektör Bazlı İstatistikler",sh+["Tamamlanan ilçe"],rowsS)
    sheet("Doğrulanması Gereken",[r for r in ALL if r["faaliyet_durumu"]!="Kapalı" and (r["faaliyet_durumu"]!="Faal" or "eksik" in (r["notlar"] or "") or "kanıtı" in (r["notlar"] or "")) or r["faaliyet_durumu"]!="Kapalı" and r["dogrulama"] in("Belirsiz","Kontrol edilmeli","") or r["web_durumu"]=="Kontrol edilmeli" or r["mobil_durumu"]=="Kontrol edilmeli" or not (r["telefon"] and r["dogrulama"]=="Doğrulandı")])
    table("Araştırma Takibi",["İlçe"]+SEKTORLER,[[i]+[(m.get((i,s),("Araştırma başlamadı",0,""))[0]+f" ({m.get((i,s),('',0,''))[1]}/{MAX_PER_BATCH})") for s in SEKTORLER] for i in ILCELER])
    wb.save(out); print("Excel:",out,"| sayfa:",len(wb.sheetnames))


# ---------- kalıcılık / yedek ----------
def backup(out=None):
    src=conn(); ic=src.execute('PRAGMA integrity_check').fetchone()[0]; print('SQLite bütünlük:',ic)
    if ic!='ok': raise SystemExit('Bütünlük hatası')
    d=Path(out) if out else HOME/"exports"/f"yedek_leads_{date.today().isoformat()}.db"; d.parent.mkdir(exist_ok=True, parents=True)
    dst=sqlite3.connect(d); src.backup(dst); dst.close(); print("Tutarlı SQLite yedeği:",d)
def restore(f):
    if DB.exists() and conn().execute("SELECT COUNT(*) FROM leads").fetchone()[0]>0:
        bk=DB.with_name(f"leads.onceki_{date.today().isoformat()}.db"); shutil.copy2(DB,bk); print("Mevcut veri tabanı korundu:",bk)
    DB.parent.mkdir(parents=True,exist_ok=True); shutil.copy2(f,DB); conn(); print("Geri yüklendi:",DB)
def deliver(ilce=None,sektor=None):
    d=HOME/"exports"/f"teslim_{date.today().isoformat()}"; d.mkdir(parents=True,exist_ok=True)
    backup(d/"leads_yedek.db"); export(d/"4E_Samsun_Musteri_Havuzu.xlsx")
    if ilce and sektor: report(ilce,sektor,d/"pilot_raporu.md")
    import csv
    with open(d/"kredi_defteri.csv","w",newline="",encoding="utf-8-sig") as f:
        w=csv.writer(f); cur=conn().execute("SELECT * FROM credit_ledger ORDER BY id"); w.writerow([x[0] for x in cur.description]); w.writerows(cur.fetchall())
    (d/"GERI_YUKLEME.txt").write_text("Yeni oturumda leads_yedek.db dosyasını sohbete ekleyin ve 'yedeği geri yükle' deyin (leads.py restore). Bu dosyalar müşteri verisidir: Git'e/GitHub'a koymayın.",encoding="utf-8")
    print("TESLİM PAKETİ:",d); [print(" -",p.name) for p in sorted(d.iterdir())]
def batch_close(ilce,sektor):
    """Parti sonu: takip+maliyet kaydı, SQLite yedeği, Excel, rapor, kredi CSV (teslim paketi)."""
    c=conn(); coverage_refresh(c)
    led=c.execute("SELECT COALESCE(SUM(harcanan),0) k,COALESCE(SUM(sure_sn),0) t FROM credit_ledger WHERE ilce=? AND sektor=?",(ilce,sektor)).fetchone()
    n=c.execute("SELECT COUNT(*) FROM leads WHERE ilce=? AND sektor=?",(ilce,sektor)).fetchone()[0]
    c.execute("INSERT INTO batches(tarih,ilce,sektor,saglayici,kredi,usd,sure_dk,bulunan,not_) VALUES(?,?,?,?,?,?,?,?,?)",(date.today().isoformat(),ilce,sektor,"tavily-mini",led["k"],None,round(led["t"]/60,1),n,"gerçekleşen kredi (/usage farkı)")); c.commit()
    print(f"Parti kapandı: {ilce}/{sektor}: kayıt={n}/{MAX_PER_BATCH}, kredi={led['k']}"); deliver(ilce,sektor)
def credits():
    c=conn(); rs=c.execute("SELECT * FROM credit_ledger ORDER BY id").fetchall()
    for r in rs: print(f"#{r['id']} {r['ts']} {r['durum']:9} {r['model']} harcanan={r['harcanan']} ({r['kullanim_oncesi']}->{r['kullanim_sonrasi']}) {r['ilce']}/{r['sektor']} {r['request_id']} {r['not_'] or ''}")
    print("Toplam gerçekleşen kredi:",sum((r["harcanan"] or 0) for r in rs),"| istek sayısı:",len(rs))
def report(ilce,sektor,out=None):
    c=conn(); rs=[dict(r) for r in c.execute("SELECT * FROM leads WHERE ilce=? AND sektor=?",(ilce,sektor))]; rs.sort(key=lambda r:-int(r["puan"] or 0)); n=len(rs) or 1
    led=c.execute("SELECT * FROM credit_ledger WHERE ilce=? AND sektor=?",(ilce,sektor)).fetchall(); tot=sum((r["harcanan"] or 0) for r in led)
    pct=lambda k:f"%{100*k/n:.0f} ({k}/{len(rs)})"
    webk=sum(1 for r in rs if r["web_durumu"] in("Doğrulandı","Bulunamadı")); mobk=sum(1 for r in rs if r["mobil_durumu"] in("Doğrulandı","Bulunamadı"))
    L=[f"# Pilot raporu – {ilce} / {sektor}",f"Tarih: {date.today().isoformat()}","",
       f"## Kredi tüketimi (gerçekleşen, Tavily /usage farkı)","| # | request_id | durum | harcanan | süre sn |","|---|---|---|---|---|"]
    L+=[f"| {r['id']} | {r['request_id']} | {r['durum']} | {r['harcanan']} | {r['sure_sn']} |" for r in led]
    L+=[f"**Toplam: {tot} kredi, {len(led)} istek** (ücretsiz limit 1000)","",
        "## Doğrulama oranı",f"- Kayıtlı işletme: {len(rs)}",f"- Genel 'Doğrulandı': {pct(sum(1 for r in rs if r['dogrulama']=='Doğrulandı'))}",
        f"- Telefon işletme kaynağıyla doğrulanan: {pct(sum(1 for r in rs if r['telefon'] and r['telefon_turu']=='işletme' and r['dogrulama']=='Doğrulandı'))}",
        f"- Web durumu kesinleşen: {pct(webk)}",f"- Mobil durumu kesinleşen: {pct(mobk)}",
        f"- Web yok (doğrulanmış): {sum(1 for r in rs if r['web_durumu']=='Bulunamadı')} | Mobil yok: {sum(1 for r in rs if r['mobil_durumu']=='Bulunamadı')}",
        f"- Belirsiz/Kontrol edilmeli: {sum(1 for r in rs if r['dogrulama'] in('Belirsiz','Kontrol edilmeli',''))}","",
        "## Satış potansiyeli","| Puan | Potansiyel | Firma | Web | Mobil | Telefon | Önerilen hizmet |","|---|---|---|---|---|---|---|"]
    L+=[f"| {r['puan']} | {r['potansiyel']} | {r['firma_adi']} | {r['web_durumu']} | {r['mobil_durumu']} | {r['telefon'] or '-'} | {r['hizmet_onerisi']} |" for r in rs]
    if len(rs)<20: L+=["",f"> Not: yalnızca {len(rs)} işletme kaydedildi; sayı tamamlamak için kayıt eklenmedi."]
    out=Path(out) if out else HOME/"exports"/f"pilot_raporu_{ilce}_{date.today().isoformat()}.md"; out.parent.mkdir(exist_ok=True,parents=True); out.write_text("\n".join(L),encoding="utf-8"); print("Rapor:",out)

if __name__=="__main__":
    ap=argparse.ArgumentParser(); sp=ap.add_subparsers(dest="cmd",required=True)
    for n in("credits","init","stats","recheck-list","coverage-init","coverage","rescore","batches"): sp.add_parser(n)
    sp.add_parser("add").add_argument("file"); sp.add_parser("backup").add_argument("--out"); sp.add_parser("restore").add_argument("file")
    sp.add_parser("coverage-detail"); bc=sp.add_parser("batch-close"); bc.add_argument("ilce"); bc.add_argument("sektor")
    dv=sp.add_parser("deliver"); dv.add_argument("--ilce"); dv.add_argument("--sektor")
    rp=sp.add_parser("report"); rp.add_argument("ilce"); rp.add_argument("sektor"); rp.add_argument("--out"); sp.add_parser("export").add_argument("--out")
    sp.add_parser("list").add_argument("--top",type=int,default=50)
    cs=sp.add_parser("coverage-set"); [cs.add_argument(x) for x in("ilce","sektor","durum")]; cs.add_argument("--note")
    b=sp.add_parser("batch-log"); [b.add_argument("--"+x) for x in("ilce","sektor","saglayici","note")]; [b.add_argument("--"+x,type=float,default=0) for x in("kredi","usd","sure")]
    x=ap.parse_args()
    {"coverage-detail":coverage_detail,"batch-close":lambda:batch_close(x.ilce,x.sektor),"deliver":lambda:deliver(x.ilce,x.sektor),"backup":lambda:backup(x.out),"restore":lambda:restore(x.file),"credits":credits,"report":lambda:report(x.ilce,x.sektor,x.out),"init":lambda:(conn(),print("Hazır:",DB)),"add":lambda:add(x.file),"export":lambda:export(x.out),"stats":stats,"recheck-list":recheck,
     "coverage-init":coverage_init,"coverage":coverage_report,"rescore":rescore,"batches":batches,
     "coverage-set":lambda:coverage_set(x.ilce,x.sektor,x.durum,x.note),"batch-log":lambda:batch_log(x),
     "list":lambda:[print(f"{r['puan']:>3} {r['potansiyel']:7} {r['firma_adi']} – {r['ilce']} – {r['hizmet_onerisi']}") for r in rows()[:x.top]]}[x.cmd]()
