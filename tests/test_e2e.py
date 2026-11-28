"""Gerçek ffmpeg ile uçtan uca (kuru çalıştırma): tespit → ... → takvim → yayın simülasyonu. Orijinal değişmemeli."""
import hashlib, time
from pathlib import Path
from asm import cli, db, jobqueue as jq, pipeline, watcher
from asm.config import settings


def test_end_to_end(sample_video):
    before = hashlib.sha256(sample_video.read_bytes()).hexdigest()
    w = watcher.Watcher()
    import shutil; shutil.copy2(sample_video, settings.watch_dir / sample_video.name)
    time.sleep(2.2); w.scan(); time.sleep(0.1); assert w.scan() == 1 or db.q1("SELECT COUNT(*) n FROM videos")["n"] == 1
    cli.process_until_idle(600)
    v = db.q1("SELECT * FROM videos"); assert v["status"] == "scheduled", dict(v)
    pubs = db.q("SELECT * FROM publications"); assert {p["platform"] for p in pubs} == {"instagram", "facebook", "youtube", "tiktok"}
    assert len({p["scheduled_at"] for p in pubs}) == 4
    renders = db.q("SELECT * FROM renders"); assert len(renders) == 4 and all(Path(r["path"]).exists() and Path(r["cover_path"]).exists() for r in renders)
    db.ex("UPDATE jobs SET run_at=0 WHERE kind='publish'"); cli.process_until_idle(60)
    assert {p["state"] for p in db.q("SELECT state FROM publications")} == {"dry_run_done"}
    assert db.q1("SELECT status FROM videos")["status"] == "dry_run_done"
    assert hashlib.sha256(Path(v["original_path"]).read_bytes()).hexdigest() == before          # orijinal kopya bozulmadı
    assert hashlib.sha256(sample_video.read_bytes()).hexdigest() == before
    assert pipeline.ingest(sample_video) is None                                                 # aynı video ikinci kez işlenmez
    from asm import scheduler; assert Path(scheduler.backup_db()).exists()
