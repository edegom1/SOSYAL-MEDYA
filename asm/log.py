import logging, logging.handlers
from .config import settings

_done = False

def setup() -> None:
    global _done
    if _done:
        return
    root = logging.getLogger("asm")
    root.setLevel(logging.INFO)
    fmt = logging.Formatter("%(asctime)s %(levelname)s %(name)s: %(message)s")
    fh = logging.handlers.TimedRotatingFileHandler(settings.logs / "asm.log", when="midnight", backupCount=90, encoding="utf-8")
    fh.setFormatter(fmt)
    sh = logging.StreamHandler()
    sh.setFormatter(fmt)
    root.addHandler(fh); root.addHandler(sh)
    _done = True

def get(name: str) -> logging.Logger:
    setup()
    return logging.getLogger(f"asm.{name}")
