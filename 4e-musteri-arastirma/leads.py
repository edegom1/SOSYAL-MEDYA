#!/usr/bin/env python3
"""4E Yazılım potansiyel müşteri veri tabanı (SQLite + Excel dışa aktarım).

Komutlar:
  init                      veri tabanını oluştur
  add FILE.json             JSON listesindeki kayıtları ekle (mükerrer olanı BİRLEŞTİR, silme/ezme yok)
  export [--out F.xlsx] [--only-no-web] [--top N]
  stats                     rapor özeti (sektör/ilçe dağılımı, sayılar)
  list --top N              en yüksek potansiyelli firmalar
  recheck-list              1 yıldan eski / doğrulanmamış kayıtlar
"""
import argparse, json, re, sqlite3, sys, unicodedata
from datetime import date
from pathlib import Path
from collections import Counter

BASE = Path(__file__).parent
DB = BASE / "data" / "leads.db"
COLS = [  # (alan, Excel başlığı)
 ("firma_adi","Firma adı"),("firma_turu","Firma türü"),("sektor","Sektör"),("il","İl"),("ilce","İlçe"),
 ("adres","Açık adres"),("telefon","Telefon numarası"),("eposta","E-posta"),("web","Web sitesi"),
 ("web_durumu","Web sitesi durumu"),("mobil_durumu","Mobil uygulama durumu"),("instagram","Instagram adresi"),
 ("facebook","Facebook adresi"),("yazilim_ihtiyaci","Yazılım ihtiyacı"),("hizmet_onerisi","4E Yazılım için potansiyel hizmet"),
 ("potansiyel","Müşteri potansiyeli"),("kaynak","Araştırma kaynağı"),("son_kontrol","Son kontrol tarihi"),
 ("dogrulama","Doğrulama durumu"),("notlar","Araştırma notları")]
FIELDS = [c for c,_ in COLS]
STATUS = {"Doğrulandı","Bulunamadı","Belirsiz","Kontrol edilmeli"}   # web/mobil/doğrulama için izinli değerler
FIRMA_TURLERI = {"gerçek kişi işletmesi","tüzel kişi","kuruluş"}
POT = {"yüksek":0,"orta":1,"düşük":2}

def norm(s):
    s = (s or "").lower().replace("ı","i").replace("İ","i")
    s = unicodedata.normalize("NFKD", s); s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"\b(ltd|sti|şti|a\.?s|san|tic|ve|ins|inş|insaat|ticaret|sanayi|limited|sirketi|anonim)\b\.?"," ",s)
    return re.sub(r"[^a-z0-9]+"," ",s).strip()

def phone_norm(p):
    d = re.sub(r"\D","",p or "")
    return d[-10:] if len(d) >= 10 else d

def conn():
    DB.parent.mkdir(exist_ok=True)
    c = sqlite3.connect(DB); c.row_factory = sqlite3.Row
    c.execute("""CREATE TABLE IF NOT EXISTS leads(
      id INTEGER PRIMARY KEY AUTOINCREMENT, dedupe_key TEXT, phone_key TEXT,
      """ + ",".join(f"{f} TEXT" for f in FIELDS) + """, olusturma TEXT, guncelleme TEXT)""")
    c.execute("CREATE INDEX IF NOT EXISTS i_key ON leads(dedupe_key)")
    c.execute("CREATE INDEX IF NOT EXISTS i_ph ON leads(phone_key)")
    return c

def validate(r):
    errs=[]
    if not r.get("firma_adi"): errs.append("firma_adi yok")
    for k in ("web_durumu","mobil_durumu","dogrulama"):
        if r.get(k) and r[k] not in STATUS: errs.append(f"{k} geçersiz: {r[k]}")
    if r.get("potansiyel") and r["potansiyel"].lower() not in POT: errs.append("potansiyel yüksek/orta/düşük olmalı")
    if r.get("web_durumu")=="Bulunamadı" and not r.get("kaynak"): errs.append("'Bulunamadı' iddiası için kaynak/kontrol notu şart")
    return errs

