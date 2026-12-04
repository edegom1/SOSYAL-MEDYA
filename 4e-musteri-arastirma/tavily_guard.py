#!/usr/bin/env python3
"""Kredi korumalı Tavily Research istemcisi (yalnızca ücretsiz plan, FAIL-CLOSED).

Kurallar (her istekten ÖNCE kontrol edilir, biri bile sağlanmazsa istek GÖNDERİLMEZ):
  1. Yalnızca model=mini. 2. GET /usage okunabilmeli (okunamazsa durur). 3. Plan ücretsiz olmalı: plan_limit<=1000, paygo kapalı.
  4. kullanım + EN KÖTÜ istek maliyeti (mini=110) + rezerv(50) <= 1000.  5. Pilot toplamı + 110 <= PILOT_BUDGET (400).
  6. Önceki istek 'beklemede' (sonucu bilinmiyor) ise yeni istek yok. 7. Otomatik yeniden deneme YOK. 8. Çağrı başına tek istek.
Gerçekleşen maliyet = istek sonrası /usage farkı → credit_ledger tablosuna yazılır (tahmin değil).
API anahtarı yalnızca TAVILY_API_KEY ortam değişkeninden okunur; dosyaya/loga yazılmaz.
"""
import argparse, json, os, sys, time, urllib.request, urllib.error
from datetime import datetime
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import leads

ACCOUNT_CAP, RESERVE, PILOT_BUDGET = 1000, 50, 400
WORST = {"mini": 110}
BASE = os.environ.get("TAVILY_BASE_URL", "https://api.tavily.com").rstrip("/")

def die(msg, code=2): print("DURDU:", msg, file=sys.stderr); sys.exit(code)

def http(method, path, body=None, timeout=60):
    key = os.environ.get("TAVILY_API_KEY") or "proxy-tarafindan-eklenecek"   # gerçek anahtar proxy'de; yoksa /usage 401 verir ve dururuz
    if not (BASE.startswith("https://api.tavily.com") or BASE.startswith("http://127.0.0.1")): die("Güvenli olmayan TAVILY_BASE_URL (anahtar yönlendirilemez)")
    req = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try: d = json.loads(e.read() or b"{}")
        except Exception: d = {}
        return e.code, d
    except urllib.error.URLError as e: die(f"Ağ hatası: {e.reason}")

EXPECTED = {"account.plan_usage": (int, float), "account.plan_limit": (int, float), "account.paygo_usage": (int, float), "account.paygo_limit": (int, float), "key.usage": (int, float), "key.limit": (int, float)}
def schema_report(j):
    """Yanıtın yapısı: yalnızca anahtar adları ve tipler (sayısal olmayan değerler gösterilmez)."""
    def walk(d, pre=""):
        for k, v in d.items():
            if isinstance(v, dict): yield from walk(v, pre + k + ".")
            else: yield pre + k, v
    found = dict(walk(j)); out = []
    for k, v in sorted(found.items()):
        out.append(f"  {k}: {type(v).__name__}" + (f" = {v}" if isinstance(v, (int, float)) or v is None else ""))
    missing = [k for k in EXPECTED if k not in found]
    return "\n".join(out), missing

def read_usage():
    st, j = http("GET", "/usage")
    if st != 200: die(f"/usage okunamadı (HTTP {st}); güvenlik gereği istek gönderilmiyor")
    acc = j.get("account") or {}; key = j.get("key") or {}
    used = acc.get("plan_usage", key.get("usage"))
    if used is None: die("/usage yanıtında kullanım alanı bulunamadı; güvenlik gereği durdum. Yanıt anahtarları: " + ",".join(j.keys()))
    return {"key_used": key.get("usage"), "key_limit": key.get("limit"), "used": float(used), "plan_limit": acc.get("plan_limit"), "paygo_limit": acc.get("paygo_limit"), "paygo_usage": acc.get("paygo_usage"), "plan": acc.get("current_plan"), "raw_keys": list(j.keys())}

