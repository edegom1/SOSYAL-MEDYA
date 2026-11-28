"""Otomatik yayına izin verilmeyen/bağlı olmayan durumlarda: yayın paketi (video+kapak+metin+talimat) hazırlar."""
from __future__ import annotations
import shutil, json
from pathlib import Path
from ..config import settings

HOW = {
    "instagram": "Instagram uygulaması → + → Reel → videoyu seç → kapak olarak cover.jpg → caption.txt içeriğini yapıştır → Paylaş.",
    "facebook": "Facebook sayfanız → Reel/Video oluştur → videoyu yükle → caption.txt'i yapıştır → Yayınla.",
    "youtube": "studio.youtube.com → Oluştur → Video yükle → title.txt/description.txt/tags.txt içeriğini gir → cover.jpg'yi özel küçük resim yap → Yayınla.",
    "tiktok": "TikTok uygulaması/tiktok.com/upload → videoyu yükle → caption.txt'i yapıştır → Yayınla.",
}


def package(video_id: int, platform: str, video: Path, cover: Path | None, content: dict, when: str, reason: str) -> Path:
    d = settings.manual / f"video_{video_id}" / platform
    d.mkdir(parents=True, exist_ok=True)
    shutil.copy2(video, d / "video.mp4")
    if cover and cover.exists(): shutil.copy2(cover, d / "cover.jpg")
    if platform == "youtube":
        (d / "title.txt").write_text(content.get("title", ""), encoding="utf-8")
        (d / "description.txt").write_text(content.get("description", ""), encoding="utf-8")
        (d / "tags.txt").write_text(", ".join(content.get("tags", [])), encoding="utf-8")
    else:
        (d / "caption.txt").write_text(content.get("caption", ""), encoding="utf-8")
    (d / "TALIMAT.txt").write_text(f"Neden manuel: {reason}\nÖnerilen yayın zamanı: {when}\n\n{HOW[platform]}\n", encoding="utf-8")
    (d / "content.json").write_text(json.dumps(content, ensure_ascii=False, indent=2), encoding="utf-8")
    return d