def add(path):
    c = conn(); today = date.today().isoformat(); new=upd=0; bad=[]
    for r in json.loads(Path(path).read_text(encoding="utf-8")):
        r = {k:(str(v).strip() if v is not None else "") for k,v in r.items()}
        e = validate(r)
        if e: bad.append((r.get("firma_adi"),e)); continue
        r.setdefault("son_kontrol", today) if not r.get("son_kontrol") else None
        key = f"{norm(r['firma_adi'])}|{norm(r.get('ilce'))}|{norm(r.get('il'))}"; pk = phone_norm(r.get("telefon"))
        row = c.execute("SELECT * FROM leads WHERE dedupe_key=?",(key,)).fetchone()
        if not row and pk: row = c.execute("SELECT * FROM leads WHERE phone_key=?",(pk,)).fetchone()
        if row:  # birleştir: yalnızca boş alanları doldur; farklı notları ekle; kontrol tarihini güncelle
            sets={}
            for f in FIELDS:
                old,newv = row[f] or "", r.get(f,"")
                if f in ("notlar","kaynak") and newv and newv not in old: sets[f]=(old+" | " if old else "")+newv
                elif f in ("son_kontrol","web_durumu","mobil_durumu","dogrulama") and newv: sets[f]=newv
                elif not old and newv: sets[f]=newv
            if sets:
                sets["guncelleme"]=today
                c.execute("UPDATE leads SET "+",".join(f"{k}=?" for k in sets)+" WHERE id=?",(*sets.values(),row["id"]))
            upd+=1
        else:
            vals = {f:r.get(f,"") for f in FIELDS}
            c.execute("INSERT INTO leads(dedupe_key,phone_key,"+",".join(FIELDS)+",olusturma,guncelleme) VALUES(?,?,"+",".join("?"*len(FIELDS))+",?,?)",
                      (key,pk,*vals.values(),today,today)); new+=1
    c.commit(); print(f"Yeni: {new} | Birleştirilen (mükerrer): {upd} | Reddedilen: {len(bad)}")
    for n,e in bad: print("  RED:",n,e)

def rows(only_no_web=False, top=None):
    rs = [dict(r) for r in conn().execute("SELECT * FROM leads")]
    if only_no_web: rs=[r for r in rs if r["web_durumu"]=="Bulunamadı"]
    rs.sort(key=lambda r:(POT.get((r["potansiyel"] or "").lower(),3), r["firma_adi"] or ""))
    return rs[:top] if top else rs

def export(out=None, only_no_web=False, top=None):
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment
    from openpyxl.utils import get_column_letter
    out = Path(out) if out else BASE/"exports"/f"4E_musteri_havuzu_{date.today().isoformat()}.xlsx"
    wb = Workbook(); ws = wb.active; ws.title="Firmalar"
    ws.append([h for _,h in COLS])
    for r in rows(only_no_web, top): ws.append([r[f] for f in FIELDS])
    for i,(f,h) in enumerate(COLS,1):
        cell=ws.cell(1,i); cell.font=Font(bold=True,color="FFFFFF"); cell.fill=PatternFill("solid",fgColor="1F4E78")
        cell.alignment=Alignment(wrap_text=True,vertical="center")
        ws.column_dimensions[get_column_letter(i)].width = 45 if f in("notlar","yazilim_ihtiyaci","hizmet_onerisi","kaynak","adres") else 22
    ws.freeze_panes="B2"; ws.auto_filter.ref=ws.dimensions   # filtre + sıralama
    wb.save(out); print("Excel:",out)

def stats():
    rs = rows(); n=len(rs)
    nw=[r for r in rs if r["web_durumu"]=="Bulunamadı"]; nm=[r for r in rs if r["mobil_durumu"]=="Bulunamadı"]
    both=[r for r in nw if r["mobil_durumu"]=="Bulunamadı"]
    ph=[r for r in rs if r["telefon"] and r["dogrulama"]=="Doğrulandı"]; bel=[r for r in rs if r["dogrulama"] in("Belirsiz","Kontrol edilmeli")]
    print(f"Toplam kayıt: {n}\nWeb sitesi yok (doğrulanmış): {len(nw)}\nMobil uygulama yok (doğrulanmış): {len(nm)}\nHer ikisi de yok: {len(both)}\nTelefonu doğrulanan: {len(ph)}\nBelirsiz/kontrol edilmeli: {len(bel)}")
    for t,k in (("Sektör","sektor"),("İlçe","ilce"),("Potansiyel","potansiyel")):
        print(f"\n{t} dağılımı:"); [print(f"  {a or '-'}: {b}") for a,b in Counter(r[k] for r in rs).most_common()]

def recheck():
    old = date.today().replace(year=date.today().year-1).isoformat()
    for r in rows():
        if r["dogrulama"] in("Belirsiz","Kontrol edilmeli") or (r["son_kontrol"] or "")<old: print(r["id"],r["firma_adi"],r["ilce"],r["dogrulama"],r["son_kontrol"])

if __name__=="__main__":
    ap=argparse.ArgumentParser(); sp=ap.add_subparsers(dest="cmd",required=True)
    sp.add_parser("init"); sp.add_parser("stats"); sp.add_parser("recheck-list")
    a=sp.add_parser("add"); a.add_argument("file")
    e=sp.add_parser("export"); e.add_argument("--out"); e.add_argument("--only-no-web",action="store_true"); e.add_argument("--top",type=int)
    l=sp.add_parser("list"); l.add_argument("--top",type=int,default=50)
    x=ap.parse_args()
    if x.cmd=="init": conn(); print("Hazır:",DB)
    elif x.cmd=="add": add(x.file)
    elif x.cmd=="export": export(x.out,x.only_no_web,x.top)
    elif x.cmd=="stats": stats()
    elif x.cmd=="recheck-list": recheck()
    elif x.cmd=="list": [print(f"{r['potansiyel']:7} {r['firma_adi']} – {r['ilce']} – {r['hizmet_onerisi']}") for r in rows(top=x.top)]