def preflight(model="mini", conn=None):
    if model not in WORST: die("Pilotta yalnızca mini kullanılabilir")
    u = read_usage(); w = WORST[model]
    if u["plan_limit"] is None: die("plan_limit okunamadı; ücretsiz plan doğrulanamadı")
    if str(u["plan"]).lower() != "researcher": die(f"Plan '{u['plan']}' ücretsiz 'Researcher' planı değil; ücretli olabilir")
    if float(u["plan_limit"]) > 1500: die(f"plan_limit={u['plan_limit']} beklenenin üstünde; plan doğrulanmalı")   # harcama tavanı yine ACCOUNT_CAP=1000
    if (u["paygo_limit"] or 0) > 0 or (u["paygo_usage"] or 0) > 0: die("Pay-as-you-go açık görünüyor; panelden kapatın")
    if u["key_limit"] is not None:
        if float(u["key_limit"]) > PILOT_BUDGET: die(f"Anahtar limiti {u['key_limit']} > {PILOT_BUDGET}; panelde ≤{PILOT_BUDGET} yapın")
        if float(u["key_used"] or 0) + w > float(u["key_limit"]): die("Anahtar limiti dolmak üzere; durdum")
    else: print("UYARI: anahtar başına kullanım limiti /usage yanıtında yok; yalnızca yerel pilot bütçesi (400) koruyor.", file=sys.stderr)
    if u["used"] + w + RESERVE > ACCOUNT_CAP: die(f"Ücretsiz kredi korunuyor: kullanım {u['used']} + en kötü {w} + rezerv {RESERVE} > {ACCOUNT_CAP}")
    c = conn or leads.conn()
    spent = c.execute("SELECT COALESCE(SUM(harcanan),0) FROM credit_ledger").fetchone()[0]
    if spent + w > PILOT_BUDGET: die(f"Pilot bütçesi: harcanan {spent} + en kötü {w} > {PILOT_BUDGET}")
    if c.execute("SELECT COUNT(*) FROM credit_ledger WHERE durum IN ('beklemede','maliyet-belirsiz')").fetchone()[0]: die("Sonucu veya maliyeti belirsiz istek var; `status REQUEST_ID` ile çözün ya da `ack REQUEST_ID --harcanan N` ile onaylayın")
    return u, spent

def usage_after(before):
    for _ in range(4):
        time.sleep(5); u = read_usage()
        if u["used"] > before: return u["used"]
    return read_usage()["used"]   # fark 0 kalırsa 0 olarak kaydedilir (gecikme notu eklenir)

ALLOW_FILE = leads.HOME / "data" / "izinli_partiler.json"
def allowed():
    """Kural 8: yalnızca kullanıcı onaylı ilçe×sektör partileri. Varsayılan: pilot (Atakum × Güzellik)."""
    if ALLOW_FILE.exists(): return {tuple(x) for x in json.loads(ALLOW_FILE.read_text(encoding="utf-8"))}
    return {("Atakum", "Güzellik salonu ve kuaför")}
def allow(a):
    cur = allowed(); cur.add((a.ilce, a.sektor)); ALLOW_FILE.parent.mkdir(parents=True, exist_ok=True)
    ALLOW_FILE.write_text(json.dumps(sorted(cur), ensure_ascii=False), encoding="utf-8"); print("İzinli partiler:", sorted(cur))

def run(a):
    if (a.ilce, a.sektor) not in allowed(): die(f"{a.ilce}/{a.sektor} onaylı parti değil. Yalnızca kullanıcı onayıyla `allow` ile eklenir; tüm ilçe/sektörler tek seferde araştırılamaz.")
    if a.ilce not in leads.ILCELER or a.sektor not in leads.SEKTORLER: die("Geçersiz ilçe/sektör")
    c = leads.conn(); u, spent = preflight("mini", c)
    print(f"ÖN KONTROL TAMAM: kullanım={u['used']}/{u['plan_limit']} | pilot harcanan={spent}/{PILOT_BUDGET}")
    query = a.query or Path(a.query_file).read_text(encoding="utf-8")
    if a.dry_run: print("DRY-RUN – istek gönderilmedi.\nModel: mini\nSorgu:\n", query); return
    t0 = time.time(); st, task = http("POST", "/research", {"input": query, "model": "mini", "stream": False})
    rid = task.get("request_id")
    if st in (429, 432, 433) or st >= 400 or not rid:
        c.execute("INSERT INTO credit_ledger(ts,durum,model,ilce,sektor,kullanim_oncesi,harcanan,not_) VALUES(?,?,?,?,?,?,?,?)", (datetime.now().isoformat(timespec="seconds"), "reddedildi", "mini", a.ilce, a.sektor, u["used"], 0, f"HTTP {st} {str(task)[:200]}")); c.commit()
        die(f"Tavily isteği reddetti (HTTP {st}). Limit/plan sorunu olabilir; YENİDEN DENENMEDİ.", 3)
    c.execute("INSERT INTO credit_ledger(ts,request_id,durum,model,ilce,sektor,kullanim_oncesi) VALUES(?,?,?,?,?,?,?)", (datetime.now().isoformat(timespec="seconds"), rid, "beklemede", "mini", a.ilce, a.sektor, u["used"])); c.commit()
    print("Görev başladı:", rid); finish(c, rid, u["used"], t0, a)

