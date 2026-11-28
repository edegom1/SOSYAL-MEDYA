"""Yayın öncesi içerik güvenliği/telif/platform kuralı kontrolü. 'block' → düzeltilir; 'approval' → kullanıcıdan onay istenir."""
from __future__ import annotations
from . import db
from .strategy import LIMITS

RISKY_PHRASES = ["kesin tedavi", "garantili kazanç", "%100 garanti", "hemen zengin", "mucize", "kanseri yen"]
APPROVAL_FLAGS = {"copyrighted_music", "third_party_footage", "minors", "medical_claim", "violence", "adult_content"}


def check(platform: str, c: dict, understanding: dict, analysis: dict) -> dict:
    issues: list[dict] = []
    def add(sev: str, msg: str): issues.append({"severity": sev, "message": msg})
    text = " ".join(str(c.get(k, "")) for k in ("caption", "title", "description")).lower()
    for ph in RISKY_PHRASES:
        if ph in text: add("approval", f"Riskli/yanıltıcı olabilecek ifade: '{ph}'")
    lim = LIMITS[platform]
    if platform == "youtube":
        if len(c.get("title", "")) > lim["title"]: c["title"] = c["title"][:lim["title"]]; add("fixed", "Başlık 100 karaktere kısaltıldı")
        if len(c.get("description", "")) > lim["description"]: c["description"] = c["description"][:lim["description"]]; add("fixed", "Açıklama kısaltıldı")
        if not c.get("title"): add("block", "YouTube başlığı boş")
        if sum(len(t) + 1 for t in c.get("tags", [])) > lim["tags_chars"]: c["tags"] = c["tags"][:10]; add("fixed", "Etiketler kısaltıldı")
        if "<" in text or ">" in text: add("block", "YouTube başlık/açıklama '<' '>' içeremez")
    else:
        if len(c.get("caption", "")) > lim["caption"]: c["caption"] = c["caption"][:lim["caption"]]; add("fixed", "Metin sınıra kısaltıldı")
        if len(c.get("hashtags", [])) > lim["hashtags"]: c["hashtags"] = c["hashtags"][:lim["hashtags"]]; add("fixed", "Hashtag sayısı sınırlandı")
        if not c.get("caption"): add("block", "Metin boş")
    flags = set(understanding.get("safety_flags") or []) & APPROVAL_FLAGS
    for f in flags: add("approval", f"İçerik bayrağı: {f} — telif/platform riski için insan onayı gerekli")
    if "unknown" in (understanding.get("safety_flags") or []) and understanding.get("source") == "heuristic":
        add("note", "Görsel analiz yapılamadığı için telif/uygunsuz içerik taraması YAPILMADI; kuru çalıştırma dışında ilk yayınlarda onay önerilir.")
    dup = db.q1("SELECT 1 FROM publications WHERE platform=? AND state='published' AND content LIKE ? LIMIT 1", (platform, f"%{(c.get('title') or c.get('caption',''))[:60].replace('%','')}%"))
    if dup and (c.get("title") or c.get("caption")): add("approval", "Aynı/çok benzer metin bu platformda daha önce yayınlanmış")
    decision = "block" if any(i["severity"] == "block" for i in issues) else "approval" if any(i["severity"] == "approval" for i in issues) else "ok"
    return {"decision": decision, "issues": issues}
