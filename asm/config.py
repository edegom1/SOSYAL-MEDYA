"""Ortam tabanlı yapılandırma. .env dosyası varsa okunur (bağımlılıksız)."""
from __future__ import annotations
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _load_dotenv(path: Path) -> None:
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        v = v.split("  #")[0].strip().strip('"').strip("'")
        os.environ.setdefault(k.strip(), v)


_load_dotenv(ROOT / ".env")


def _b(name: str, default: bool) -> bool:
    v = os.environ.get(name)
    return default if v is None or v == "" else v.strip().lower() in ("1", "true", "yes", "on")


class Settings:
    def __init__(self) -> None:
        self.reload()

    def reload(self) -> None:
        e = os.environ.get
        self.data_dir = Path(e("ASM_DATA_DIR") or ROOT / "data").expanduser()
        self.watch_dir = Path(e("ASM_WATCH_DIR") or self.data_dir / "inbox").expanduser()
        self.tz = e("ASM_TIMEZONE", "Europe/Istanbul")
        self.language = e("ASM_LANGUAGE", "tr")
        self.dry_run = _b("ASM_DRY_RUN", True)
        self.panel_host = e("ASM_PANEL_HOST", "127.0.0.1")
        self.panel_port = int(e("ASM_PANEL_PORT", "8765"))
        self.panel_password = e("ASM_PANEL_PASSWORD", "")
        self.public_base_url = e("ASM_PUBLIC_BASE_URL", f"http://127.0.0.1:{self.panel_port}").rstrip("/")
        self.anthropic_key = e("ANTHROPIC_API_KEY", "")
        self.llm_model = e("ASM_LLM_MODEL", "claude-sonnet-5-5")
        self.llm_budget = float(e("ASM_LLM_MONTHLY_BUDGET_USD", "10") or 10)
        self.youtube_api_key = e("YOUTUBE_API_KEY", "")
        self.google_id = e("GOOGLE_CLIENT_ID", "")
        self.google_secret = e("GOOGLE_CLIENT_SECRET", "")
        self.meta_id = e("META_APP_ID", "")
        self.meta_secret = e("META_APP_SECRET", "")
        self.meta_ver = e("META_GRAPH_VERSION", "v21.0")
        self.tiktok_key = e("TIKTOK_CLIENT_KEY", "")
        self.tiktok_secret = e("TIKTOK_CLIENT_SECRET", "")
        self.tiktok_privacy = e("ASM_TIKTOK_PRIVACY", "SELF_ONLY")
        for p in (self.data_dir, self.watch_dir, self.originals, self.outputs, self.logs,
                  self.backups, self.reports, self.secrets, self.manual):
            p.mkdir(parents=True, exist_ok=True)

    # türetilmiş yollar
    @property
    def db_path(self) -> Path: return self.data_dir / "asm.db"
    @property
    def originals(self) -> Path: return self.data_dir / "originals"      # orijinaller (salt-okunur kopya)
    @property
    def outputs(self) -> Path: return self.data_dir / "outputs"
    @property
    def logs(self) -> Path: return self.data_dir / "logs"
    @property
    def backups(self) -> Path: return self.data_dir / "backups"
    @property
    def reports(self) -> Path: return self.data_dir / "reports"
    @property
    def secrets(self) -> Path: return self.data_dir / "secrets"
    @property
    def manual(self) -> Path: return self.data_dir / "manual_publish"


settings = Settings()