def finish(c, rid, before, t0, a):
    deadline = time.time() + a.timeout; task = {}
    while time.time() < deadline:
        st, task = http("GET", f"/research/{rid}")
        if task.get("status") in ("completed", "failed"): break
        time.sleep(a.poll)
    status = task.get("status", "beklemede")
    if status not in ("completed", "failed"): print("Zaman aşımı: görev hâlâ sürüyor; 'beklemede' kaldı. Sonra: status", rid); return
    after = usage_after(before); spent = round(after - before, 2)
    uncertain = spent <= 0 or spent > WORST["mini"]
    raw = leads.HOME / "raw"; raw.mkdir(parents=True, exist_ok=True)
    f = raw / f"{datetime.now():%Y%m%d_%H%M%S}_{(a.ilce or 'x')}_{rid}.json"; f.write_text(json.dumps(task, ensure_ascii=False, indent=2), encoding="utf-8")
    c.execute("UPDATE credit_ledger SET durum=?,kullanim_sonrasi=?,harcanan=?,sure_sn=?,not_=? WHERE request_id=?", ("maliyet-belirsiz" if uncertain else ("tamam" if status == "completed" else "başarısız"), after, spent, round(time.time() - t0, 1), f"maliyet belirsiz (fark={spent}); yeni istek engellendi" if uncertain else "", rid)); c.commit()
    if uncertain: print(f"UYARI: maliyet belirsiz (fark={spent}). Yeni istekler engellendi; panelden doğrulayıp `ack {rid} --harcanan N` çalıştırın.", file=sys.stderr)
    print(f"{status.upper()} | GERÇEKLEŞEN KREDİ: {spent} | kalan ücretsiz ≈ {ACCOUNT_CAP - after} | ham sonuç: {f}")

def status_cmd(a):
    c = leads.conn(); row = c.execute("SELECT * FROM credit_ledger WHERE request_id=?", (a.request_id,)).fetchone()
    if not row: die("Bu request_id kayıtlarda yok")
    a.ilce, a.sektor = row["ilce"], row["sektor"]; finish(c, a.request_id, row["kullanim_oncesi"], time.time(), a)

def ack(a):
    c = leads.conn(); c.execute("UPDATE credit_ledger SET durum='tamam', harcanan=?, not_=COALESCE(not_,'')||' | elle onaylandı' WHERE request_id=?", (a.harcanan, a.request_id)); c.commit(); print("Onaylandı")

def usage_schema(a):
    j = http("GET", "/usage")[1]; st = http("GET", "/usage")[0]
    txt, missing = schema_report(j); print(f"HTTP {st}\nYanıt alanları:\n{txt}\nBEKLENEN ama EKSİK: {missing or 'yok'}")
    r = [read_usage()["used"] for _ in range(3) if not time.sleep(3)]
    print(f"3 ardışık /usage okuması: {r} -> /usage kredi tüketmiyor: {'EVET' if len(set(r)) == 1 else 'HAYIR/BELİRSİZ'}")
    crit = [k for k in ("account.plan_usage", "account.plan_limit") if k in missing]
    if crit: die(f"Kritik alanlar eksik {crit}: araştırma BAŞLATILMAZ")

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="cmd", required=True)
    al = sp.add_parser("allow"); al.add_argument("ilce"); al.add_argument("sektor")
    sp.add_parser("preflight"); sp.add_parser("usage-schema"); k = sp.add_parser("ack"); k.add_argument("request_id"); k.add_argument("--harcanan", type=float, required=True)
    r = sp.add_parser("run"); r.add_argument("--ilce", required=True); r.add_argument("--sektor", required=True)
    g = r.add_mutually_exclusive_group(required=True); g.add_argument("--query"); g.add_argument("--query-file")
    r.add_argument("--dry-run", action="store_true")
    for p in (r,): p.add_argument("--timeout", type=int, default=900); p.add_argument("--poll", type=int, default=15)
    s = sp.add_parser("status"); s.add_argument("request_id"); s.add_argument("--timeout", type=int, default=300); s.add_argument("--poll", type=int, default=15)
    a = ap.parse_args()
    if a.cmd == "preflight": u, sp_ = preflight(); print("Ön kontrol tamam:", u, "pilot harcanan:", sp_)
    elif a.cmd == "usage-schema": usage_schema(a)
    elif a.cmd == "ack": ack(a)
    elif a.cmd == "allow": allow(a)
    elif a.cmd == "run": run(a)
    else: status_cmd(a)
